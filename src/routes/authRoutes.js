import { buildUrl } from "./config";

const AUTH_ROUTES = {
  WEB_LOGIN: buildUrl("auth/web_login.php"),
  LOGIN: buildUrl("auth/login.php"),
  LOGIN_MOBILE: buildUrl("auth/login1.php"),
  NEW_LOGIN: buildUrl("auth/new_login.php"),
  OTP: buildUrl("auth/otp.php"),
  OTP_ALT: buildUrl("auth/otp1.php"),
  REFRESH_TOKEN: buildUrl("auth/refresh_token.php"),
  LOGOUT: buildUrl("auth/logout.php"),
  VERIFY_TOKEN: buildUrl("auth/verify_token.php"),
  CHANGE_PASSWORD: buildUrl("auth/change_password.php"),
  FORGOT_PASSWORD: buildUrl("auth/forget_password.php"),
  DEVICES: buildUrl("auth/devices.php"),
  REMOVE_DEVICE: buildUrl("auth/remove_device.php"),
  MENU: buildUrl("auth/menu.php"),
};

export default AUTH_ROUTES;
