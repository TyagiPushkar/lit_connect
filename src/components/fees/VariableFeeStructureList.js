"use client"; // This directive is necessary for client-side React components in Next.js App Router

import React, { useCallback, useEffect, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Snackbar,
  TablePagination,
  TableFooter,
  Button,
  TextField,
  Grid,
  Box,
  IconButton,
  Tooltip,
  Typography,
  CircularProgress,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import ClearIcon from "@mui/icons-material/Clear";
import DownloadIcon from "@mui/icons-material/Download";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import * as XLSX from "xlsx";
import { FEES_ROUTES } from "../../routes";

const formatDateParam = (date) => {
  if (!(date instanceof Date) || isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatDateTime = (datetime) => {
  if (!datetime) return "-";
  const dateObj = new Date(datetime);
  if (isNaN(dateObj.getTime())) return "-";
  const day = String(dateObj.getDate()).padStart(2, "0");
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const year = dateObj.getFullYear();
  const hours = String(dateObj.getHours()).padStart(2, "0");
  const minutes = String(dateObj.getMinutes()).padStart(2, "0");
  return `${day}/${month}/${year} ${hours}:${minutes}`;
};

const formatDate = (date) => {
  if (!date) return "-";
  const dateObj = new Date(date);
  if (isNaN(dateObj.getTime())) return "-";
  const day = String(dateObj.getDate()).padStart(2, "0");
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const year = dateObj.getFullYear();
  return `${day}/${month}/${year}`;
};

const VariableFeeStructureList = () => {
  const [structures, setStructures] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isServerPaginated, setIsServerPaginated] = useState(true);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [openSnackbar, setOpenSnackbar] = useState(false);
  const navigate = useNavigate();

  // Filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [remarksSearchTerm, setRemarksSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [debouncedRemarksSearchTerm, setDebouncedRemarksSearchTerm] = useState("");
  const [fromDate, setFromDate] = useState(null);
  const [toDate, setToDate] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm.trim());
      setDebouncedRemarksSearchTerm(remarksSearchTerm.trim());
      setPage(0);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchTerm, remarksSearchTerm]);

  const buildFilterParams = useCallback(() => {
    const params = {};
    if (debouncedSearchTerm) params.search = debouncedSearchTerm;
    if (debouncedRemarksSearchTerm) params.remarks = debouncedRemarksSearchTerm;
    const fromStr = formatDateParam(fromDate);
    const toStr = formatDateParam(toDate);
    if (fromStr) params.from_date = fromStr;
    if (toStr) params.to_date = toStr;
    return params;
  }, [debouncedSearchTerm, debouncedRemarksSearchTerm, fromDate, toDate]);

  useEffect(() => {
    const controller = new AbortController();

    const fetchFeeStructures = async () => {
      setLoading(true);
      try {
        const params = {
          ...buildFilterParams(),
          page: page + 1,
          limit: rowsPerPage,
        };
        const response = await axios.get(FEES_ROUTES.VARIABLE, {
          params,
          signal: controller.signal,
        });
        if (response.data.success) {
          const rows = Array.isArray(response.data.data) ? response.data.data : [];
          setStructures(rows);
          if (response.data.pagination && typeof response.data.pagination.total === "number") {
            setIsServerPaginated(true);
            setTotalCount(response.data.pagination.total);
          } else {
            setIsServerPaginated(false);
            setTotalCount(rows.length);
          }
        } else {
          setSnackbarMessage(response.data.message || "Failed to fetch fee structures.");
          setOpenSnackbar(true);
        }
      } catch (error) {
        if (axios.isCancel(error) || error.name === "CanceledError") {
          return;
        }
        setSnackbarMessage("Failed to fetch fee structures.");
        setOpenSnackbar(true);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchFeeStructures();

    return () => controller.abort();
  }, [page, rowsPerPage, buildFilterParams]);

  const handleChangePage = (event, newPage) => setPage(newPage);
  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const clearFilters = () => {
    setSearchTerm("");
    setRemarksSearchTerm("");
    setDebouncedSearchTerm("");
    setDebouncedRemarksSearchTerm("");
    setFromDate(null);
    setToDate(null);
    setPage(0);
  };

  const exportToExcel = async () => {
    setExporting(true);
    try {
      const response = await axios.get(FEES_ROUTES.VARIABLE, {
        params: {
          ...buildFilterParams(),
          export: 1,
        },
      });

      if (!response.data.success) {
        setSnackbarMessage(response.data.message || "Failed to export records.");
        setOpenSnackbar(true);
        return;
      }

      const recordsToExport = Array.isArray(response.data.data) ? response.data.data : [];
      if (recordsToExport.length === 0) {
        setSnackbarMessage("No records found to export.");
        setOpenSnackbar(true);
        return;
      }

      const dataForExport = recordsToExport.map((item) => ({
        ID: item.id,
        "Student ID": item.student_id,
        Particular: item.particular,
        Amount: item.amount,
        "Date/Time": formatDateTime(item.DateTime),
        "Paid Amount": item.paid_amount,
        "Payment Date": formatDate(item.payment_date),
        Remarks: item.remarks,
      }));

      const ws = XLSX.utils.json_to_sheet(dataForExport);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Variable Fee Transactions");

      const today = new Date();
      const dateString = `${today.getDate()}-${today.getMonth() + 1}-${today.getFullYear()}`;
      const fileName = `Variable_Fee_Transactions_${dateString}.xlsx`;

      XLSX.writeFile(wb, fileName);
    } catch (error) {
      setSnackbarMessage("Failed to export fee structures.");
      setOpenSnackbar(true);
    } finally {
      setExporting(false);
    }
  };

  const displayedRows = isServerPaginated
    ? structures
    : structures.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box sx={{ pt: 1, px: 1 }}>
        {/* Header Title and Actions */}
        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="center"
          sx={{
            mb: 2.5,
            flexDirection: { xs: "column", sm: "row" },
            gap: { xs: 2, sm: 0 },
            width: "100%",
          }}
        >
          <Typography
            variant="h5"
            sx={{
              fontWeight: "bold",
              color: "#CC7A00",
              fontFamily: '"Outfit", "Inter", sans-serif',
            }}
          >
            Variable Fee List
          </Typography>
          <Box display="flex" gap={1.5} sx={{ width: { xs: "100%", sm: "auto" }, justifyContent: "flex-end" }}>
            <Button
              variant="contained"
              color="success"
              startIcon={exporting ? <CircularProgress size={16} color="inherit" /> : <DownloadIcon />}
              onClick={exportToExcel}
              disabled={exporting}
              sx={{
                height: 40,
                backgroundColor: "#2e7d32",
                "&:hover": { backgroundColor: "#1b5e20" },
                textTransform: "none",
                fontWeight: "medium",
              }}
            >
              {exporting ? "Exporting..." : "Export"}
            </Button>
            <Button
              variant="contained"
              color="warning"
              onClick={() => navigate("/variable-transactions")}
              sx={{
                height: 40,
                backgroundColor: "#CC7A00",
                "&:hover": { backgroundColor: "#b36b00" },
                textTransform: "none",
                fontWeight: "medium",
              }}
            >
              Variable Fee Transactions
            </Button>
          </Box>
        </Box>

        {/* Filters Panel */}
        <Paper
          elevation={1}
          sx={{
            p: 2,
            mb: 3,
            borderRadius: 2,
            backgroundColor: "#ffffff",
            boxShadow: "0 2px 8px rgba(0, 0, 0, 0.05)",
          }}
        >
          <Grid container spacing={2} alignItems="center">
            {/* Search Student ID */}
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search Student ID"
                variant="outlined"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <SearchIcon
                      fontSize="small"
                      sx={{ color: "action.active", mr: 1 }}
                    />
                  ),
                  endAdornment: searchTerm && (
                    <IconButton
                      size="small"
                      onClick={() => setSearchTerm("")}
                    >
                      <ClearIcon fontSize="small" />
                    </IconButton>
                  ),
                }}
              />
            </Grid>

            {/* Search Remarks */}
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search Remarks"
                variant="outlined"
                value={remarksSearchTerm}
                onChange={(e) => setRemarksSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <SearchIcon
                      fontSize="small"
                      sx={{ color: "action.active", mr: 1 }}
                    />
                  ),
                  endAdornment: remarksSearchTerm && (
                    <IconButton
                      size="small"
                      onClick={() => setRemarksSearchTerm("")}
                    >
                      <ClearIcon fontSize="small" />
                    </IconButton>
                  ),
                }}
              />
            </Grid>

            {/* From Date */}
            <Grid item xs={12} sm={6} md={2.5}>
              <DatePicker
                label="From Date"
                value={fromDate}
                onChange={(newValue) => {
                  setFromDate(newValue);
                  setPage(0);
                }}
                renderInput={(params) => (
                  <TextField {...params} fullWidth size="small" />
                )}
              />
            </Grid>

            {/* To Date */}
            <Grid item xs={12} sm={6} md={2.5}>
              <DatePicker
                label="To Date"
                value={toDate}
                onChange={(newValue) => {
                  setToDate(newValue);
                  setPage(0);
                }}
                renderInput={(params) => (
                  <TextField {...params} fullWidth size="small" />
                )}
                minDate={fromDate}
              />
            </Grid>

            {/* Clear Filters */}
            <Grid item xs={12} sm={6} md="auto">
              <Tooltip title="Clear filters">
                <IconButton
                  onClick={clearFilters}
                  sx={{
                    border: "1px solid rgba(0, 0, 0, 0.23)",
                    borderRadius: 1,
                    height: 40,
                    width: 40,
                    backgroundColor: "#ffffff",
                    "&:hover": {
                      backgroundColor: "rgba(0, 0, 0, 0.04)",
                      borderColor: "rgba(0, 0, 0, 0.87)",
                    },
                  }}
                >
                  <ClearIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Grid>
          </Grid>
        </Paper>

        <TableContainer
          component={Paper}
          sx={{
            width: "100%",
            overflowX: "auto",
            borderRadius: 2,
            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.05)",
            border: "1px solid rgba(224, 224, 224, 1)",
          }}
        >
          <Table>
            <TableHead style={{ backgroundColor: "#CC7A00" }}>
              <TableRow>
                <TableCell style={{ color: "white" }}>ID</TableCell>
                <TableCell style={{ color: "white" }}>Student ID</TableCell>
                <TableCell style={{ color: "white" }}>Particular</TableCell>
                <TableCell style={{ color: "white" }}>Amount</TableCell>
                {/* <TableCell style={{ color: "white" }}>Paid</TableCell> */}
                <TableCell style={{ color: "white" }}>Date/Time</TableCell>
                {/* <TableCell style={{ color: "white" }}>Payment Status</TableCell> */}
                <TableCell style={{ color: "white" }}>Paid Amount</TableCell>
                <TableCell style={{ color: "white" }}>Payment Date</TableCell>
                <TableCell style={{ color: "white" }}>Remarks</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                    <CircularProgress size={24} sx={{ color: "#CC7A00", mr: 1.5, verticalAlign: "middle" }} />
                    <Typography component="span" variant="body2" color="text.secondary">
                      Loading...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : displayedRows.length > 0 ? (
                displayedRows.map((row) => (
                  <TableRow key={row.id} hover>
                    <TableCell>{row.id}</TableCell>
                    <TableCell>{row.student_id}</TableCell>
                    <TableCell>{row.particular}</TableCell>
                    <TableCell>{row.amount}</TableCell>
                    {/* <TableCell>{row.Paid}</TableCell> */}
                    <TableCell>{formatDateTime(row.DateTime)}</TableCell>
                    {/* <TableCell>{getStatusChip(row.payment_status)}</TableCell> */}
                    <TableCell>{row.paid_amount}</TableCell>
                    <TableCell>{formatDate(row.payment_date)}</TableCell>
                    <TableCell>{row.remarks || "-"}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={8} align="center">
                    No records found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TablePagination
                  rowsPerPageOptions={[5, 10, 15, 25]}
                  count={totalCount}
                  rowsPerPage={rowsPerPage}
                  page={page}
                  onPageChange={handleChangePage}
                  onRowsPerPageChange={handleChangeRowsPerPage}
                />
              </TableRow>
            </TableFooter>
          </Table>
        </TableContainer>

        <Snackbar
          open={openSnackbar}
          autoHideDuration={6000}
          onClose={() => setOpenSnackbar(false)}
          message={snackbarMessage}
        />
      </Box>
    </LocalizationProvider>
  );
};

export default VariableFeeStructureList;
