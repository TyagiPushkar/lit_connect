import { buildUrl } from "./config";

const ASSETS_ROUTES = {
  ADD_ASSET: buildUrl("assets/add_asset.php"),
  GET_ASSET: buildUrl("assets/get_asset.php"),
  GET_ISSUE_ASSET: buildUrl("assets/get_issue_asset.php"),
  ISSUE_ASSET: buildUrl("assets/issue_asset.php"),
  UPDATE_ASSET_STATUS: buildUrl("assets/update_asset_status.php"),
};

export default ASSETS_ROUTES;
