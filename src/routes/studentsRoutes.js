import { buildUrl } from "./config";

const STUDENTS_ROUTES = {
  ADD_STUDENT: buildUrl("students/add_student.php"),
  EDIT_STUDENT: buildUrl("students/edit_student.php"),
  GET_STUDENT: buildUrl("students/get_student.php"),
  GET_STUDENT_CERTIFICATE: buildUrl("students/get_student_certificate.php"),
  GET_STUDENT_ID: buildUrl("students/get_student_id.php"),
  GET_TEMP: buildUrl("students/get_temp.php"),
  STUDENT_CERTIFICATE: buildUrl("students/student_certificate.php"),
  ATTENDANCE_HOLD: buildUrl("students/attendance_hold.php"),
};

export default STUDENTS_ROUTES;
