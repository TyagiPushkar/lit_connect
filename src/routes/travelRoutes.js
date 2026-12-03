import { buildUrl } from "./config";

const TRAVEL_ROUTES = {
  APPLY_TRAVEL: buildUrl("travel/apply_travel.php"),
  GET_TRAVEL: buildUrl("travel/get_travel.php"),
  UPDATE_STATUS: buildUrl("travel/update_status.php"),
};

export default TRAVEL_ROUTES;
