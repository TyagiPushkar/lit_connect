/**
 * Central API environment configuration.
 *
 * Modes for REACT_APP_API_ENV (or DEFAULT_ENV):
 *   - "auto"  : Uses LOCAL when running on localhost / 127.0.0.1, LIVE otherwise.
 *   - "local" : Always uses local backend URL.
 *   - "live"  : Always uses live backend URL.
 */

const DEFAULT_ENV = "auto";

const rawEnv = (process.env.REACT_APP_API_ENV || DEFAULT_ENV).toLowerCase();

function resolveActiveEnv(mode) {
  if (mode === "local" || mode === "live") {
    return mode;
  }
  if (typeof window !== "undefined" && window.location) {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return "local";
    }
  }
  return "live";
}

export const ACTIVE_ENV = resolveActiveEnv(rawEnv);

export const ENVIRONMENTS = {
  local: {
    origin: process.env.REACT_APP_LOCAL_ORIGIN || "http://localhost:8000",
    baseUrl:
      process.env.REACT_APP_LOCAL_API_URL || "http://localhost:8000/LIT/src",
  },
  live: {
    origin: process.env.REACT_APP_LIVE_ORIGIN || "https://namami-infotech.com",
    baseUrl:
      process.env.REACT_APP_LIVE_API_URL ||
      "https://namami-infotech.com/LIT_NEW/src",
  },
};

export const API_ORIGIN = ENVIRONMENTS[ACTIVE_ENV].origin;

export const API_BASE_URL =
  process.env.REACT_APP_API_URL || ENVIRONMENTS[ACTIVE_ENV].baseUrl;

export const buildUrl = (endpointPath) => {
  const cleanPath = String(endpointPath || "").replace(/^\/+/, "");
  return `${API_BASE_URL.replace(/\/+$/, "")}/${cleanPath}`;
};
