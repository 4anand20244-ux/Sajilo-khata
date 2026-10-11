/* Sajilo Pharmacy — offline desktop launcher (Electron main process).
 *
 * Boots the embedded NestJS API (offline SQLite flavor) on localhost,
 * then opens the app window on it. No Node.js / Postgres / browser
 * needed on the pharmacy's computer.
 */
const { app, BrowserWindow, dialog, ipcMain } = require("electron");
const crypto = require("crypto");
const fs = require("fs");
const net = require("net");
const path = require("path");

const PORT = Number(process.env.SAJILO_PORT || 3355);
const API_URL = `http://127.0.0.1:${PORT}`;

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit();

function projectRoot() {
  // Dev: <repo>/electron → repo root. Packaged: resources layout (see below).
  return app.isPackaged
    ? path.join(process.resourcesPath, "app")
    : path.join(__dirname, "..");
}

function ensureJwtSecret(dataDir) {
  const p = path.join(dataDir, "jwt-secret");
  try {
    return fs.readFileSync(p, "utf-8").trim();
  } catch {
    const s = crypto.randomBytes(32).toString("hex");
    fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(p, s, { mode: 0o600 });
    return s;
  }
}

function bootApi() {
  const root = projectRoot();
  const dataDir = path.join(app.getPath("userData"), "data");

  const clientDir = app.isPackaged
    ? path.join(process.resourcesPath, "client")
    : path.join(root, "sajilokhata-api", "client");

  const wasmDir = app.isPackaged
    ? path.join(process.resourcesPath, "wasm")
    : undefined;

  let publicKey = "";
  try {
    // __dirname works both in dev (electron/) and packaged (app.asar).
    publicKey = fs
      .readFileSync(path.join(__dirname, "assets", "license-public-key.pem"), "utf-8")
      .trim();
    if (publicKey.includes("REPLACE-ME")) publicKey = "";
  } catch {
    publicKey = "";
  }

  process.env.OFFLINE = "true";
  process.env.PORT = String(PORT);
  process.env.OFFLINE_DATA_DIR = dataDir;
  process.env.OFFLINE_CLIENT_DIR = clientDir;
  if (wasmDir) process.env.OFFLINE_SQLJS_WASM_DIR = wasmDir;
  if (publicKey) process.env.OFFLINE_LICENSE_PUBLIC_KEY = publicKey;
  process.env.JWT_SECRET = ensureJwtSecret(dataDir);

  const apiMain = app.isPackaged
    ? path.join(process.resourcesPath, "api", "dist", "main.js")
    : path.join(root, "sajilokhata-api", "dist", "main.js");

  if (!fs.existsSync(apiMain)) {
    dialog.showErrorBox(
      "Sajilo Pharmacy",
      `Backend not built.\nExpected: ${apiMain}\n\nRun the offline build first (see docs/OFFLINE.md).`
    );
    app.quit();
    return;
  }
  require(apiMain);
}

function waitForApi(tries = 100) {
  return new Promise((resolve, reject) => {
    const attempt = (n) => {
      const sock = net.connect(PORT, "127.0.0.1");
      sock.on("connect", () => {
        sock.end();
        resolve(true);
      });
      sock.on("error", () => {
        if (n <= 0) return reject(new Error("API did not start"));
        setTimeout(() => attempt(n - 1), 300);
      });
    };
    attempt(tries);
  });
}

let win = null;

async function createWindow() {
  win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 640,
    title: "Sajilo Pharmacy",
    autoHideMenuBar: true,
    icon: path.join(__dirname, "assets", "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  try {
    await waitForApi();
    await win.loadURL(API_URL);
  } catch (err) {
    dialog.showErrorBox("Sajilo Pharmacy", "The local server did not start. Please reopen the app.");
    app.quit();
  }

  win.on("closed", () => {
    win = null;
  });
}

ipcMain.on("app:restart", () => {
  // Used after a backup restore (SQLite file swap needs a fresh boot).
  app.relaunch();
  app.exit(0);
});

// ── Thermal printing ──────────────────────────────────────────────
// Renderer builds the receipt PNG (see client lib/whatsapp.ts) and asks
// the main process to print it. Silent printing goes straight to the
// saved thermal printer (80mm or 58mm driver) with no dialog.

function printSettingsPath() {
  return path.join(app.getPath("userData"), "print-settings.json");
}

function readPrintSettings() {
  try {
    return JSON.parse(fs.readFileSync(printSettingsPath(), "utf-8"));
  } catch {
    return { deviceName: "", silent: false };
  }
}

ipcMain.handle("printers:list", async (event) => {
  try {
    return await event.sender.getPrintersAsync();
  } catch {
    return [];
  }
});

ipcMain.handle("printers:get-settings", () => readPrintSettings());

ipcMain.handle("printers:set-settings", (_event, settings) => {
  const current = readPrintSettings();
  const next = {
    deviceName: String(settings?.deviceName ?? current.deviceName ?? ""),
    silent: !!settings?.silent ?? !!current.silent,
  };
  fs.mkdirSync(path.dirname(printSettingsPath()), { recursive: true });
  fs.writeFileSync(printSettingsPath(), JSON.stringify(next));
  return next;
});

ipcMain.handle("print:image", async (_event, dataUrl, options = {}) => {
  const settings = readPrintSettings();
  const silent = options.silent ?? settings.silent ?? false;
  const deviceName = options.deviceName ?? settings.deviceName ?? undefined;

  const printWin = new BrowserWindow({
    show: false,
    webPreferences: { nodeIntegration: false, contextIsolation: true },
  });
  const html =
    `<html><body style="margin:0;background:#fff;">` +
    `<img src="${dataUrl}" style="width:100%;" onload="document.title='ready'"/>` +
    `</body></html>`;
  await printWin.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(html));
  // Wait for the image to decode before printing.
  await printWin.webContents.executeJavaScript(
    `new Promise((res) => { const img = document.querySelector('img'); ` +
      `if (img.complete) res(1); else { img.onload = () => res(1); img.onerror = () => res(0); } })`
  );

  const result = await new Promise((resolve) => {
    const opts = { silent };
    if (deviceName) opts.deviceName = deviceName;
    // color:false + small margins suit thermal rolls.
    opts.color = false;
    opts.margins = { marginType: "none" };
    printWin.webContents.print(opts, (success, failureReason) => {
      resolve({ success, failureReason: success ? undefined : String(failureReason) });
    });
  });
  printWin.close();
  if (!result.success) throw new Error(result.failureReason || "Print failed");
  return result;
});

app.on("second-instance", () => {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});

app.whenReady().then(() => {
  bootApi();
  createWindow();
});

app.on("window-all-closed", () => {
  app.quit();
});
