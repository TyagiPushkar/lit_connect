import { buildUrl } from "./config";

const SALARY_ROUTES = {
  ADD_SALARY: buildUrl("salary/add_salary.php"),
  CALCULATE_SALARY: buildUrl("salary/calculate_salary.php"),
  GET_SALARY: buildUrl("salary/get_salary.php"),
  SALARY_RECORDS: buildUrl("salary/salary_records.php"),
  SALARY_SLIP: buildUrl("salary/salary_slip.php"),
};

export default SALARY_ROUTES;
