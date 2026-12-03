import { buildUrl } from "./config";

const CERTIFICATE_ROUTES = {
  CERTIFICATE_LIST: buildUrl("certificate/certificate_list.php"),
  GET_CERTIFICATE: buildUrl("certificate/get_certificate.php"),
  UPLOAD_CERTIFICATE: buildUrl("certificate/upload_certificate.php"),
};

export default CERTIFICATE_ROUTES;
