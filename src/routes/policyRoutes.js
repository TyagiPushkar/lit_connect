import { buildUrl } from "./config";

const POLICY_ROUTES = {
  ADD_POLICY: buildUrl("policy/add_policy.php"),
  DISABLE_POLICY: buildUrl("policy/disable_policy.php"),
  VIEW_POLICY: buildUrl("policy/view_policy.php"),
};

export default POLICY_ROUTES;
