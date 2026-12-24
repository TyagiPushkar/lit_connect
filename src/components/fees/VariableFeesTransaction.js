"use client"; // This directive is necessary for client-side React components in Next.js App Router

import React, { useEffect, useState } from "react";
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
  Button,
  TextField,
  MenuItem,
  Grid, // Import Grid
  FormControl,
  InputLabel,
  Select,
  Box,
  IconButton,
  Tooltip,
  Typography,
  Collapse,
} from "@mui/material";
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import DownloadIcon from '@mui/icons-material/Download';
import FilterListIcon from '@mui/icons-material/FilterList';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import axios from "axios";
import TransactionDialog from "./TransactionDialog";
// Assuming AddFeeStructureDialog is a separate component you have
// import AddFeeStructureDialog from "./AddFeeStructureDialog";
// Assuming useNavigate is used for routing, keep it if needed elsewhere
import { useNavigate } from "react-router-dom";
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import * as XLSX from 'xlsx';
import { FEES_ROUTES } from "../../routes";

// Placeholder for AddFeeStructureDialog if it's not provided
const AddFeeStructureDialog = ({ open, onClose, onSuccess }) => {
  if (!open) return null;
  return (
    <div style={{
      position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
      backgroundColor: 'white', padding: '20px', border: '1px solid #ccc', zIndex: 1000
    }}>
      <h3>Add Fee Structure Dialog (Placeholder)</h3>
      <p>This is a placeholder for your AddFeeStructureDialog component.</p>
      <Button onClick={onClose}>Close</Button>
    </div>
  );
};


