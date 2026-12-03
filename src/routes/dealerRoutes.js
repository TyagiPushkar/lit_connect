import { buildUrl } from "./config";

const DEALER_ROUTES = {
  ADD_DEALERS: buildUrl("dealer/add_dealers.php"),
  GET_DEALERS: buildUrl("dealer/get_dealers.php"),
};

export default DEALER_ROUTES;
