/** Offline .exe build speaks to the same-origin API under /api. */
export const IS_OFFLINE_BUILD = import.meta.env.VITE_OFFLINE === "true";

export function apiBase(): string {
  if (IS_OFFLINE_BUILD) return "/api";
  return import.meta.env.VITE_API_URL;
}

/** Socket.IO base (scan namespace lives outside the /api prefix). */
export function socketBase(): string {
  if (IS_OFFLINE_BUILD) return window.location.origin;
  return import.meta.env.VITE_API_URL;
}
