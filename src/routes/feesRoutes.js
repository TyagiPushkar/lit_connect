import { buildUrl } from "./config";

const FEES_ROUTES = {
  ADD_FEE_STRUCTURE: buildUrl("fees/add_fee_structure.php"),
  ADD_FEE_TRANSACTION: buildUrl("fees/add_fee_transaction.php"),
  ADD_OTHER_FEES_TRANSACTION: buildUrl("fees/add_other_fees_transaction.php"),
  ADD_STUDENT_FEE_STRUCTURE: buildUrl("fees/add_student_fee_structure.php"),
  EDIT_STUDENT_FEE_STRUCTURE: buildUrl("fees/edit_student_fee_structure.php"),
  GET_ALL_TRANSACTIONS: buildUrl("fees/get_all_transactions.php"),
  GET_FEE_STRUCTURE: buildUrl("fees/get_fee_structure.php"),
  GET_FEE_TRANSACTION: buildUrl("fees/get_fee_transaction.php"),
  GET_INSTALLMENT_DUE_SUMMARY: buildUrl("fees/get_installment_due_summary.php"),
  GET_OTHER_FEES_TRANSACTIONS: buildUrl("fees/get_other_fees_transactions.php"),
  GET_STUDENT_FEE_STRUCTURE: buildUrl("fees/get_student_fee_structure.php"),
  GET_TRANSACTION_BY_STUID: buildUrl("fees/get_transaction_by_stuid.php"),
  GET_VARIABLE_BY_STUDENT_ID: buildUrl("fees/get_variable_by_student_id.php"),
  GET_VARIABLE_FEES_TRANSACTION: buildUrl("fees/get_variable_fees_transaction.php"),
  PAY_VARIABLE_FEES: buildUrl("fees/pay_variable_fees.php"),
  VARIABLE: buildUrl("fees/variable.php"),
  WRITE_OFF_VARIABLE: buildUrl("fees/write_off_variable.php"),
};

export default FEES_ROUTES;
