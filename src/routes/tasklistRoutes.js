import { buildUrl } from "./config";

const TASKLIST_ROUTES = {
  CREATE_TASK: buildUrl("tasklist/create_task.php"),
  GET_ADMIN_TASK: buildUrl("tasklist/get_admin_task.php"),
  GET_TASK: buildUrl("tasklist/get_task.php"),
  GET_TEAM_TASKS: buildUrl("tasklist/get_team_tasks.php"),
  TASK_ACTION: buildUrl("tasklist/task_action.php"),
};

export default TASKLIST_ROUTES;
