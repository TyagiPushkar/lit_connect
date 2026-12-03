import { buildUrl } from "./config";

const SUPPORT_ROUTES = {
  GET_TICKET: buildUrl("support/get_ticket.php"),
  UPDATE_STATUS: buildUrl("support/update_status.php"),
};

export default SUPPORT_ROUTES;
