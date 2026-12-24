const fs = require("fs");
const path = require("path");
const util = require("util");

const APP_DIR = typeof Bun !== "undefined" && Bun.main ? path.dirname(Bun.main) : process.cwd();
const LOG_DIR = path.join(APP_DIR, "logs");
const MAX_LOG_FILES = 10;

let currentDateKey = "";

function pad(n) {
  return String(n).padStart(2, "0");
}

function getDateKey(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function getTimestamp(date = new Date()) {
  return `${getDateKey(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function ensureLogDir() {
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }
}

function cleanupOldLogs() {
  try {
    const files = fs
      .readdirSync(LOG_DIR)
      .filter((name) => /^\d{4}-\d{2}-\d{2}\.log$/.test(name))
      .sort();

    while (files.length > MAX_LOG_FILES) {
      const oldest = files.shift();
      fs.unlinkSync(path.join(LOG_DIR, oldest));
    }
  } catch (error) {
    process.stderr.write(`[logger] Failed to clean old logs: ${error.message}\n`);
  }
}

function writeLog(level, args) {
  try {
    ensureLogDir();
    const now = new Date();
    const dateKey = getDateKey(now);
    const logPath = path.join(LOG_DIR, `${dateKey}.log`);

    const isNewDay = dateKey !== currentDateKey;
    const message = util.format(...args);
    const line = `[${getTimestamp(now)}] [${level}] ${message}\n`;

    fs.appendFileSync(logPath, line, "utf8");

    if (isNewDay) {
      currentDateKey = dateKey;
      cleanupOldLogs();
    }
  } catch (error) {
    process.stderr.write(`[logger] Failed to write log: ${error.message}\n`);
  }
}

function initLogger() {
  ensureLogDir();
  cleanupOldLogs();

  const origLog = console.log.bind(console);
  const origWarn = console.warn.bind(console);
  const origError = console.error.bind(console);

  console.log = (...args) => {
    origLog(...args);
    writeLog("INFO", args);
  };

  console.warn = (...args) => {
    origWarn(...args);
    writeLog("WARN", args);
  };

  console.error = (...args) => {
    origError(...args);
    writeLog("ERROR", args);
  };

  process.on("uncaughtException", (error) => {
    console.error("Uncaught Exception:", error);
    process.exit(1);
  });

  process.on("unhandledRejection", (reason) => {
    console.error("Unhandled Rejection:", reason);
  });
}

module.exports = { initLogger, LOG_DIR, MAX_LOG_FILES };
