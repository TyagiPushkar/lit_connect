import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  CircularProgress,
  Paper,
  Button,
  Card,
  CardContent,
  Grid,
  IconButton,
  Avatar,
} from "@mui/material";
import { useParams } from "react-router-dom";
import axios from "axios";
import MenuBookIcon from "@mui/icons-material/MenuBook"; // Import the icon
import { Book } from "@mui/icons-material";
import IssueBookDialog from "./IssueBookDialog";
import IssueOtherBookDialog from "./IssueOtherBookDialog";
import KeyboardReturnIcon from "@mui/icons-material/KeyboardReturn";
import AddIcon from "@mui/icons-material/Add";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { LIBRARY_ROUTES, STUDENTS_ROUTES } from "../../routes";

const StudentBooksView = () => {
  const { studentId } = useParams();
  const [studentData, setStudentData] = useState(null);
  const [issuedBooks, setIssuedBooks] = useState([]);
  const [returnedBooks, setReturnedBooks] = useState([]);
  const [bookDetails, setBookDetails] = useState([]);
  const [returnedBookDetails, setReturnedBookDetails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openIssueDialog, setOpenIssueDialog] = useState(false); // Dialog state
  const [openOtherIssueDialog, setOpenOtherIssueDialog] = useState(false);
  const [selectedTransactions, setSelectedTransactions] = useState([]);

  const fetchStudentAndBooks = async () => {
    try {
      const studentRes = await axios.get(
        `${STUDENTS_ROUTES.GET_STUDENT_ID}?StudentId=${studentId}`,
      );

      if (studentRes.data.success && studentRes.data.data) {
        const student = studentRes.data.data;
        setStudentData(student);

        const issuedRes = await axios.get(
          `${LIBRARY_ROUTES.GET_LIBRARY_TRANSACTION}?StudentId=${studentId}`,
        );

        if (issuedRes.data.success && issuedRes.data.data) {
          setIssuedBooks(issuedRes.data.data);

          const bookDetailsRes = await Promise.all(
            issuedRes.data.data.map(async (transaction) => {
              const bookRes = await axios.get(
                `${LIBRARY_ROUTES.GET_BOOK}?BookId=${transaction.BookId}`,
              );
              return bookRes.data.success ? bookRes.data.data[0] : null;
            }),
          );
          setBookDetails(bookDetailsRes.filter((book) => book != null));
        }

        const returnedRes = await axios.get(
          `${LIBRARY_ROUTES.GET_LIBRARY_HISTORY}?StudentId=${studentId}`,
        );

        if (returnedRes.data.success && returnedRes.data.data) {
          setReturnedBooks(returnedRes.data.data);

          const returnedBookDetailsRes = await Promise.all(
            returnedRes.data.data.map(async (transaction) => {
              const bookRes = await axios.get(
                `${LIBRARY_ROUTES.GET_BOOK}?BookId=${transaction.BookId}`,
              );
              return bookRes.data.success ? bookRes.data.data[0] : null;
            }),
          );
          setReturnedBookDetails(
            returnedBookDetailsRes.filter((book) => book != null),
          );
        }
      }
    } catch (err) {
      console.error("Error fetching data:", err);
      alert("An error occurred while fetching student/book data.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchStudentAndBooks();
  }, [studentId]);
  const handleOpenIssueDialog = () => {
    setOpenIssueDialog(true);
  };

  const handleCloseIssueDialog = () => {
    setOpenIssueDialog(false);
  };

  const handleOpenOtherIssueDialog = () => {
    setOpenOtherIssueDialog(true);
  };

  const handleCloseOtherIssueDialog = () => {
    setOpenOtherIssueDialog(false);
  };
  const handleBookIssued = () => {
    // You can refresh or update the issued books list after a successful book issue
    fetchStudentAndBooks();
  };
  const handleCheckboxChange = (transactionId) => {
    setSelectedTransactions((prevSelected) =>
      prevSelected.includes(transactionId)
        ? prevSelected.filter((id) => id !== transactionId)
        : [...prevSelected, transactionId],
    );
  };

  const handleReturnSelectedBooks = async () => {
    if (selectedTransactions.length === 0) {
      alert("Please select at least one book to return.");
      return;
    }

    const confirmReturn = window.confirm(
      `Are you sure you want to return ${selectedTransactions.length} book(s)?`,
    );

    if (!confirmReturn) return;

    try {
      const response = await axios.post(
        LIBRARY_ROUTES.RETURN_BOOK, // Assuming you create this API
        {
          StudentId: studentId,
          TransactionIds: selectedTransactions,
        },
      );

      if (response.data.success) {
        alert("Selected books returned successfully!");
        setSelectedTransactions([]); // Clear selection
        fetchStudentAndBooks(); // Refresh
      } else {
        alert("Failed to return books.");
      }
      fetchStudentAndBooks()
    } catch (error) {
      console.error("Error returning selected books:", error);
      alert("An error occurred while returning the books.");
    }
  };

  if (loading) return <CircularProgress sx={{ mt: 5 }} />;

  if (!studentData) {
    return (
      <Box sx={{ textAlign: "center", mt: 5 }}>
        <Typography variant="h6" color="error">
          Student not found.
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 2, backgroundColor: "#fff", minHeight: "100vh", overflowY: "auto" }}>
      {/* Student Info */}
      <Paper
        sx={{
          p: 4,
          mb: 3,
          borderRadius: 3,
          boxShadow: 4,
          position: "relative",
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          alignItems: { xs: "flex-start", md: "center" },
          gap: 2,
          border: "1px solid #ddd",
          backgroundColor: "#f9f9f9",
        }}
      >
        {/* Go Back Button */}
        <Button
          onClick={() => window.history.back()}
          sx={{ position: "absolute", top: 5, left: -6 }}
        >
          <ArrowBackIcon />
        </Button>

        {/* Student Photo */}
        <Avatar
          src={studentData.Photo}
          alt={studentData.CandidateName}
          sx={{ width: 120, height: 120, borderRadius: "8px", marginLeft: 3 }}
        />

        {/* Student Info */}
        <Box sx={{ flex: 1, marginLeft: { xs: 0, md: 3 } }}>
          {/* Student Name */}
          <Typography
            variant="h5"
            fontWeight={700}
            color="#CC7A00"
            gutterBottom
          >
            {studentData.CandidateName}
          </Typography>

          <Typography
            variant="subtitle1"
            color="textSecondary"
            sx={{ marginBottom: 2 }}
          >
            <strong>Course:</strong> {studentData.Course}
          </Typography>

          {/* Enrollment Year */}
        </Box>

        {/* Issue Book Buttons */}
        <Box
          sx={{
            display: "flex",
            gap: 1.5,
            flexWrap: "wrap",
            alignSelf: { xs: "stretch", md: "flex-start" },
          }}
        >
          <Button
            onClick={handleOpenIssueDialog}
            variant="contained"
            startIcon={<AddIcon />}
            sx={{
              backgroundColor: "#CC7A00",
              "&:hover": {
                backgroundColor: "#b36b00",
              },
            }}
          >
            Issue Semester Book
          </Button>
          <Button
            onClick={handleOpenOtherIssueDialog}
            variant="outlined"
            startIcon={<AddIcon />}
            sx={{
              color: "#CC7A00",
              borderColor: "#CC7A00",
              "&:hover": {
                borderColor: "#b36b00",
                backgroundColor: "rgba(204, 122, 0, 0.08)",
              },
            }}
          >
            Issue Other Book
          </Button>
        </Box>
      </Paper>

      <IssueBookDialog
        open={openIssueDialog}
        course={studentData.Course}
        StudentId={studentId}
        onClose={handleCloseIssueDialog}
        onSuccess={handleBookIssued}
      />
      <IssueOtherBookDialog
        open={openOtherIssueDialog}
        course={studentData.Course}
        StudentId={studentId}
        onClose={handleCloseOtherIssueDialog}
        onSuccess={handleBookIssued}
      />
      {/* Issued Books */}
      <Paper sx={{ p: 4, mb: 3, borderRadius: 3, boxShadow: 4 }}>
        <Typography variant="h5" fontWeight={700} color="#CC7A00" gutterBottom>
          Issued Books
        </Typography>

        <Grid container spacing={3}>
          {issuedBooks.map((transaction) => {
            const book = bookDetails.find(
              (b) => b.BookId === transaction.BookId,
            );
            if (!book) return null;

            const isSelected = selectedTransactions.includes(
              transaction.TransactionId,
            );

            return (
              <Grid item xs={12} sm={6} md={6} key={transaction.TransactionId}>
                <Card
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    flexDirection: "row",
                    backgroundColor: isSelected ? "#e0f7fa" : "white",
                  }}
                >
                  {/* Checkbox */}
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() =>
                      handleCheckboxChange(transaction.TransactionId)
                    }
                    style={{ marginLeft: 16 }}
                  />

                  <IconButton sx={{ marginLeft: 2 }}>
                    <MenuBookIcon fontSize="large" />
                  </IconButton>
                  <CardContent sx={{ flex: 1 }}>
                    <Typography variant="h6" fontWeight={600}>
                      {book.Title}
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      <strong>Book Id:</strong>{book.BookId}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      <strong>Author:</strong> {book.Author}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      <strong>Publisher:</strong> {book.Publisher}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      <strong>Issued on</strong> {transaction.CreatedAt}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>

        {selectedTransactions.length > 0 && (
          <Box sx={{ textAlign: "center", mt: 3 }}>
            <Button
              variant="contained"
              color="error"
              onClick={handleReturnSelectedBooks}
            >
              Return Selected Books
            </Button>
          </Box>
        )}
      </Paper>

      {/* Returned Books */}
      <Paper sx={{ p: 4, mb: 3, borderRadius: 3, boxShadow: 4 }}>
        <Typography variant="h5" fontWeight={700} color="#CC7A00" gutterBottom>
          Returned Books
        </Typography>

        {returnedBookDetails.length ? (
          <Grid container spacing={3}>
            {returnedBookDetails.map((book, index) => {
              const transaction = returnedBooks[index];
              return (
                <Grid item xs={12} sm={6} md={4} key={book.BookId}>
                  <Card
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      flexDirection: "row",
                    }}
                  >
                    <IconButton sx={{ marginLeft: 2 }}>
                      <MenuBookIcon fontSize="large" />
                    </IconButton>
                    <CardContent sx={{ flex: 1 }}>
                      <Typography variant="h6" fontWeight={600}>
                        {book.Title}
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>
                      <strong>Book Id:</strong>{transaction.BookId}
                    </Typography>
                      <Typography variant="body2" color="text.secondary">
                        <strong>Issue Date:</strong>{" "}
                        {new Date(transaction.IssueDate).toLocaleDateString()}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        <strong>Status:</strong> {transaction.Status}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        <strong>Return on</strong>{" "}
                        {transaction.UpdatedAt}
                          
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        ) : (
          <Typography>No books have been returned by this student.</Typography>
        )}
      </Paper>

      {/* Button */}
    </Box>
  );
};

export default StudentBooksView;
