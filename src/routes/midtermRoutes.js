import { buildUrl } from "./config";

const MIDTERM_ROUTES = {
  GET_MID_TERM: buildUrl("midterm/get_mid_term.php"),
  UPLOAD_MID_TERM: buildUrl("midterm/upload_mid_term.php"),
};

export default MIDTERM_ROUTES;
