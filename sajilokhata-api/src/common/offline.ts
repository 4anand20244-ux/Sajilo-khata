/** Shared offline-mode flag. Set OFFLINE=true when running the desktop .exe build. */
export const OFFLINE = process.env.OFFLINE === 'true';

/** Directory holding the SQLite file, license, uploads (set by Electron launcher). */
export function dataDir(): string {
  return process.env.OFFLINE_DATA_DIR || './data';
}
