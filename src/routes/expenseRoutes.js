import { buildUrl } from "./config";

const EXPENSE_ROUTES = {
  APPLY_EXPENSE: buildUrl("expense/apply_expense.php"),
  GET_EXPENSE: buildUrl("expense/get_expense.php"),
  UPDATE_EXPENSE: buildUrl("expense/update_expense.php"),
};

export default EXPENSE_ROUTES;
