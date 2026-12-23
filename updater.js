const { execFileSync } = require("child_process");

const REMOTE = "origin";
const BRANCH = "main";
const GIT_TIMEOUT_MS = 30000;
const INSTALL_TIMEOUT_MS = 120000;

function runCommand(cmd, args, timeout) {
  return execFileSync(cmd, args, {
    cwd: __dirname,
    encoding: "utf8",
    timeout,
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  }).trim();
}

function getCurrentCommit() {
  return runCommand("git", ["rev-parse", "HEAD"], GIT_TIMEOUT_MS);
}

function getRemoteCommit() {
  return runCommand("git", ["rev-parse", `${REMOTE}/${BRANCH}`], GIT_TIMEOUT_MS);
}

function shortHash(hash) {
  return hash ? hash.slice(0, 7) : "unknown";
}

function checkForUpdates() {
  try {
    runCommand("git", ["fetch", REMOTE, BRANCH, "--quiet"], GIT_TIMEOUT_MS);
    const localCommit = getCurrentCommit();
    const remoteCommit = getRemoteCommit();
    const hasUpdate = Boolean(localCommit && remoteCommit && localCommit !== remoteCommit);

    return { ok: true, hasUpdate, localCommit, remoteCommit };
  } catch (error) {
    return {
      ok: false,
      hasUpdate: false,
      error: error.stderr ? error.stderr.toString().trim() || error.message : error.message,
    };
  }
}

function applyUpdate() {
  console.log("[AutoUpdate] Checking for updates...");
  const result = checkForUpdates();

  if (!result.ok) {
    console.warn(`[AutoUpdate] Update check skipped: ${result.error}`);
    return { updated: false, skipped: true };
  }

  if (!result.hasUpdate) {
    console.log(`[AutoUpdate] Up to date (${shortHash(result.localCommit)}).`);
    return { updated: false, skipped: false };
  }

  console.log(
    `[AutoUpdate] New update found (${shortHash(result.localCommit)} -> ${shortHash(result.remoteCommit)}). Pulling...`
  );

  try {
    const pullOutput = runCommand("git", ["pull", "--ff-only", REMOTE, BRANCH], GIT_TIMEOUT_MS);
    if (pullOutput) {
      console.log(`[AutoUpdate] git pull: ${pullOutput}`);
    }

    console.log("[AutoUpdate] Installing dependencies (bun install)...");
    runCommand("bun", ["install"], INSTALL_TIMEOUT_MS);
    console.log(`[AutoUpdate] Update complete (${shortHash(result.remoteCommit)}).`);
    return { updated: true, skipped: false };
  } catch (error) {
    const detail = error.stderr ? error.stderr.toString().trim() || error.message : error.message;
    console.error(`[AutoUpdate] Failed to apply update: ${detail}`);
    return { updated: false, skipped: false, error: detail };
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
  const scheduleNext = () => {
    const { ms, nextRunAt } = getMsUntilNextRun(hour, minute);
    console.log(`[AutoUpdate] Next scheduled check: ${formatDateTime(nextRunAt)}`);

    setTimeout(() => {
      console.log("[AutoUpdate] Running scheduled update check...");
      const result = checkForUpdates();

      if (!result.ok) {
        console.warn(`[AutoUpdate] Scheduled check failed: ${result.error}`);
        scheduleNext();
        return;
      }

      if (result.hasUpdate) {
        console.log(
          `[AutoUpdate] Update available (${shortHash(result.localCommit)} -> ${shortHash(result.remoteCommit)}). Restarting server to apply...`
        );
        if (typeof onUpdateAvailable === "function") {
          onUpdateAvailable(result);
        } else {
          process.exit(0);
        }
        return;
      }

      console.log(`[AutoUpdate] Up to date (${shortHash(result.localCommit)}).`);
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
};
