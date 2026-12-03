export const ACCESS_TOKEN_KEY = "accessToken";
export const REFRESH_TOKEN_KEY = "refreshToken";
export const ACCESS_EXPIRES_AT_KEY = "accessTokenExpiresAt";
export const REFRESH_EXPIRES_AT_KEY = "refreshTokenExpiresAt";
export const USER_STORAGE_KEY = "user";

export const ACCESS_TOKEN_TTL_SECONDS = 86400; // 1 day
export const REFRESH_TOKEN_TTL_SECONDS = 604800; // 7 days

function base64UrlToUtf8(input) {
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
  if (typeof atob === "function") {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    if (typeof TextDecoder !== "undefined") {
      return new TextDecoder().decode(bytes);
    }
    return binary;
  }
  return Buffer.from(padded, "base64").toString("utf8");
}

export function decodeJwtPayload(token) {
  if (!token || typeof token !== "string") {
    return null;
  }
  const parts = token.split(".");
  if (parts.length !== 3) {
    return null;
  }
  try {
    const json = base64UrlToUtf8(parts[1]);
    return JSON.parse(json);
  } catch (err) {
    return null;
  }
}

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function getAccessTokenExpiresAt() {
  const raw = localStorage.getItem(ACCESS_EXPIRES_AT_KEY);
  if (raw) {
    const parsed = Number(raw);
    if (!Number.isNaN(parsed) && parsed > 0) {
      return parsed;
    }
  }
  const token = getAccessToken();
  const payload = decodeJwtPayload(token);
  if (payload && typeof payload.exp === "number") {
    return payload.exp * 1000;
  }
  return null;
}

export function getRefreshTokenExpiresAt() {
  const raw = localStorage.getItem(REFRESH_EXPIRES_AT_KEY);
  if (raw) {
    const parsed = Number(raw);
    if (!Number.isNaN(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return null;
}

function resolveExpiryTimestampMs(isoOrNumber, ttlSeconds, jwtToken = null) {
  if (typeof isoOrNumber === "number" && !Number.isNaN(isoOrNumber)) {
    return isoOrNumber;
  }
  if (typeof isoOrNumber === "string" && isoOrNumber.trim() !== "") {
    const parsedDate = Date.parse(isoOrNumber);
    if (!Number.isNaN(parsedDate)) {
      return parsedDate;
    }
  }
  if (jwtToken) {
    const payload = decodeJwtPayload(jwtToken);
    if (payload && typeof payload.exp === "number") {
      return payload.exp * 1000;
    }
  }
  return Date.now() + ttlSeconds * 1000;
}

export function setAuthTokens(tokenPayload = {}) {
  const {
    accessToken,
    refreshToken,
    expiresIn,
    refreshExpiresIn,
    accessTokenExpiresAt,
    refreshTokenExpiresAt,
  } = tokenPayload;

  if (accessToken) {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    const accessExpMs = resolveExpiryTimestampMs(
      accessTokenExpiresAt,
      Number(expiresIn) || ACCESS_TOKEN_TTL_SECONDS,
      accessToken
    );
    localStorage.setItem(ACCESS_EXPIRES_AT_KEY, String(accessExpMs));
  }

  if (refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    const refreshExpMs = resolveExpiryTimestampMs(
      refreshTokenExpiresAt,
      Number(refreshExpiresIn) || REFRESH_TOKEN_TTL_SECONDS
    );
    localStorage.setItem(REFRESH_EXPIRES_AT_KEY, String(refreshExpMs));
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("auth:tokens-updated", {
        detail: {
          accessToken: getAccessToken(),
          refreshToken: getRefreshToken(),
        },
      })
    );
  }
}

export function isAccessTokenExpired(bufferSeconds = 30) {
  const token = getAccessToken();
  if (!token) {
    return true;
  }
  const expiresAtMs = getAccessTokenExpiresAt();
  if (!expiresAtMs) {
    return true;
  }
  return Date.now() + bufferSeconds * 1000 >= expiresAtMs;
}

export function isRefreshTokenExpired(bufferSeconds = 10) {
  const token = getRefreshToken();
  if (!token) {
    return true;
  }
  const expiresAtMs = getRefreshTokenExpiresAt();
  if (!expiresAtMs) {
    return false;
  }
  return Date.now() + bufferSeconds * 1000 >= expiresAtMs;
}

export function clearAuthStorage() {
  localStorage.removeItem(USER_STORAGE_KEY);
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(ACCESS_EXPIRES_AT_KEY);
  localStorage.removeItem(REFRESH_EXPIRES_AT_KEY);
}
