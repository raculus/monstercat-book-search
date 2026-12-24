const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const REPO = "raculus/monstercat-book-search";
const ASSET_NAME = "monstercat-book-search.zip";
const LATEST_RELEASE_API = `https://api.github.com/repos/${REPO}/releases/latest`;
const LATEST_ASSET_URL = `https://github.com/${REPO}/releases/latest/download/${ASSET_NAME}`;
const APP_DIR = typeof Bun !== "undefined" && Bun.main ? path.dirname(Bun.main) : process.cwd();
const VERSION_FILE = path.join(APP_DIR, "version.json");
const API_TIMEOUT_MS = 15000;
const DOWNLOAD_TIMEOUT_MS = 60000;
const EXTRACT_TIMEOUT_MS = 60000;

function readLocalVersion() {
  try {
    if (!fs.existsSync(VERSION_FILE)) {
      return "0.0.0";
    }
    const raw = fs.readFileSync(VERSION_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return parsed.version || "0.0.0";
  } catch {
    return "0.0.0";
  }
}

function isGitWorkingTree() {
  return fs.existsSync(path.join(APP_DIR, ".git"));
}

async function fetchLatestRelease() {
  const response = await fetch(LATEST_RELEASE_API, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "monstercat-book-search-updater",
    },
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`GitHub API HTTP ${response.status}`);
  }

  return await response.json();
}

async function checkForUpdates() {
  try {
    const release = await fetchLatestRelease();
    const localVersion = readLocalVersion();
    const remoteVersion = release.tag_name || "";
    const asset = Array.isArray(release.assets)
      ? release.assets.find((item) => item.name === ASSET_NAME)
      : null;
    const downloadUrl = asset ? asset.browser_download_url : LATEST_ASSET_URL;
    const hasUpdate = Boolean(remoteVersion && remoteVersion !== localVersion);

    return {
      ok: true,
      hasUpdate,
      localVersion,
      remoteVersion,
      downloadUrl,
    };
  } catch (error) {
    return {
      ok: false,
      hasUpdate: false,
      error: error.message,
    };
  }
}

async function downloadFile(url, destPath) {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "monstercat-book-search-updater",
    },
    redirect: "follow",
    signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Download failed: HTTP ${response.status}`);
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  fs.writeFileSync(destPath, buffer);
}

function extractZip(zipPath, destDir) {
  try {
    execFileSync("tar", ["-xf", zipPath, "-C", destDir], {
      cwd: APP_DIR,
      encoding: "utf8",
      timeout: EXTRACT_TIMEOUT_MS,
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
    return;
  } catch {
    // Fallback for environments without tar.exe (without relying on Microsoft.PowerShell.Archive)
  }

  const escapedZip = zipPath.replace(/'/g, "''");
  const escapedDest = destDir.replace(/'/g, "''");
  const command =
    `Add-Type -AssemblyName System.IO.Compression.FileSystem; ` +
    `[System.IO.Compression.ZipFile]::ExtractToDirectory('${escapedZip}', '${escapedDest}')`;

  execFileSync(
    "powershell",
    ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", command],
    {
      cwd: APP_DIR,
      encoding: "utf8",
      timeout: EXTRACT_TIMEOUT_MS,
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    }
  );
}

function copyDirectoryRecursive(srcDir, destDir) {
  const entries = fs.readdirSync(srcDir, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);

    if (entry.isDirectory()) {
      fs.mkdirSync(destPath, { recursive: true });
      copyDirectoryRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function cleanupPaths(paths) {
  for (const target of paths) {
    try {
      if (fs.existsSync(target)) {
        fs.rmSync(target, { recursive: true, force: true });
      }
    } catch (error) {
      console.warn(`[AutoUpdate] Cleanup skipped for ${target}: ${error.message}`);
    }
  }
}

async function applyUpdate() {
  if (isGitWorkingTree()) {
    console.log("[AutoUpdate] Git repository detected; skipping release auto-update.");
    return { updated: false, skipped: true };
  }

  console.log("[AutoUpdate] Checking for updates...");
  const result = await checkForUpdates();

  if (!result.ok) {
    console.warn(`[AutoUpdate] Update check skipped: ${result.error}`);
    return { updated: false, skipped: true };
  }

  if (!result.hasUpdate) {
    console.log(`[AutoUpdate] Up to date (${result.localVersion}).`);
    return { updated: false, skipped: false };
  }

  console.log(
    `[AutoUpdate] New update found (${result.localVersion} -> ${result.remoteVersion}). Downloading...`
  );

  const tempZip = path.join(APP_DIR, ".update-temp.zip");
  const stagingDir = path.join(APP_DIR, ".update-staging");

  try {
    cleanupPaths([tempZip, stagingDir]);
    await downloadFile(result.downloadUrl, tempZip);

    console.log("[AutoUpdate] Extracting release archive...");
    fs.mkdirSync(stagingDir, { recursive: true });
    extractZip(tempZip, stagingDir);

    console.log("[AutoUpdate] Applying files...");
    copyDirectoryRecursive(stagingDir, APP_DIR);

    console.log(`[AutoUpdate] Update complete (${result.remoteVersion}).`);
    return { updated: true, skipped: false };
  } catch (error) {
    console.error(`[AutoUpdate] Failed to apply update: ${error.message}`);
    return { updated: false, skipped: false, error: error.message };
  } finally {
    cleanupPaths([tempZip, stagingDir]);
  }
}

function getMsUntilNextRun(hour = 3, minute = 0) {
  const now = new Date();
  const next = new Date(now);
  next.setHours(hour, minute, 0, 0);

  if (next.getTime() <= now.getTime()) {
    next.setDate(next.getDate() + 1);
  }

  return {
    ms: next.getTime() - now.getTime(),
    nextRunAt: next,
  };
}

function formatDateTime(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

function scheduleDailyUpdate({ hour = 3, minute = 0, onUpdateAvailable } = {}) {
  if (isGitWorkingTree()) {
    console.log("[AutoUpdate] Git repository detected; daily release check disabled.");
    return;
  }

  const scheduleNext = () => {
    const { ms, nextRunAt } = getMsUntilNextRun(hour, minute);
    console.log(`[AutoUpdate] Next scheduled check: ${formatDateTime(nextRunAt)}`);

    setTimeout(async () => {
      console.log("[AutoUpdate] Running scheduled update check...");
      const result = await checkForUpdates();

      if (!result.ok) {
        console.warn(`[AutoUpdate] Scheduled check failed: ${result.error}`);
        scheduleNext();
        return;
      }

      if (result.hasUpdate) {
        console.log(
          `[AutoUpdate] Update available (${result.localVersion} -> ${result.remoteVersion}). Restarting server to apply...`
        );
        if (typeof onUpdateAvailable === "function") {
          onUpdateAvailable(result);
        } else {
          process.exit(0);
        }
        return;
      }

      console.log(`[AutoUpdate] Up to date (${result.localVersion}).`);
      scheduleNext();
    }, ms);
  };

  scheduleNext();
}

if (require.main === module) {
  const { initLogger } = require("./logger");
  initLogger();
  applyUpdate();
}

module.exports = {
  checkForUpdates,
  applyUpdate,
  scheduleDailyUpdate,
  getMsUntilNextRun,
  readLocalVersion,
};
