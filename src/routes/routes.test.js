import {
  ACTIVE_ENV,
  API_BASE_URL,
  AUTH_ROUTES,
  ATTENDANCE_ROUTES,
  EMPLOYEE_ROUTES,
  ENVIRONMENTS,
  buildUrl,
} from "./index";

describe("routes config and module endpoints", () => {
  const origEnv = process.env;

  afterEach(() => {
    jest.resetModules();
    process.env = origEnv;
  });

  test("auto mode resolves to local on localhost hostname", () => {
    expect(window.location.hostname).toBe("localhost");
    expect(ACTIVE_ENV).toBe("local");
    expect(API_BASE_URL).toBe(ENVIRONMENTS.local.baseUrl);
    expect(AUTH_ROUTES.WEB_LOGIN).toBe(`${ENVIRONMENTS.local.baseUrl}/auth/web_login.php`);
    expect(AUTH_ROUTES.REFRESH_TOKEN).toBe(`${ENVIRONMENTS.local.baseUrl}/auth/refresh_token.php`);
    expect(ATTENDANCE_ROUTES.VIEW_ATTENDANCE).toBe(
      `${ENVIRONMENTS.local.baseUrl}/attendance/view_attendance.php`
    );
    expect(EMPLOYEE_ROUTES.LIST_EMPLOYEE).toBe(
      `${ENVIRONMENTS.local.baseUrl}/employee/list_employee.php`
    );
    expect(buildUrl("/fees/get_fee_structure.php")).toBe(
      `${ENVIRONMENTS.local.baseUrl}/fees/get_fee_structure.php`
    );
  });

  test("switches all route URLs to live when REACT_APP_API_ENV=live", () => {
    jest.resetModules();
    process.env = { ...origEnv, REACT_APP_API_ENV: "live" };
    delete process.env.REACT_APP_API_URL;

    const routes = require("./index");
    expect(routes.ACTIVE_ENV).toBe("live");
    expect(routes.API_BASE_URL).toBe("https://namami-infotech.com/LIT/src");
    expect(routes.AUTH_ROUTES.WEB_LOGIN).toBe(
      "https://namami-infotech.com/LIT/src/auth/web_login.php"
    );
    expect(routes.STUDENTS_ROUTES.GET_STUDENT).toBe(
      "https://namami-infotech.com/LIT/src/students/get_student.php"
    );
  });

  test("switches all route URLs to local when REACT_APP_API_ENV=local", () => {
    jest.resetModules();
    process.env = {
      ...origEnv,
      REACT_APP_API_ENV: "local",
      REACT_APP_LOCAL_API_URL: "http://localhost:8000/LIT/src",
    };
    delete process.env.REACT_APP_API_URL;

    const routes = require("./index");
    expect(routes.ACTIVE_ENV).toBe("local");
    expect(routes.API_BASE_URL).toBe("http://localhost:8000/LIT/src");
    expect(routes.AUTH_ROUTES.WEB_LOGIN).toBe(
      "http://localhost:8000/LIT/src/auth/web_login.php"
    );
  });
});
