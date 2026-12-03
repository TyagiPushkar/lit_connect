import { buildUrl } from "./config";

const NDC_ROUTES = {
  ADMIN_APPROVE: buildUrl("ndc/admin_approve.php"),
  GET_ADMIN_APPROVE: buildUrl("ndc/get_admin_approve.php"),
  GET_DUES: buildUrl("ndc/get_dues.php"),
  GET_EXAM_FORM: buildUrl("ndc/get_exam_form.php"),
  ISSUE_EXAM_FORM: buildUrl("ndc/issue_exam_form.php"),
};

export default NDC_ROUTES;
