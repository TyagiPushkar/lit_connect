import { buildUrl } from "./config";

const HOLIDAY_ROUTES = {
  ADD_HOLIDAY: buildUrl("holiday/add_holiday.php"),
  EDIT_HOLIDAY: buildUrl("holiday/edit_holiday.php"),
  VIEW_HOLIDAY: buildUrl("holiday/view_holiday.php"),
};

export default HOLIDAY_ROUTES;
