/** Shared offline-mode flag. Set OFFLINE=true when running the desktop .exe build. */
export const OFFLINE = process.env.OFFLINE === 'true';

/** Directory holding the SQLite file, license, uploads (set by Electron launcher). */
export function dataDir(): string {
  return process.env.OFFLINE_DATA_DIR || './data';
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
