import { buildUrl } from "./config";

const LIBRARY_ROUTES = {
  ADD_BOOK: buildUrl("library/add_book.php"),
  GET_AVAILABLE_BOOKS: buildUrl("library/get_available_books.php"),
  GET_BOOK: buildUrl("library/get_book.php"),
  GET_LIBRARY_HISTORY: buildUrl("library/get_library_history.php"),
  GET_LIBRARY_TRANSACTION: buildUrl("library/get_library_transaction.php"),
  GET_SEM_BOOKS: buildUrl("library/get_sem_books.php"),
  ISSUE_BOOK: buildUrl("library/issue_book.php"),
  LIBRARY_DASH: buildUrl("library/library_dash.php"),
  LIST_BOOK: buildUrl("library/list_book.php"),
  RETURN_BOOK: buildUrl("library/return_book.php"),
};

export default LIBRARY_ROUTES;
