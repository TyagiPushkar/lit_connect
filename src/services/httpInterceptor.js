import axios from "axios";
import {
  clearAuthStorage,
  getAccessToken,
  getRefreshToken,
  isAccessTokenExpired,
  isRefreshTokenExpired,
  setAuthTokens,
} from "../utils/authTokens";
import { API_BASE_URL, AUTH_ROUTES, ENVIRONMENTS } from "../routes";

export { API_BASE_URL };

const PUBLIC_AUTH_ENDPOINTS = [
  "/auth/web_login.php",
  "/auth/login.php",
  "/auth/login1.php",
  "/auth/new_login.php",
  "/auth/otp.php",
  "/auth/otp1.php",
  "/auth/forget_password.php",
  "/auth/refresh_token.php",
  "/auth/logout.php",
];

// Dedicated client without global interceptors so refresh/logout calls never recurse.
const rawAxios = axios.create({ withCredentials: true });
axios.defaults.withCredentials = true;
const originalFetch =
  typeof window !== "undefined" && typeof window.fetch === "function"
    ? window.fetch.bind(window)
    : null;

let interceptorsInitialized = false;
let refreshInFlight = null;

function resolveRequestUrl(url, baseURL = "") {
  if (!url && !baseURL) return "";
  const raw = String(url || "");
  if (/^https?:\/\//i.test(raw)) return raw;
  if (baseURL) {
    return `${String(baseURL).replace(/\/+$/, "")}/${raw.replace(/^\/+/, "")}`;
  }
  return raw;
}

export function isBackendApiUrl(url, baseURL = "") {
  const fullUrl = resolveRequestUrl(url, baseURL);
  if (!fullUrl) return false;
  return (
    fullUrl.startsWith(API_BASE_URL) ||
    fullUrl.startsWith(ENVIRONMENTS.local.baseUrl) ||
    fullUrl.startsWith(ENVIRONMENTS.live.baseUrl) ||
    fullUrl.startsWith("https://namami-infotech.com/LIT/") ||
    fullUrl.startsWith("/LIT/")
  );
}

export function isPublicAuthUrl(url, baseURL = "") {
  const fullUrl = resolveRequestUrl(url, baseURL);
  return PUBLIC_AUTH_ENDPOINTS.some((endpoint) => fullUrl.includes(endpoint));
}

function notifyAuthLogout(reason = "session_expired") {
  clearAuthStorage();
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("auth:logout", { detail: { reason } })
    );
  }
}

