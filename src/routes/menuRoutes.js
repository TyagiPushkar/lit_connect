import { buildUrl } from "./config";

const MENU_ROUTES = {
  ADD_CHECKPOINTS: buildUrl("menu/add_checkpoints.php"),
  ADD_IMAGE: buildUrl("menu/add_image.php"),
  ADD_MENUS: buildUrl("menu/add_menus.php"),
  ADD_SUBJECTS: buildUrl("menu/add_subjects.php"),
  ADD_TRANSACTION: buildUrl("menu/add_transaction.php"),
  ADMIN_DASH: buildUrl("menu/admin_dash.php"),
  DEACTIVATE_SUBJECTS: buildUrl("menu/deactivate_subjects.php"),
  GET_CHECKPOINTS: buildUrl("menu/get_checkpoints.php"),
  GET_MENU: buildUrl("menu/get_menu.php"),
  GET_TRANSACTION: buildUrl("menu/get_transaction.php"),
  GET_TRANSACTION_DTL: buildUrl("menu/get_transaction_dtl.php"),
  GET_TYPES: buildUrl("menu/get_types.php"),
  SUBJECTS: buildUrl("menu/subjects.php"),
  SUBJECTS_LIST: buildUrl("menu/subjects_list.php"),
  UPDATE_TRANSACTION_DTL: buildUrl("menu/update_transaction_dtl.php"),
};

export default MENU_ROUTES;
