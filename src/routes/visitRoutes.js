import { buildUrl } from "./config";

const VISIT_ROUTES = {
  GET_VISITS_ENTRY: buildUrl("visit/get_visits_entry.php"),
  MARK_VISIT: buildUrl("visit/mark_visit.php"),
  PLAN: buildUrl("visit/plan.php"),
  PLAN_VISIT: buildUrl("visit/plan_visit.php"),
  VIEW_ONE_VISIT: buildUrl("visit/view_one_visit.php"),
  VIEW_VISIT: buildUrl("visit/view_visit.php"),
  VISITS_ENTRY: buildUrl("visit/visits_entry.php"),
};

export default VISIT_ROUTES;