export async function refreshAccessToken() {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = (async () => {
    const refreshToken = getRefreshToken();
    if (refreshToken && isRefreshTokenExpired()) {
      notifyAuthLogout("refresh_token_expired");
      throw new Error("Refresh token is missing or expired.");
    }

    try {
      const response = await rawAxios.post(
        AUTH_ROUTES.REFRESH_TOKEN,
        { refreshToken: refreshToken || "" },
        {
          withCredentials: true,
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const data = response.data || {};
      const newAccessToken = data.accessToken || data.data?.accessToken;
      const newRefreshToken = data.refreshToken || data.data?.refreshToken;

      if (!data.success || !newAccessToken) {
        throw new Error(data.message || "Failed to refresh access token.");
      }

      setAuthTokens({
        accessToken: newAccessToken,
        refreshToken: newRefreshToken || refreshToken,
        expiresIn: data.expiresIn || data.data?.expiresIn,
        refreshExpiresIn: data.refreshExpiresIn || data.data?.refreshExpiresIn,
        accessTokenExpiresAt:
          data.accessTokenExpiresAt || data.data?.accessTokenExpiresAt,
        refreshTokenExpiresAt:
          data.refreshTokenExpiresAt || data.data?.refreshTokenExpiresAt,
      });

      return newAccessToken;
    } catch (error) {
      notifyAuthLogout("refresh_failed");
      throw error;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export async function ensureValidAccessToken() {
  const currentAccessToken = getAccessToken();
  if (currentAccessToken && !isAccessTokenExpired()) {
    return currentAccessToken;
  }

  const refreshToken = getRefreshToken();
  if (refreshToken && !isRefreshTokenExpired()) {
    try {
      return await refreshAccessToken();
    } catch (err) {
      return null;
    }
  }

  if (refreshToken && isRefreshTokenExpired()) {
    notifyAuthLogout("refresh_token_expired");
  } else if (currentAccessToken && isAccessTokenExpired() && !refreshToken) {
    notifyAuthLogout("session_expired");
  }

  return null;
}

export async function revokeSessionOnServer(refreshToken, accessToken) {
  try {
    await rawAxios.post(
      AUTH_ROUTES.LOGOUT,
      { refreshToken: refreshToken || "" },
      {
        withCredentials: true,
        headers: {
          "Content-Type": "application/json",
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
      }
    );
  } catch (err) {
    // Best-effort server revocation; local state is always cleared.
  }
}

function attachAxiosInterceptors(axiosInstance) {
  axiosInstance.defaults.withCredentials = true;

  axiosInstance.interceptors.request.use(
    async (config) => {
      if (!isBackendApiUrl(config.url, config.baseURL)) {
        return config;
      }

      config.withCredentials = true;
      if (isPublicAuthUrl(config.url, config.baseURL)) {
        return config;
      }

      const token = await ensureValidAccessToken();
      if (token) {
        config.headers = config.headers || {};
        if (typeof config.headers.set === "function") {
          config.headers.set("Authorization", `Bearer ${token}`);
        } else {
          config.headers.Authorization = `Bearer ${token}`;
        }
      }
      return config;
    },
    (error) => Promise.reject(error)
  );

  axiosInstance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error?.config;
      const status = error?.response?.status;

      if (
        status === 401 &&
        originalRequest &&
        !originalRequest._retry &&
        isBackendApiUrl(originalRequest.url, originalRequest.baseURL) &&
        !isPublicAuthUrl(originalRequest.url, originalRequest.baseURL)
      ) {
        originalRequest._retry = true;
        try {
          const newToken = await refreshAccessToken();
          originalRequest.headers = originalRequest.headers || {};
          if (typeof originalRequest.headers.set === "function") {
            originalRequest.headers.set("Authorization", `Bearer ${newToken}`);
          } else {
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
          }
          return axiosInstance(originalRequest);
        } catch (refreshError) {
          return Promise.reject(refreshError);
        }
      }

      return Promise.reject(error);
    }
  );
}

function wrapGlobalFetch() {
  if (typeof window === "undefined" || !originalFetch) {
    return;
  }

  window.fetch = async (input, init = {}) => {
    const url = typeof input === "string" ? input : input?.url || "";
    if (!isBackendApiUrl(url)) {
      return originalFetch(input, init);
    }

    if (isPublicAuthUrl(url)) {
      return originalFetch(input, {
        ...init,
        credentials: init?.credentials || "include",
      });
    }

    const buildHeaders = (token) => {
      const headers = new Headers(
        init?.headers || (input instanceof Request ? input.headers : undefined)
      );
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      return headers;
    };

    const token = await ensureValidAccessToken();
    const firstResponse = await originalFetch(input, {
      ...init,
      credentials: init?.credentials || "include",
      headers: buildHeaders(token),
    });

    if (firstResponse.status !== 401) {
      return firstResponse;
    }

    // Cannot safely retry a Request object whose stream body may already be consumed
    if (input instanceof Request && input.bodyUsed) {
      notifyAuthLogout("unauthorized");
      return firstResponse;
    }

    try {
      const newToken = await refreshAccessToken();
      return await originalFetch(input, {
        ...init,
        credentials: init?.credentials || "include",
        headers: buildHeaders(newToken),
      });
    } catch (refreshError) {
      return firstResponse;
    }
  };
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

export function setupHttpInterceptors() {
  if (interceptorsInitialized) {
    return;
  }
  interceptorsInitialized = true;
  attachAxiosInterceptors(axios);
  attachAxiosInterceptors(apiClient);
  wrapGlobalFetch();
}
