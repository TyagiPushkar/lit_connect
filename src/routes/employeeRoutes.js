import { buildUrl } from "./config";

const EMPLOYEE_ROUTES = {
  ADD_EMPLOYEE: buildUrl("employee/add_employee.php"),
  ALL_MEMBERS: buildUrl("employee/all_members.php"),
  DISABLE_EMPLOYEE: buildUrl("employee/disable_employee.php"),
  EDIT_EMPLOYEE: buildUrl("employee/edit_employee.php"),
  GET_OFFICE: buildUrl("employee/get_office.php"),
  LIST_EMPLOYEE: buildUrl("employee/list_employee.php"),
  LIST_EMPLOYEE_HOD: buildUrl("employee/list_employee_hod.php"),
  LIST_STUDENT: buildUrl("employee/list_student.php"),
  LIST_STUDENTS: buildUrl("employee/list_students.php"),
  VIEW_EMPLOYEE: buildUrl("employee/view_employee.php"),
};

export default EMPLOYEE_ROUTES;