const VariableFeesTransaction = () => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [structures, setStructures] = useState([]);
  const [filteredStructures, setFilteredStructures] = useState([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [receiptDialogOpen, setReceiptDialogOpen] = useState(false);

  const handleOpenReceipt = (row) => {
    setSelectedTransaction(row);
    setReceiptDialogOpen(true);
  };
  const [openSnackbar, setOpenSnackbar] = useState(false);
  const navigate = useNavigate(); // Keep if used elsewhere, otherwise can be removed

  // Filter states
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [remarkSearchTerm, setRemarkSearchTerm] = useState("");
  const [modeIdSearchTerm, setModeIdSearchTerm] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [installmentFilter, setInstallmentFilter] = useState("");
  const [sessionFilter, setSessionFilter] = useState("");
  const [modeFilter, setModeFilter] = useState("");
  const [fromDate, setFromDate] = useState(null);
  const [toDate, setToDate] = useState(null);

  useEffect(() => {
    fetchFeeStructures();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [structures, searchTerm, remarkSearchTerm, modeIdSearchTerm, courseFilter, branchFilter, installmentFilter, sessionFilter, modeFilter, fromDate, toDate]);

  const fetchFeeStructures = async () => {
    try {
      const response = await axios.get(
        FEES_ROUTES.GET_VARIABLE_FEES_TRANSACTION,
      );
      if (response.data.success) {
        setStructures(response.data.data);
      } else {
        setSnackbarMessage(response.data.message);
        setOpenSnackbar(true);
      }
    } catch (error) {
      setSnackbarMessage("Failed to fetch fee structures.");
      setOpenSnackbar(true);
    }
  };

  const getBranchValue = (item) => item?.branch || item?.Branch || item?.course || "";

  const applyFilters = () => {
    let filtered = [...structures];
    // Apply search filter (by ID or name)
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.stu_id?.toString().toLowerCase().includes(term) ||
          (item.CandidateName && item.CandidateName.toLowerCase().includes(term))
      );
    }
    // Apply remark search filter
    if (remarkSearchTerm) {
      const term = remarkSearchTerm.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.Remark && item.Remark.toLowerCase().includes(term)
      );
    }
    // Apply mode ID search filter
    if (modeIdSearchTerm) {
      const term = modeIdSearchTerm.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.mode_id && item.mode_id.toString().toLowerCase().includes(term)
      );
    }
    // Apply course filter
    if (courseFilter) {
      filtered = filtered.filter(
        (item) => item.course && item.course === courseFilter
      );
    }
    // Apply branch filter
    if (branchFilter) {
      filtered = filtered.filter(
        (item) => getBranchValue(item) === branchFilter
      );
    }
    // Apply installment filter
    if (installmentFilter) {
      filtered = filtered.filter(
        (item) => item.installment && item.installment === installmentFilter
      );
    }
    // Apply session filter
    if (sessionFilter) {
      filtered = filtered.filter(
        (item) => item.Session && item.Session === sessionFilter
      );
    }
    // Apply mode filter
    if (modeFilter) {
      filtered = filtered.filter(
        (item) => item.mode && item.mode === modeFilter
      );
    }
    // Apply date range filter
    if (fromDate) {
      filtered = filtered.filter(item => {
        if (!item.payment_date) return false;
        const paymentDate = new Date(item.payment_date);
        return paymentDate >= new Date(fromDate);
      });
    }
    if (toDate) {
      filtered = filtered.filter(item => {
        if (!item.payment_date) return false;
        const paymentDate = new Date(item.payment_date);
        // Set to end of day for toDate comparison
        const endOfDay = new Date(toDate);
        endOfDay.setHours(23, 59, 59, 999);
        return paymentDate <= endOfDay;
      });
    }
    setFilteredStructures(filtered);
    setPage(0); // Reset to first page when filters change
  };

  const handleChangePage = (event, newPage) => setPage(newPage);
  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const clearFilters = () => {
    setSearchTerm("");
    setRemarkSearchTerm("");
    setModeIdSearchTerm("");
    setCourseFilter("");
    setBranchFilter("");
    setInstallmentFilter("");
    setSessionFilter("");
    setModeFilter("");
    setFromDate(null);
    setToDate(null);
  };

  const activeFilterCount = [
    searchTerm,
    remarkSearchTerm,
    modeIdSearchTerm,
    courseFilter,
    branchFilter,
    installmentFilter,
    sessionFilter,
    modeFilter,
    fromDate,
    toDate,
  ].filter(Boolean).length;

  const exportToExcel = () => {
    // Prepare data for export
    const dataForExport = filteredStructures.map(item => ({
      "Student ID": item.stu_id,
      "Student Name": item.CandidateName,
      "Course": item.course,
      "Branch": getBranchValue(item),
      "Session": item.Session,
      "Particular": item.particular || item.Particular || "",
      "Payment Mode": item.mode,
      "Mode ID": item.mode_id,
      "Total Amount": item.total_amount,
      "Deposit Amount": item.deposit_amount,
      "Balance Amount": item.balance_amount,
      "Payment Date": formatDate(item.payment_date),
      "Remark": item.Remark,
      "Deposit By": item.added_by
    }));
    // Create worksheet
    const ws = XLSX.utils.json_to_sheet(dataForExport);

    // Create workbook
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Fee Transactions");

    // Generate file name with current date
    const today = new Date();
    const dateString = `${today.getDate()}-${today.getMonth() + 1}-${today.getFullYear()}`;
    const fileName = `Fee_Transactions_${dateString}.xlsx`;

    // Export the file
    XLSX.writeFile(wb, fileName);
  };

  // Get unique values for filters
  const uniqueCourses = [...new Set(structures.map(item => item.course))].filter(Boolean);
  const uniqueBranches = [...new Set(structures.map(item => getBranchValue(item)))].filter(Boolean);
  const uniqueInstallments = [...new Set(structures.map(item => item.installment))].filter(Boolean);
  const uniqueSessions = [...new Set(structures.map(item => item.Session))].filter(Boolean);
  const uniqueModes = [...new Set(structures.map(item => item.mode))].filter(Boolean);

  const formatDate = (datetime) => {
    if (!datetime) return "-";
    const dateObj = new Date(datetime);
    const day = String(dateObj.getDate()).padStart(2, "0");
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const year = dateObj.getFullYear();
    return `${day}/${month}/${year}`;
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}> {/* Overall container padding */}
        {/* Header Title and Actions */}
        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="center"
          sx={{
            mb: 2,
            flexDirection: { xs: 'column', sm: 'row' },
            gap: { xs: 2, sm: 0 },
            width: "100%",
            flexShrink: 0
          }}
        >
          <Typography
            variant="h5"
            sx={{
              fontWeight: 'bold',
              color: '#CC7A00',
              fontFamily: '"Outfit", "Inter", sans-serif'
            }}
          >
            Variable Fee Transaction List
          </Typography>
          <Box display="flex" gap={1.5} sx={{ width: { xs: '100%', sm: 'auto' }, justifyContent: 'flex-end' }}>
            <Button
              variant={filtersExpanded ? "contained" : "outlined"}
              startIcon={<FilterListIcon />}
              endIcon={filtersExpanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
              onClick={() => setFiltersExpanded((prev) => !prev)}
              sx={{
                height: 40,
                textTransform: 'none',
                fontWeight: 'medium',
                borderColor: '#CC7A00',
                color: filtersExpanded ? '#ffffff' : '#CC7A00',
                backgroundColor: filtersExpanded ? '#CC7A00' : 'transparent',
                '&:hover': {
                  borderColor: '#B8690A',
                  backgroundColor: filtersExpanded ? '#B8690A' : 'rgba(204, 122, 0, 0.08)',
                },
              }}
            >
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </Button>
            <Button
              variant="contained"
              color="success"
              startIcon={<DownloadIcon />}
              onClick={exportToExcel}
              sx={{
                height: 40,
                backgroundColor: '#2e7d32',
                '&:hover': { backgroundColor: '#1b5e20' },
                textTransform: 'none',
                fontWeight: 'medium'
              }}
            >
              Export
            </Button>
          </Box>
        </Box>

        {/* Collapsible Filters Panel */}
        <Collapse in={filtersExpanded} sx={{ flexShrink: 0 }}>
          <Paper
            elevation={1}
            sx={{
              p: 2,
              mb: 2,
              borderRadius: 2,
              backgroundColor: '#ffffff',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
            }}
          >
          <Grid container spacing={2} alignItems="center">
            {/* Search ID/Name */}
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search ID/Name"
                variant="outlined"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: (<SearchIcon fontSize="small" sx={{ color: 'action.active', mr: 1 }} />),
                  endAdornment: searchTerm && (
                    <IconButton size="small" onClick={() => setSearchTerm("")}>
                      <ClearIcon fontSize="small" />
                    </IconButton>
                  ),
                }}
              />
            </Grid>

            {/* Search Remark */}
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search Remark"
                variant="outlined"
                value={remarkSearchTerm}
                onChange={(e) => setRemarkSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: (<SearchIcon fontSize="small" sx={{ color: 'action.active', mr: 1 }} />),
                  endAdornment: remarkSearchTerm && (
                    <IconButton size="small" onClick={() => setRemarkSearchTerm("")}>
                      <ClearIcon fontSize="small" />
                    </IconButton>
                  ),
                }}
              />
            </Grid>

            {/* Search Mode ID */}
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search Mode ID"
                variant="outlined"
                value={modeIdSearchTerm}
                onChange={(e) => setModeIdSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: (<SearchIcon fontSize="small" sx={{ color: 'action.active', mr: 1 }} />),
                  endAdornment: modeIdSearchTerm && (
                    <IconButton size="small" onClick={() => setModeIdSearchTerm("")}>
                      <ClearIcon fontSize="small" />
                    </IconButton>
                  ),
                }}
              />
            </Grid>

            {/* Course */}
            <Grid item xs={6} sm={4} md={2}>
              <FormControl fullWidth size="small">
                <InputLabel>Course</InputLabel>
                <Select value={courseFilter} label="Course" onChange={(e) => setCourseFilter(e.target.value)}>
                  <MenuItem value="">All Courses</MenuItem>
                  {uniqueCourses.map((course) => (
                    <MenuItem key={course} value={course}>{course}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            {/* Branch */}
            <Grid item xs={6} sm={4} md={2}>
              <FormControl fullWidth size="small">
                <InputLabel>Branch</InputLabel>
                <Select value={branchFilter} label="Branch" onChange={(e) => setBranchFilter(e.target.value)}>
                  <MenuItem value="">All Branches</MenuItem>
                  {uniqueBranches.map((branch) => (
                    <MenuItem key={branch} value={branch}>{branch}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            {/* Session */}
            <Grid item xs={6} sm={4} md={2}>
              <FormControl fullWidth size="small">
                <InputLabel>Session</InputLabel>
                <Select value={sessionFilter} label="Session" onChange={(e) => setSessionFilter(e.target.value)}>
                  <MenuItem value="">All Sessions</MenuItem>
                  {uniqueSessions.map((session) => (
                    <MenuItem key={session} value={session}>
                      {session}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            {/* Payment Mode */}
            <Grid item xs={6} sm={4} md={2}>
              <FormControl fullWidth size="small">
                <InputLabel>Payment Mode</InputLabel>
                <Select value={modeFilter} label="Payment Mode" onChange={(e) => setModeFilter(e.target.value)}>
                  <MenuItem value="">All Modes</MenuItem>
                  {uniqueModes.map((mode) => (
                    <MenuItem key={mode} value={mode}>{mode}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            {/* From Date */}
            <Grid item xs={12} sm={4} md={3}>
              <DatePicker
                label="From Date"
                value={fromDate}
                onChange={(newValue) => setFromDate(newValue)}
                renderInput={(params) => <TextField {...params} fullWidth size="small" />}
              />
            </Grid>

            {/* To Date */}
            <Grid item xs={12} sm={4} md={3}>
              <DatePicker
                label="To Date"
                value={toDate}
                onChange={(newValue) => setToDate(newValue)}
                renderInput={(params) => <TextField {...params} fullWidth size="small" />}
                minDate={fromDate}
              />
            </Grid>

            {/* Clear Filters Button */}
            <Grid item xs={12} sm={4} md="auto">
              <Tooltip title="Clear filters">
                <IconButton
                  onClick={clearFilters}
                  sx={{
                    border: '1px solid rgba(0, 0, 0, 0.23)',
                    borderRadius: 1,
                    height: 40,
                    width: 40,
                    backgroundColor: '#ffffff',
                    '&:hover': {
                      backgroundColor: 'rgba(0, 0, 0, 0.04)',
                      borderColor: 'rgba(0, 0, 0, 0.87)'
                    }
                  }}
                >
                  <ClearIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Grid>
          </Grid>
        </Paper>
        </Collapse>

        {/* AddFeeStructureDialog is assumed to be an external component */}
        <AddFeeStructureDialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          onSuccess={fetchFeeStructures}
        />

        <Box
          sx={{
            width: '100%',
            flexGrow: 1,
            flexShrink: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            backgroundColor: '#ffffff',
            borderRadius: 2,
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
            border: '1px solid rgba(224, 224, 224, 1)'
          }}
        >
          <TableContainer
            sx={{
              width: '100%',
              flexGrow: 1,
              minHeight: 0,
              overflow: 'auto'
            }}
          >
            <Table stickyHeader>
            <TableHead sx={{
              '& th': {
                backgroundColor: '#CC7A00 !important',
                color: 'white',
                fontWeight: 'bold'
              }
            }}>
              <TableRow>
                <TableCell style={{ color: "white", fontWeight: 'bold' }}>Student ID</TableCell>
                <TableCell style={{ color: "white", fontWeight: 'bold' }}>Student Name</TableCell>
                <TableCell style={{ color: "white", fontWeight: 'bold' }}>Course</TableCell>
                <TableCell style={{ color: "white", fontWeight: 'bold' }}>Session</TableCell>
                <TableCell style={{ color: "white", fontWeight: 'bold' }}>Particular</TableCell>
                <TableCell style={{ color: "white", fontWeight: 'bold' }}>Mode</TableCell>
                <TableCell style={{ color: "white", fontWeight: 'bold' }}>Mode Id</TableCell>
                <TableCell style={{ color: "white", fontWeight: 'bold' }}>Total Amount</TableCell>
                <TableCell style={{ color: "white", fontWeight: 'bold' }}>Deposit Amount</TableCell>
                <TableCell style={{ color: "white", fontWeight: 'bold' }}>Balance Amount</TableCell>
                <TableCell style={{ color: "white", fontWeight: 'bold' }}>Payment Date</TableCell>
                <TableCell style={{ color: "white", fontWeight: 'bold' }}>Remark</TableCell>
                <TableCell style={{ color: "white", fontWeight: 'bold' }}>Deposit By</TableCell>
                <TableCell align="center" style={{ color: "white", fontWeight: 'bold' }}>Download Receipt</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredStructures
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                .map((row) => (
                  <TableRow key={row.id} hover>
                    <TableCell>{row.stu_id}</TableCell>
                    <TableCell>{row.CandidateName}</TableCell>
                    <TableCell>{row.course}</TableCell>
                    <TableCell>{row.Session}</TableCell>
                    <TableCell>{row.particular}</TableCell>
                    <TableCell>{row.mode}</TableCell>
                    <TableCell>{row.mode_id}</TableCell>
                    <TableCell>{row.total_amount}</TableCell>
                    <TableCell>{row.deposit_amount}</TableCell>
                    <TableCell>{row.balance_amount}</TableCell>
                    <TableCell>{formatDate(row.payment_date)}</TableCell>
                    <TableCell>{row.Remark}</TableCell>
                    <TableCell>{row.added_by}</TableCell>
                    <TableCell align="center">
                      <Button
                        variant="outlined"
                        size="small"
                        startIcon={<DownloadIcon />}
                        onClick={() => handleOpenReceipt(row)}
                        sx={{
                          color: '#CC7A00',
                          borderColor: '#CC7A00',
                          textTransform: 'none',
                          fontWeight: 'bold',
                          fontSize: '0.75rem',
                          py: 0.5,
                          px: 1.5,
                          whiteSpace: 'nowrap',
                          '&:hover': {
                            borderColor: '#b56700',
                            backgroundColor: 'rgba(204, 122, 0, 0.08)',
                            color: '#b56700'
                          }
                        }}
                      >
                        Receipt
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </TableContainer>
          <TablePagination
            component="div"
            rowsPerPageOptions={[5, 10, 15, 25]}
            count={filteredStructures.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            sx={{
              flexShrink: 0,
              borderTop: '1px solid rgba(224, 224, 224, 1)',
              backgroundColor: '#ffffff'
            }}
          />
        </Box>
        {/* Fee Payment Receipt Dialog */}
        {selectedTransaction && (
          <TransactionDialog
            open={receiptDialogOpen}
            transactionData={selectedTransaction}
            isVariableFee={true}
            feeType="Variable Fee"
            onClose={() => {
              setReceiptDialogOpen(false);
              setSelectedTransaction(null);
            }}
          />
        )}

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

export default VariableFeesTransaction;