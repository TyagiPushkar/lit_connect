import { buildUrl } from "./config";

const ATTENDANCE_ROUTES = {
  GET_ATTENDANCE: buildUrl("attendance/get_attendance.php"),
  VIEW_ATTENDANCE: buildUrl("attendance/view_attendance.php"),
  GET_REGULARISE: buildUrl("attendance/get_regularise.php"),
  UPDATE_REGULARISE: buildUrl("attendance/update_regularise.php"),
  REGULARISE: buildUrl("attendance/regularise.php"),
  MARK_ATTENDANCE: buildUrl("attendance/mark_attendance.php"),
  MOBILE_ATTENDANCE: buildUrl("attendance/mobile_attendance.php"),
};

export default ATTENDANCE_ROUTES;
