import {
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
  clearAuthStorage,
  decodeJwtPayload,
  getAccessToken,
  getRefreshToken,
  isAccessTokenExpired,
  isRefreshTokenExpired,
  setAuthTokens,
} from "./authTokens";

function createTestJwt(payload) {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${header}.${body}.sig`;
}

describe("authTokens", () => {
  beforeEach(() => {
    clearAuthStorage();
    jest.restoreAllMocks();
  });

  test("uses 1d (86400s) for accessToken and 7d (604800s) for refreshToken", () => {
    expect(ACCESS_TOKEN_TTL_SECONDS).toBe(86400);
    expect(REFRESH_TOKEN_TTL_SECONDS).toBe(604800);
  });

  test("stores and decodes accessToken and refreshToken with 1d/7d expiries", () => {
    const nowSec = Math.floor(Date.now() / 1000);
    const jwt = createTestJwt({
      sub: "EMP01",
      exp: nowSec + ACCESS_TOKEN_TTL_SECONDS,
    });

    setAuthTokens({
      accessToken: jwt,
      refreshToken: "refresh-abc-123",
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      refreshExpiresIn: REFRESH_TOKEN_TTL_SECONDS,
    });

    expect(getAccessToken()).toBe(jwt);
    expect(getRefreshToken()).toBe("refresh-abc-123");
    expect(decodeJwtPayload(jwt)?.sub).toBe("EMP01");
    expect(isAccessTokenExpired()).toBe(false);
    expect(isRefreshTokenExpired()).toBe(false);
  });

  test("detects expired accessToken and expired refreshToken", () => {
    const nowMs = 1_700_000_000_000;
    jest.spyOn(Date, "now").mockReturnValue(nowMs);

    const expiredJwt = createTestJwt({
      sub: "EMP01",
      exp: Math.floor(nowMs / 1000) - 10,
    });

    setAuthTokens({
      accessToken: expiredJwt,
      refreshToken: "refresh-expired",
      accessTokenExpiresAt: nowMs - 10000,
      refreshTokenExpiresAt: nowMs - 5000,
    });

    expect(isAccessTokenExpired()).toBe(true);
    expect(isRefreshTokenExpired()).toBe(true);
  });

  test("clearAuthStorage removes user and token keys", () => {
    localStorage.setItem("user", JSON.stringify({ emp_id: "EMP01" }));
    setAuthTokens({ accessToken: "a.b.c", refreshToken: "r1" });

    clearAuthStorage();

    expect(localStorage.getItem("user")).toBeNull();
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
  });
});
