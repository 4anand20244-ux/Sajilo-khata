/** Shared offline-mode flag. Set OFFLINE=true when running the desktop .exe build. */
export const OFFLINE = process.env.OFFLINE === 'true';

/**
 * Directory holding the SQLite file, license, uploads (set by Electron launcher).
 * Created on demand so any entry point (app boot, tests, scripts) works — the
 * sql.js driver writes the DB file during DataSource.initialize().
 */
export function dataDir(): string {
  const dir = process.env.OFFLINE_DATA_DIR || './data';
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require('fs');
    fs.mkdirSync(dir, { recursive: true });
  } catch {
    // read-only FS etc. — surfaced later by the driver with a clear path
  }
  return dir;
}

/**
 * Offline .exe: the React app uses BrowserRouter, so a reload on a deep link
 * (e.g. /dashboard/billing) must return index.html instead of 404.
 * Real files (/assets/*) and server paths (/api, /uploads, /socket.io) pass through.
 */
export function spaFallback(clientDir: string) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const fs = require('fs');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const path = require('path');
  const root = path.resolve(clientDir);
  const indexHtml = path.join(root, 'index.html');
  return (req: any, res: any, next: any) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const p = req.path || '';
    if (
      p.startsWith('/api') ||
      p.startsWith('/uploads') ||
      p.startsWith('/socket.io')
    ) {
      return next();
    }
    try {
      const resolved = path.resolve(root, `.${decodeURIComponent(p)}`);
      const inside = resolved === root || resolved.startsWith(root + path.sep);
      if (inside && fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
        return next(); // let ServeStaticModule serve it
      }
    } catch {
      // malformed path → fall through to index.html
    }
    return res.sendFile(indexHtml);
  };
}

/**
 * Where sql.js finds its .wasm binary. The Electron launcher sets
 * OFFLINE_SQLJS_WASM_DIR to an unpacked resources folder; in dev the
 * sql.js default resolution (node_modules) is used.
 */
export function sqlJsLocateFile(file: string): string {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const path = require('path');
  const dir = process.env.OFFLINE_SQLJS_WASM_DIR;
  if (dir) {
    return path.join(dir, file);
  }
  // Dev: resolve next to the installed sql.js package (sql.js's own default
  // resolves relative to CWD, which breaks when launched from another folder).
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pkgMain = require.resolve('sql.js');
    return path.join(path.dirname(pkgMain), file);
  } catch {
    return file;
  }
}
