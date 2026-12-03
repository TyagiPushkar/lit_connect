import { buildUrl } from "./config";

const NOTIFICATION_ROUTES = {
  ADD_COLLEGE_NEWS: buildUrl("notification/add_college_news.php"),
  ADD_NOTICE: buildUrl("notification/add_notice.php"),
  ADD_NOTIFICATION: buildUrl("notification/add_notification.php"),
  GET_COLLEGE_NEWS: buildUrl("notification/get_college_news.php"),
  GET_NOTICE: buildUrl("notification/get_notice.php"),
  GET_NOTIFICATION: buildUrl("notification/get_notification.php"),
  UPDATE_NOTICE_STATUS: buildUrl("notification/update_notice_status.php"),
};

export default NOTIFICATION_ROUTES;
