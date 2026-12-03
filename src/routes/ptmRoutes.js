import { buildUrl } from "./config";

const PTM_ROUTES = {
  CREATE_PTM: buildUrl("Ptm/create_ptm.php"),
  FETCH_PTM: buildUrl("Ptm/fetch_ptm.php"),
  MARK_ATTENDANCE: buildUrl("Ptm/mark_attendance.php"),
};

export default PTM_ROUTES;
