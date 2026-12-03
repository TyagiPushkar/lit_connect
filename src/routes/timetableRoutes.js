import { buildUrl } from "./config";

const TIMETABLE_ROUTES = {
  ADD_TIME_TABLE: buildUrl("timetable/add_time_table.php"),
  DELETE_TIME_TABLE: buildUrl("timetable/delete_time_table.php"),
  GET_TIME_TABLE: buildUrl("timetable/get_time_table.php"),
};

export default TIMETABLE_ROUTES;
