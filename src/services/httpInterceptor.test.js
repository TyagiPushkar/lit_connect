jest.mock("axios", () => {
  const createClient = () => {
    const reqHandlers = [];
    const resHandlers = [];

    const instance = async (config) => {
      let currentConfig = { ...config };
      for (const h of reqHandlers) {
        if (h.fulfilled) {
          currentConfig = await h.fulfilled(currentConfig);
        }
      }
      try {
        const res = await instance.__mockDispatch(currentConfig);
        for (const h of resHandlers) {
          if (h.fulfilled) {
            return await h.fulfilled(res);
          }
        }
        return res;
      } catch (err) {
        for (const h of resHandlers) {
          if (h.rejected) {
            return await h.rejected(err);
          }
        }
        throw err;
      }
    };

    instance.defaults = {};
    instance.interceptors = {
      request: {
        use: (fulfilled, rejected) => reqHandlers.push({ fulfilled, rejected }),
      },
      response: {
        use: (fulfilled, rejected) => resHandlers.push({ fulfilled, rejected }),
      },
    };
    instance.post = (url, data, config = {}) =>
      instance({ ...config, method: "post", url, data });
    instance.get = (url, config = {}) =>
      instance({ ...config, method: "get", url });
    instance.__mockDispatch = jest.fn();
    return instance;
  };

  const defaultAxios = createClient();
  const rawAxios = createClient();
  defaultAxios.create = () => rawAxios;
  defaultAxios.__rawAxios = rawAxios;
  return defaultAxios;
});

import axios from "axios";
import {
  clearAuthStorage,
  getAccessToken,
  getRefreshToken,
  setAuthTokens,
} from "../utils/authTokens";
import {
  API_BASE_URL,
  isBackendApiUrl,
  isPublicAuthUrl,
  setupHttpInterceptors,
} from "./httpInterceptor";

function createTestJwt(expSecondsFromNow) {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(
    JSON.stringify({ sub: "LIT001", exp: nowSec + expSecondsFromNow })
  ).toString("base64url");
  return `${header}.${body}.sig`;
}

describe("httpInterceptor", () => {
  const originalFetch = window.fetch;

  beforeAll(() => {
    window.fetch = jest.fn();
    setupHttpInterceptors();
  });

  afterAll(() => {
    window.fetch = originalFetch;
  });

  beforeEach(() => {
    clearAuthStorage();
    axios.__mockDispatch.mockReset();
    axios.__rawAxios.__mockDispatch.mockReset();
  });

  test("identifies backend URLs and public auth endpoints accurately", () => {
    expect(isBackendApiUrl(`${API_BASE_URL}/employee/list_employee.php`)).toBe(true);
    expect(isBackendApiUrl("https://example.com/other")).toBe(false);
    expect(isPublicAuthUrl(`${API_BASE_URL}/auth/web_login.php`)).toBe(true);
    expect(isPublicAuthUrl(`${API_BASE_URL}/auth/refresh_token.php`)).toBe(true);
    expect(isPublicAuthUrl(`${API_BASE_URL}/employee/list_employee.php`)).toBe(false);
  });

  test("attaches Bearer accessToken to axios backend requests", async () => {
    const validAccess = createTestJwt(86400);
    setAuthTokens({
      accessToken: validAccess,
      refreshToken: "valid-refresh-7d",
      expiresIn: 86400,
      refreshExpiresIn: 604800,
    });

    axios.__mockDispatch.mockResolvedValueOnce({
      status: 200,
      data: { success: true },
    });

    const res = await axios.get(`${API_BASE_URL}/employee/list_employee.php`);
    expect(res.status).toBe(200);
    expect(axios.__mockDispatch).toHaveBeenCalledTimes(1);
    expect(axios.__mockDispatch.mock.calls[0][0].headers.Authorization).toBe(
      `Bearer ${validAccess}`
    );
  });

  test("refreshes accessToken on 401 and retries original axios request", async () => {
    const oldAccess = createTestJwt(86400);
    const newAccess = createTestJwt(86400);
    setAuthTokens({
      accessToken: oldAccess,
      refreshToken: "refresh-token-1",
      expiresIn: 86400,
      refreshExpiresIn: 604800,
    });

    axios.__mockDispatch
      .mockRejectedValueOnce({
        response: { status: 401 },
        config: {
          url: `${API_BASE_URL}/attendance/get_attendance.php`,
          headers: {},
        },
      })
      .mockResolvedValueOnce({
        status: 200,
        data: { success: true, data: [] },
      });

    axios.__rawAxios.__mockDispatch.mockResolvedValueOnce({
      status: 200,
      data: {
        success: true,
        accessToken: newAccess,
        refreshToken: "refresh-token-2",
        expiresIn: 86400,
        refreshExpiresIn: 604800,
      },
    });

    const res = await axios.get(`${API_BASE_URL}/attendance/get_attendance.php`);
    expect(res.status).toBe(200);
    expect(getAccessToken()).toBe(newAccess);
    expect(getRefreshToken()).toBe("refresh-token-2");
    expect(axios.__mockDispatch).toHaveBeenCalledTimes(2);
    expect(axios.__mockDispatch.mock.calls[1][0].headers.Authorization).toBe(
      `Bearer ${newAccess}`
    );
  });

  test("clears auth and dispatches auth:logout when 7d refresh fails", async () => {
    const expiredAccess = createTestJwt(-60);
    setAuthTokens({
      accessToken: expiredAccess,
      refreshToken: "expired-or-revoked-refresh",
      accessTokenExpiresAt: Date.now() - 60000,
      refreshTokenExpiresAt: Date.now() + 60000,
    });

    const logoutListener = jest.fn();
    window.addEventListener("auth:logout", logoutListener);

    axios.__rawAxios.__mockDispatch.mockRejectedValueOnce({
      response: { status: 401 },
    });
    axios.__mockDispatch.mockResolvedValueOnce({
      status: 200,
      data: { success: false },
    });

    await axios.get(`${API_BASE_URL}/employee/list_employee.php`);

    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
    expect(logoutListener).toHaveBeenCalled();

    window.removeEventListener("auth:logout", logoutListener);
  });
});
