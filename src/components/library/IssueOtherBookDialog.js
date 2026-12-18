import React, { useEffect, useMemo, useState } from "react";
import {
  Autocomplete,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Snackbar,
  TextField,
  Typography,
} from "@mui/material";
import axios from "axios";
import { LIBRARY_ROUTES } from "../../routes";

const getTodayDate = () => new Date().toISOString().split("T")[0];

const IssueOtherBookDialog = ({ open, onClose, onSuccess, course, StudentId }) => {
  const [availableOtherBooks, setAvailableOtherBooks] = useState([]);
  const [selectedTitle, setSelectedTitle] = useState(null);
  const [availableCopies, setAvailableCopies] = useState([]);
  const [selectedBook, setSelectedBook] = useState(null);
  const [issueDate, setIssueDate] = useState(getTodayDate);
  const [returnDate, setReturnDate] = useState(getTodayDate);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: "" });

  useEffect(() => {
    if (!open) return;

    setSelectedTitle(null);
    setAvailableCopies([]);
    setSelectedBook(null);
    const today = getTodayDate();
    setIssueDate(today);
    setReturnDate(today);

    fetchOtherBooks();
  }, [open, course]);

  const fetchOtherBooks = async () => {
    setLoading(true);
    try {
      const [allBooksResult, semBooksResult] = await Promise.allSettled([
        axios.get(LIBRARY_ROUTES.LIST_BOOK),
        course
          ? axios.get(`${LIBRARY_ROUTES.GET_SEM_BOOKS}?course=${encodeURIComponent(course)}`)
          : Promise.resolve({ data: { success: false, data: [] } }),
      ]);

      const semTitleSet = new Set();
      if (
        semBooksResult.status === "fulfilled" &&
        semBooksResult.value?.data?.success &&
        Array.isArray(semBooksResult.value.data.data)
      ) {
        semBooksResult.value.data.data.forEach((semBook) => {
          if (semBook.book_title) {
            semTitleSet.add(semBook.book_title.trim().toLowerCase());
          }
        });
      }

      if (
        allBooksResult.status === "fulfilled" &&
        allBooksResult.value?.data?.success &&
        Array.isArray(allBooksResult.value.data.data)
      ) {
        const nonSemesterAvailable = allBooksResult.value.data.data.filter((book) => {
          const isAvailable =
            String(book.Status || "").trim().toLowerCase() === "available";
          const normalizedTitle = String(book.Title || "").trim().toLowerCase();
          return isAvailable && normalizedTitle && !semTitleSet.has(normalizedTitle);
        });
        setAvailableOtherBooks(nonSemesterAvailable);
      } else {
        setAvailableOtherBooks([]);
        setSnackbar({ open: true, message: "No available books found." });
      }
    } catch (error) {
      console.error("Error fetching other books:", error);
      setAvailableOtherBooks([]);
      setSnackbar({ open: true, message: "Error fetching books." });
    } finally {
      setLoading(false);
    }
  };

  // Group available copies by normalized book title for the searchable dropdown
  const bookTitleOptions = useMemo(() => {
    const grouped = new Map();
    availableOtherBooks.forEach((book) => {
      const title = String(book.Title || "").trim();
      const key = title.toLowerCase();
      if (!grouped.has(key)) {
        grouped.set(key, {
          title,
          author: book.Author || "",
          publisher: book.Publisher || "",
          copies: [],
        });
      }
      grouped.get(key).copies.push(book);
    });
    return Array.from(grouped.values()).sort((a, b) =>
      a.title.localeCompare(b.title),
    );
  }, [availableOtherBooks]);

  const handleBookTitleChange = (_event, newValue) => {
    setSelectedTitle(newValue);
    if (newValue && newValue.copies.length > 0) {
      setAvailableCopies(newValue.copies);
      setSelectedBook(newValue.copies[0]);
    } else {
      setAvailableCopies([]);
      setSelectedBook(null);
    }
  };

  const handleIssue = async () => {
    if (!StudentId || !selectedBook) {
      setSnackbar({
        open: true,
        message: "Please select a book and Book ID.",
      });
      return;
    }

    const payload = {
      StudentId,
      IssueDate: issueDate,
      ReturnDate: returnDate || issueDate,
      BookIds: [selectedBook.BookId],
    };

    try {
      setSubmitting(true);
      const res = await axios.post(LIBRARY_ROUTES.ISSUE_BOOK, payload);
      let data = res.data;

      // Handle responses where PHP notices/warnings precede the JSON payload
      if (typeof data === "string") {
        const jsonStart = data.indexOf("{");
        if (jsonStart !== -1) {
          try {
            data = JSON.parse(data.slice(jsonStart));
          } catch (_parseErr) {
            // Keep raw string if JSON parsing fails
          }
        }
      }

      if (data && data.success) {
        const itemResult = Array.isArray(data.data) ? data.data[0] : null;
        if (itemResult && itemResult.success === false) {
          setSnackbar({
            open: true,
            message: itemResult.message || "Book not available or already issued.",
          });
        } else {
          setSnackbar({ open: true, message: "Book issued successfully!" });
          onSuccess();
          onClose();
        }
      } else {
        setSnackbar({
          open: true,
          message:
            (data && data.message) ||
            (typeof res.data === "string" && res.data.trim()) ||
            "Failed to issue book.",
        });
      }
    } catch (error) {
      console.error("Error issuing other book:", error);
      const errMsg =
        error?.response?.data?.message ||
        (typeof error?.response?.data === "string" ? error.response.data : "") ||
        "Error issuing book.";
      setSnackbar({ open: true, message: errMsg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
        <DialogTitle sx={{ fontWeight: 700, color: "#CC7A00" }}>
          Issue Other Book
        </DialogTitle>
        <DialogContent>
          {loading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5, mt: 1 }}>
              <Autocomplete
                options={bookTitleOptions}
                value={selectedTitle}
                onChange={handleBookTitleChange}
                getOptionLabel={(option) => option.title || ""}
                isOptionEqualToValue={(option, value) =>
                  option.title.toLowerCase() === value.title.toLowerCase()
                }
                filterOptions={(options, { inputValue }) => {
                  const query = inputValue.trim().toLowerCase();
                  if (!query) return options;
                  return options.filter(
                    (opt) =>
                      opt.title.toLowerCase().includes(query) ||
                      opt.author.toLowerCase().includes(query) ||
                      opt.copies.some(
                        (c) =>
                          String(c.BookId || "").toLowerCase().includes(query) ||
                          String(c.BookCode || "").toLowerCase().includes(query),
                      ),
                  );
                }}
                renderOption={(props, option) => (
                  <li {...props} key={option.title}>
                    <Box>
                      <Typography variant="body1" fontWeight={600}>
                        {option.title}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {option.author ? `Author: ${option.author} • ` : ""}
                        Available: {option.copies.length}
                      </Typography>
                    </Box>
                  </li>
                )}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Search & Select Book"
                    placeholder="Type book title, author, or ID..."
                    variant="outlined"
                    fullWidth
                  />
                )}
                noOptionsText="No other books available"
              />

              <Autocomplete
                options={availableCopies}
                value={selectedBook}
                onChange={(_event, newValue) => setSelectedBook(newValue)}
                disabled={!selectedTitle || availableCopies.length === 0}
                getOptionLabel={(option) =>
                  `Book ID: ${option.BookId}${
                    option.BookCode && option.BookCode !== option.BookId
                      ? ` (Code: ${option.BookCode})`
                      : ""
                  }`
                }
                isOptionEqualToValue={(option, value) =>
                  option.BookId === value.BookId
                }
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Select Book ID"
                    variant="outlined"
                    fullWidth
                  />
                )}
              />

              <Box sx={{ display: "flex", gap: 2 }}>
                <TextField
                  label="Issue Date"
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  fullWidth
                />
                <TextField
                  label="Return Date"
                  type="date"
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  inputProps={{ min: issueDate }}
                  fullWidth
                />
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            onClick={handleIssue}
            variant="contained"
            disabled={loading || submitting || !selectedBook || !issueDate}
            sx={{
              backgroundColor: "#CC7A00",
              "&:hover": { backgroundColor: "#b36b00" },
            }}
          >
            {submitting ? <CircularProgress size={22} color="inherit" /> : "Issue"}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={5000}
        onClose={() => setSnackbar({ open: false, message: "" })}
        message={snackbar.message}
      />
    </>
  );
};

export default IssueOtherBookDialog;
