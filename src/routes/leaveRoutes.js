import { buildUrl } from "./config";

const LEAVE_ROUTES = {
  APPLY_LEAVE: buildUrl("leave/apply_leave.php"),
  APPROVE_LEAVE: buildUrl("leave/approve_leave.php"),
  BALANCE_LEAVE: buildUrl("leave/balance_leave.php"),
  GET_LEAVE: buildUrl("leave/get_leave.php"),
};

export default LEAVE_ROUTES;
