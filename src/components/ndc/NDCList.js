"use client";

import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Button,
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
  TextField,
  Tooltip,
  IconButton,
  Box,
  Chip,
  Stack,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControlLabel,
  Checkbox,
  Menu,
  MenuItem,
  CircularProgress,
} from "@mui/material";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import FilterListIcon from "@mui/icons-material/FilterList";
import ClearIcon from "@mui/icons-material/Clear";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import VisibilityIcon from "@mui/icons-material/Visibility";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import axios from "axios";
import * as XLSX from "xlsx";
import { useAuth } from "../auth/AuthContext";
import { EMPLOYEE_ROUTES, NDC_ROUTES } from "../../routes";

const NDCList = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [openSnackbar, setOpenSnackbar] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState(
    () => sessionStorage.getItem("ndc_searchQuery") || "",
  );
  const [page, setPage] = useState(() =>
    parseInt(sessionStorage.getItem("ndc_page") || "0", 10),
  );
  const [rowsPerPage, setRowsPerPage] = useState(() =>
    parseInt(sessionStorage.getItem("ndc_rowsPerPage") || "10", 10),
  );
  const [isExporting, setIsExporting] = useState(false);
  const [loading, setLoading] = useState(false);

  // Filter states
  const [courseFilter, setCourseFilter] = useState(
    () => sessionStorage.getItem("ndc_courseFilter") || "",
  );
  const [batchFilter, setBatchFilter] = useState(
    () => sessionStorage.getItem("ndc_batchFilter") || "",
  );
  const [semesterFilter, setSemesterFilter] = useState(
    () => sessionStorage.getItem("ndc_semesterFilter") || "",
  );
  const [showFilters, setShowFilters] = useState(
    () => sessionStorage.getItem("ndc_showFilters") === "true",
  );
  const [statusFilter, setStatusFilter] = useState(
    () => sessionStorage.getItem("ndc_statusFilter") || "all",
  );
  const [isActiveFilter, setIsActiveFilter] = useState(
    () => sessionStorage.getItem("ndc_isActiveFilter") || "all",
  ); // 'all', 'active', 'inactive'
  const [employeeStatus, setEmployeeStatus] = useState({});

  const isFirstFilter = useRef(true);

  // Keep sessionStorage in sync
  useEffect(() => {
    sessionStorage.setItem("ndc_searchQuery", searchQuery);
    sessionStorage.setItem("ndc_courseFilter", courseFilter);
    sessionStorage.setItem("ndc_batchFilter", batchFilter);
    sessionStorage.setItem("ndc_semesterFilter", semesterFilter);
    sessionStorage.setItem("ndc_showFilters", showFilters.toString());
    sessionStorage.setItem("ndc_statusFilter", statusFilter);
    sessionStorage.setItem("ndc_isActiveFilter", isActiveFilter);
    sessionStorage.setItem("ndc_page", page.toString());
    sessionStorage.setItem("ndc_rowsPerPage", rowsPerPage.toString());
  }, [
    searchQuery,
    courseFilter,
    batchFilter,
    semesterFilter,
    showFilters,
    statusFilter,
    isActiveFilter,
    page,
    rowsPerPage,
  ]);

  // Action Menu
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedStudentForMenu, setSelectedStudentForMenu] = useState(null);

  // Admin Approval Dialog
  const [openAdminApprovalDialog, setOpenAdminApprovalDialog] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [approvalChecks, setApprovalChecks] = useState({
    Library: false,
    "Variable Fee": false,
    "Academic Fee": false,
  });
  const [approvalRemarks, setApprovalRemarks] = useState({
    Library: "Book not returned from library",
    "Variable Fee": "Fee pending",
    "Academic Fee": "Tuition pending",
  });
  const [approvalStatus, setApprovalStatus] = useState("Approved");
  const [approvalLoading, setApprovalLoading] = useState(false);

  // Admin Approval List Dialog
  const [openAdminApprovalListDialog, setOpenAdminApprovalListDialog] =
    useState(false);
  const [adminApprovalList, setAdminApprovalList] = useState([]);
  const [adminApprovalLoading, setAdminApprovalLoading] = useState(false);

  // Issue Form Dialog
  const [openIssueFormDialog, setOpenIssueFormDialog] = useState(false);
  const [existingExamForms, setExistingExamForms] = useState([]);
  const [issueFormLoading, setIssueFormLoading] = useState(false);
  const [issueFormSubmitting, setIssueFormSubmitting] = useState(false);

  // Pagination for dialogs
  const [adminApprovalPage, setAdminApprovalPage] = useState(0);
  const [adminApprovalRowsPerPage, setAdminApprovalRowsPerPage] = useState(5);
  const [examFormsPage, setExamFormsPage] = useState(0);
  const [examFormsRowsPerPage, setExamFormsRowsPerPage] = useState(5);

  // Extract unique values for filters
  const uniqueCourses = [
    ...new Set(students.map((student) => student.Course).filter(Boolean)),
  ].sort();
  // console.log("Unique Courses:", uniqueCourses);
  const uniqueBatches = [
    ...new Set(students.map((student) => student.Session).filter(Boolean)),
  ].sort((a, b) => b.localeCompare(a));
  const uniqueSemesters = [
    ...new Set(students.map((student) => student.Sem).filter(Boolean)),
  ].sort();

  useEffect(() => {
    fetchNDCDues();
    fetchEmployeeStatus();
  }, []);

  const fetchEmployeeStatus = async () => {
    try {
      const response = await axios.get(
        `${EMPLOYEE_ROUTES.LIST_STUDENTS}?Tenent_Id=1`,
      );
      if (response.data && response.data.success && Array.isArray(response.data.data)) {
        const statusMap = {};
        response.data.data.forEach((emp) => {
          const isActiveVal = Number(emp.IsActive);
          statusMap[emp.EmpId] =
            isActiveVal === 2 ? "hold" : isActiveVal === 1 ? "active" : "inactive";
        });
        setEmployeeStatus(statusMap);
      }
    } catch (error) {
      console.error("Error fetching employee status:", error);
    }
  };

  const getStudentStatus = (student) => {
    if (student.IsActive !== undefined && student.IsActive !== null) {
      const val = Number(student.IsActive);
      if (val === 2) return "hold";
      if (val === 1) return "active";
      return "inactive";
    }
    if (employeeStatus[student.StudentID] !== undefined) {
      return employeeStatus[student.StudentID];
    }
    return "active"; // Default to active
  };

  const STATUS_META = {
    active: { label: "Active", color: "success" },
    hold: { label: "Hold", color: "warning" },
    inactive: { label: "Inactive", color: "error" },
  };

  useEffect(() => {
    if (students.length === 0) return;

    let shouldResetPage = true;
    if (isFirstFilter.current) {
      isFirstFilter.current = false;
      shouldResetPage = false;
    }

    applyFilters(shouldResetPage);
  }, [
    students,
    searchQuery,
    courseFilter,
    batchFilter,
    semesterFilter,
    statusFilter,
    isActiveFilter,
    employeeStatus,
  ]);

  const fetchNDCDues = async () => {
    setLoading(true);
    try {
      const response = await axios.get(
        NDC_ROUTES.GET_DUES,
      );
      if (response.data.success) {
        setStudents(response.data.data);
        // console.log("Fetched NDC dues data:", response.data.data);
        setFilteredStudents(response.data.data);
      } else {
        setSnackbarMessage(response.data.message || "Failed to fetch NDC dues");
        setOpenSnackbar(true);
      }
    } catch (error) {
      setSnackbarMessage("Error fetching NDC dues.");
      setOpenSnackbar(true);
      console.error("Error fetching NDC dues:", error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = (shouldResetPage = true) => {
    let filtered = students;

    if (searchQuery) {
      const lower = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (student) =>
          (student.StudentID &&
            student.StudentID.toLowerCase().includes(lower)) ||
          (student.CandidateName &&
            student.CandidateName.toLowerCase().includes(lower)),
      );
    }

    if (courseFilter) {
      filtered = filtered.filter((student) => student.Course === courseFilter);
    }

    if (batchFilter) {
      filtered = filtered.filter((student) => student.Session === batchFilter);
    }

    if (semesterFilter) {
      filtered = filtered.filter((student) => student.Sem == semesterFilter);
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter(
        (student) =>
          student.ndc_status.toLowerCase() === statusFilter.toLowerCase(),
      );
    }

    if (isActiveFilter !== "all") {
      filtered = filtered.filter(
        (student) => getStudentStatus(student) === isActiveFilter,
      );
    }

    setFilteredStudents(filtered);
    if (shouldResetPage) {
      setPage(0);
    } else {
      const maxPage = Math.max(0, Math.ceil(filtered.length / rowsPerPage) - 1);
      if (page > maxPage) {
        setPage(maxPage);
      }
    }
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setCourseFilter("");
    setBatchFilter("");
    setSemesterFilter("");
    setStatusFilter("all");
    setIsActiveFilter("all");
  };

  const hasActiveFilters = () => {
    return (
      searchQuery ||
      courseFilter ||
      batchFilter ||
      semesterFilter ||
      statusFilter !== "all" ||
      isActiveFilter !== "all"
    );
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (searchQuery) count++;
    if (courseFilter) count++;
    if (batchFilter) count++;
    if (semesterFilter) count++;
    if (statusFilter !== "all") count++;
    if (isActiveFilter !== "all") count++;
    return count;
  };

  const handleChangePage = (event, newPage) => setPage(newPage);

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(Number.parseInt(event.target.value, 10));
    setPage(0);
  };

  // Dialog pagination handlers
  const handleAdminApprovalPageChange = (event, newPage) => {
    setAdminApprovalPage(newPage);
  };

  const handleAdminApprovalRowsPerPageChange = (event) => {
    setAdminApprovalRowsPerPage(Number.parseInt(event.target.value, 10));
    setAdminApprovalPage(0);
  };

  const handleExamFormsPageChange = (event, newPage) => {
    setExamFormsPage(newPage);
  };

  const handleExamFormsRowsPerPageChange = (event) => {
    setExamFormsRowsPerPage(Number.parseInt(event.target.value, 10));
    setExamFormsPage(0);
  };

  const handleViewClick = (studentId) => {
    navigate(`/student/${studentId}`);
  };

  const handleOpenMenu = (event, student) => {
    setAnchorEl(event.currentTarget);
    setSelectedStudentForMenu(student);
  };

  const handleCloseMenu = () => {
    setAnchorEl(null);
    setSelectedStudentForMenu(null);
  };

  const handleOpenAdminApproval = (student) => {
    setSelectedStudent(student);
    setApprovalChecks({
      Library: false,
      "Variable Fee": false,
      "Academic Fee": false,
    });
    setApprovalRemarks({
      Library: "Book not returned from library",
      "Variable Fee": "Fee pending",
      "Academic Fee": "Tuition pending",
    });
    setApprovalStatus("Approved");
    setOpenAdminApprovalDialog(true);
    handleCloseMenu();
  };

  const handleSubmitAdminApproval = async () => {
    const selectedTypes = Object.keys(approvalChecks).filter(
      (type) => approvalChecks[type],
    );

    if (selectedTypes.length === 0) {
      setSnackbarMessage("Please select at least one due type to approve");
      setOpenSnackbar(true);
      return;
    }

    setApprovalLoading(true);
    try {
      for (const dueType of selectedTypes) {
        const payload = {
          student_id: selectedStudent.StudentID,
          sem: selectedStudent.Sem,
          due_type: dueType,
          remark: approvalRemarks[dueType],
          status: approvalStatus,
          approved_by: "ADMIN01",
        };

        const response = await axios.post(
          NDC_ROUTES.ADMIN_APPROVE,
          payload,
        );

        if (!response.data.success) {
          setSnackbarMessage(
            response.data.message || `Failed to approve ${dueType}`,
          );
          setOpenSnackbar(true);
          setApprovalLoading(false);
          return;
        }
      }

      setSnackbarMessage("Approval(s) submitted successfully!");
      setOpenSnackbar(true);
      setOpenAdminApprovalDialog(false);
      fetchNDCDues();
    } catch (error) {
      setSnackbarMessage("Error submitting approval");
      setOpenSnackbar(true);
      console.error("Error submitting approval:", error);
    } finally {
      setApprovalLoading(false);
    }
  };

  const handleOpenAdminApprovalList = async (student) => {
    setSelectedStudent(student);
    setAdminApprovalLoading(true);
    try {
      const response = await axios.get(
        `${NDC_ROUTES.GET_ADMIN_APPROVE}?student_id=${student.StudentID}`,
      );
      if (response.data.success) {
        setAdminApprovalList(response.data.data);
      } else {
        setSnackbarMessage(
          response.data.message || "Failed to fetch approvals",
        );
        setOpenSnackbar(true);
      }
    } catch (error) {
      setSnackbarMessage("Error fetching approvals");
      setOpenSnackbar(true);
      console.error("Error fetching approvals:", error);
    } finally {
      setAdminApprovalLoading(false);
      setOpenAdminApprovalListDialog(true);
      handleCloseMenu();
    }
  };

  const handleOpenIssueForm = async (student) => {
    setSelectedStudent(student);
    setIssueFormLoading(true);
    try {
      const response = await axios.get(
        `${NDC_ROUTES.GET_EXAM_FORM}?student_id=${student.StudentID}`,
      );
      if (response.data.success) {
        setExistingExamForms(response.data.data);
      } else {
        setExistingExamForms([]);
      }
    } catch (error) {
      setExistingExamForms([]);
      console.error("Error fetching exam forms:", error);
    } finally {
      setIssueFormLoading(false);
      setOpenIssueFormDialog(true);
      handleCloseMenu();
    }
  };

  const handleSubmitIssueForm = async () => {
    setIssueFormSubmitting(true);
    try {
      const currentYear = new Date().getFullYear();
      const currentMonth = new Date().getMonth() + 1;
      const semester = selectedStudent.Sem;
      const sessionYear =
        currentMonth >= 8
          ? `${currentYear}-${currentYear + 1}`
          : `${currentYear - 1}-${currentYear}`;

      const payload = {
        student_id: selectedStudent.StudentID,
        form_type: "Regular",
        sem: semester,
        session: sessionYear,
        issued_by: "ADMIN01",
      };

      const response = await axios.post(
        NDC_ROUTES.ISSUE_EXAM_FORM,
        payload,
      );

      if (response.data.success) {
        setSnackbarMessage("Exam form issued successfully!");
        setOpenSnackbar(true);
        setOpenIssueFormDialog(false);
      } else {
        setSnackbarMessage(response.data.message || "Failed to issue form");
        setOpenSnackbar(true);
      }
    } catch (error) {
      setSnackbarMessage("Error issuing exam form");
      setOpenSnackbar(true);
      console.error("Error issuing exam form:", error);
    } finally {
      setIssueFormSubmitting(false);
    }
  };

  const exportToExcel = () => {
    setIsExporting(true);

    const dataForExport = filteredStudents.map((student) => ({
      "Student ID": student.StudentID,
      Name: student.CandidateName,
      Status: STATUS_META[getStudentStatus(student)].label,
      Course: student.Course,
      Semester: student.Sem,
      Session: student.Session,
      "Library Fee": student.library_status,
      "Variable Fee": student.variable_fee_status,
      "Academic Fee": student.academic_fee_status,
      "Mid Term Exam": student.mid_term_exam,
      "Att Hold": student.att_hold || "No",
      "Overall Status": getOverallStatus(student),
    }));

    const ws = XLSX.utils.json_to_sheet(dataForExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "NDC Dues Report");

    const fileName = `NDC_Dues_Report_${new Date()
      .toISOString()
      .slice(0, 10)}.xlsx`;
    XLSX.writeFile(wb, fileName);
    setIsExporting(false);

    setSnackbarMessage("Excel report downloaded successfully!");
    setOpenSnackbar(true);
  };

  const getOverallStatus = (student) => {
    const statuses = [
      student.library_status,
      student.variable_fee_status,
      student.academic_fee_status,
    ];
    return statuses.every((status) => status.toLowerCase() === "clear")
      ? "Clear"
      : "Due";
  };

  const getStatusIcon = (status) => {
    const isClear = status.toLowerCase() === "clear";
    return isClear ? (
      <CheckCircleIcon style={{ color: "green" }} />
    ) : (
      <CancelIcon style={{ color: "red" }} />
    );
  };

  const getStatusChip = (status) => {
    const isClear = status.toLowerCase() === "clear";
    return (
      <Chip
        label={status}
        color={isClear ? "success" : "error"}
        size="small"
        icon={getStatusIcon(status)}
        variant="outlined"
      />
    );
  };

  const getAttHoldChip = (attHold) => {
    const isHeld = String(attHold || "").trim().toLowerCase() === "yes";
    return (
      <Chip
        label={isHeld ? "Yes" : "No"}
        color={isHeld ? "error" : "success"}
        size="small"
        icon={isHeld ? <CancelIcon /> : <CheckCircleIcon />}
        variant="outlined"
      />
    );
  };

  const getOverallStatusChip = (student) => {
    const overallStatus = getOverallStatus(student);
    return (
      <Chip
        label={overallStatus}
        color={overallStatus === "Clear" ? "success" : "error"}
        size="medium"
        icon={overallStatus === "Clear" ? <CheckCircleIcon /> : <CancelIcon />}
      />
    );
  };

  const getStatusChipForApproval = (status) => {
    const statusValue = status || "Pending"; // Default to "Pending" if undefined/null
    const isApproved = statusValue.toLowerCase() === "approved";
    return (
      <Chip
        label={statusValue}
        color={isApproved ? "success" : "error"}
        size="small"
        icon={isApproved ? <CheckCircleIcon /> : <CancelIcon />}
        variant="outlined"
      />
    );
  };

  const getFormTypeChip = (formType) => {
    const isRegular = formType.toLowerCase() === "regular";
    return (
      <Chip
        label={formType}
        color={isRegular ? "primary" : "warning"}
        size="small"
        variant="outlined"
      />
    );
  };

  const clearCount = students.filter(
    (student) => student.ndc_status.toLowerCase() === "clear",
  ).length;
  const dueCount = students.length - clearCount;
  const activeCount = students.filter((student) => getStudentStatus(student) === "active").length;
  const holdCount = students.filter((student) => getStudentStatus(student) === "hold").length;
  const inactiveCount = students.filter((student) => getStudentStatus(student) === "inactive").length;

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 16,
        }}
      >
        <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
          <Typography
            variant="h5"
            style={{ color: "#CC7A00" }}
            gutterBottom
            fontWeight="bold"
          >
            NDC Dues List
          </Typography>
          <Box sx={{ display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
            <Chip
              label={`Total: ${students.length}`}
              size="small"
              variant="outlined"
            />
            <Chip
              label={`Active: ${activeCount}`}
              color="success"
              size="small"
              variant="outlined"
            />
            <Chip
              label={`Hold: ${holdCount}`}
              color="warning"
              size="small"
              variant="outlined"
            />
            <Chip
              label={`Inactive: ${inactiveCount}`}
              color="error"
              size="small"
              variant="outlined"
            />
            <Chip
              label={`Clear: ${clearCount}`}
              color="success"
              size="small"
            />
            <Chip
              label={`Due: ${dueCount}`}
              color="error"
              size="small"
            />
          </Box>
        </Box>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Button
            variant="contained"
            color="primary"
            onClick={fetchNDCDues}
            disabled={loading}
            sx={{ minWidth: 120 }}
          >
            {loading ? "Refreshing..." : "Refresh Data"}
          </Button>

          <Tooltip title="Export to Excel">
            <IconButton
              onClick={exportToExcel}
              disabled={isExporting || filteredStudents.length === 0}
              color="primary"
            >
              <FileDownloadIcon />
            </IconButton>
          </Tooltip>

          <Tooltip title={showFilters ? "Hide Filters" : "Show Filters"}>
            <IconButton
              onClick={() => setShowFilters(!showFilters)}
              color={hasActiveFilters() ? "primary" : "default"}
              sx={{
                border: hasActiveFilters() ? "2px solid #1976d2" : "none",
                borderRadius: 1,
              }}
            >
              <FilterListIcon />
              {hasActiveFilters() && (
                <Chip
                  label={getActiveFilterCount()}
                  size="small"
                  sx={{
                    position: "absolute",
                    top: -8,
                    right: -8,
                    height: 20,
                    minWidth: 20,
                    fontSize: "0.75rem",
                  }}
                />
              )}
            </IconButton>
          </Tooltip>

          <TextField
            label="Search by Student ID or Name"
            variant="outlined"
            size="small"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            sx={{ width: 300 }}
          />
        </div>
      </div>

      {/* Filter Section */}
      {showFilters && (
        <Paper sx={{ p: 2, mb: 2, backgroundColor: "#f5f5f5" }}>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mb: 2,
            }}
          >
            <Typography variant="h6" style={{ margin: 0 }}>
              Filters
            </Typography>
            <Button
              startIcon={<ClearIcon />}
              onClick={handleClearFilters}
              size="small"
              disabled={!hasActiveFilters()}
            >
              Clear All
            </Button>
          </Box>

          <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
            <TextField
              select
              size="small"
              label=""
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              sx={{ minWidth: 150 }}
              SelectProps={{
                native: true,
              }}
            >
              <option value="">All Courses</option>
              {uniqueCourses.map((course) => (
                <option key={course} value={course}>
                  {course}
                </option>
              ))}
            </TextField>

            <TextField
              select
              size="small"
              label=""
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              sx={{ minWidth: 150 }}
              SelectProps={{
                native: true,
              }}
            >
              <option value="">All Batches</option>
              {uniqueBatches.map((batch) => (
                <option key={batch} value={batch}>
                  {batch}
                </option>
              ))}
            </TextField>

            <TextField
              select
              size="small"
              label=""
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
              sx={{ minWidth: 150 }}
              SelectProps={{
                native: true,
              }}
            >
              <option value="">All Semesters</option>
              {uniqueSemesters.map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </TextField>

            <TextField
              select
              size="small"
              label="NDC Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              sx={{ minWidth: 150 }}
              SelectProps={{
                native: true,
              }}
            >
              <option value="all">All NDC Status</option>
              <option value="clear">Clear Only</option>
              <option value="due">Due Only</option>
            </TextField>

            <TextField
              select
              size="small"
              label="Student Status"
              value={isActiveFilter}
              onChange={(e) => setIsActiveFilter(e.target.value)}
              sx={{ minWidth: 150 }}
              SelectProps={{
                native: true,
              }}
            >
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="hold">Hold</option>
              <option value="inactive">Inactive</option>
            </TextField>
          </Stack>

          {/* Active Filters Display */}
          {hasActiveFilters() && (
            <Box sx={{ mt: 2 }}>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {searchQuery && (
                  <Chip
                    label={`Search: "${searchQuery}"`}
                    onDelete={() => setSearchQuery("")}
                    size="small"
                  />
                )}
                {courseFilter && (
                  <Chip
                    label={`Course: ${courseFilter}`}
                    onDelete={() => setCourseFilter("")}
                    size="small"
                  />
                )}
                {batchFilter && (
                  <Chip
                    label={`Batch: ${batchFilter}`}
                    onDelete={() => setBatchFilter("")}
                    size="small"
                  />
                )}
                {semesterFilter && (
                  <Chip
                    label={`Semester: ${semesterFilter}`}
                    onDelete={() => setSemesterFilter("")}
                    size="small"
                  />
                )}
                {statusFilter !== "all" && (
                  <Chip
                    label={`NDC: ${
                      statusFilter === "clear" ? "Clear" : "Due"
                    }`}
                    onDelete={() => setStatusFilter("all")}
                    size="small"
                  />
                )}
                {isActiveFilter !== "all" && (
                  <Chip
                    label={`Status: ${STATUS_META[isActiveFilter]?.label || isActiveFilter}`}
                    onDelete={() => setIsActiveFilter("all")}
                    size="small"
                    color={STATUS_META[isActiveFilter]?.color || "default"}
                    variant="outlined"
                  />
                )}
              </Stack>
            </Box>
          )}
        </Paper>
      )}

      <TableContainer component={Paper}>
        <Table>
          <TableHead style={{ backgroundColor: "#CC7A00" }}>
            <TableRow>
              <TableCell style={{ color: "white", fontWeight: "bold" }}>
                Student ID
              </TableCell>
              <TableCell style={{ color: "white", fontWeight: "bold" }}>
                Student Name
              </TableCell>
              <TableCell style={{ color: "white", fontWeight: "bold" }}>
                Status
              </TableCell>
              <TableCell style={{ color: "white", fontWeight: "bold" }}>
                Course
              </TableCell>
              <TableCell style={{ color: "white", fontWeight: "bold" }}>
                Batch
              </TableCell>
              <TableCell style={{ color: "white", fontWeight: "bold" }}>
                Semester
              </TableCell>
              <TableCell style={{ color: "white", fontWeight: "bold" }}>
                Library Due
              </TableCell>
              <TableCell style={{ color: "white", fontWeight: "bold" }}>
                Variable Fee Due
              </TableCell>
              <TableCell style={{ color: "white", fontWeight: "bold" }}>
                Academic Fee Due
              </TableCell>
              <TableCell style={{ color: "white", fontWeight: "bold" }}>
                Mid Term Exam Due
              </TableCell>
              <TableCell style={{ color: "white", fontWeight: "bold" }}>
                Att Hold
              </TableCell>
              <TableCell style={{ color: "white", fontWeight: "bold" }}>
                Overall Status
              </TableCell>
              <TableCell style={{ color: "white", fontWeight: "bold" }}>
                View
              </TableCell>
              <TableCell style={{ color: "white", fontWeight: "bold" }}>
                Action
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={14} align="center" sx={{ py: 3 }}>
                  <Typography>Loading NDC dues data...</Typography>
                </TableCell>
              </TableRow>
            ) : filteredStudents.length > 0 ? (
              filteredStudents
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                .map((student) => {
                  const studentStatus = getStudentStatus(student);
                  const isActive = studentStatus === "active";
                  const statusMeta = STATUS_META[studentStatus];
                  return (
                    <TableRow
                      key={student.StudentID}
                      sx={{
                        backgroundColor: !isActive ? "#fafafa" : "inherit",
                        opacity: !isActive ? 0.75 : 1,
                      }}
                    >
                      <TableCell>{student.StudentID}</TableCell>
                      <TableCell>{student.CandidateName}</TableCell>
                      <TableCell>
                        <Chip
                          label={statusMeta.label}
                          color={statusMeta.color}
                          size="small"
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>{student.Course}</TableCell>
                    <TableCell>{student.Session}</TableCell>
                    <TableCell>{student.Sem}</TableCell>
                    <TableCell>
                      {getStatusChip(student.library_status)}
                    </TableCell>
                    <TableCell>
                      {getStatusChip(student.variable_fee_status)}
                    </TableCell>
                    <TableCell>
                      {getStatusChip(student.academic_fee_status)}
                    </TableCell>
                    <TableCell>
                      {getStatusChip(student.mid_term_exam)}
                    </TableCell>
                    <TableCell>
                      {getAttHoldChip(student.att_hold)}
                    </TableCell>
                    <TableCell>{getOverallStatusChip(student)}</TableCell>
                    <TableCell>
                      <Tooltip title="View Student Details">
                        <IconButton
                          color="primary"
                          onClick={() => handleViewClick(student.StudentID)}
                          size="small"
                        >
                          <VisibilityIcon />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                    <TableCell>
                      <IconButton
                        onClick={(e) => handleOpenMenu(e, student)}
                        size="small"
                      >
                        <MoreVertIcon />
                      </IconButton>
                      <Menu
                        anchorEl={anchorEl}
                        open={
                          Boolean(anchorEl) &&
                          selectedStudentForMenu?.StudentID ===
                            student.StudentID
                        }
                        onClose={handleCloseMenu}
                      >
                        {/* Show Admin Approval only for specific users */}
                        {user &&
                          (user.emp_id === "NI003" ||
                            user.emp_id === "LIT0001") && (
                            <MenuItem
                              onClick={() =>
                                handleOpenAdminApproval(selectedStudentForMenu)
                              }
                            >
                              Admin Approval
                            </MenuItem>
                          )}
                        <MenuItem
                          onClick={() =>
                            handleOpenAdminApprovalList(selectedStudentForMenu)
                          }
                        >
                          Admin Approval List
                        </MenuItem>
                        {user.role == "Examination" && (
                          <MenuItem
                            onClick={() =>
                              handleOpenIssueForm(selectedStudentForMenu)
                            }
                          >
                            Issue Exam Form
                          </MenuItem>
                        )}
                      </Menu>
                    </TableCell>
                    </TableRow>
                  );
                })
            ) : (
              <TableRow>
                <TableCell colSpan={14} align="center" sx={{ py: 3 }}>
                  <Typography>No NDC dues data found</Typography>
                  {hasActiveFilters() && (
                    <Button
                      onClick={handleClearFilters}
                      startIcon={<ClearIcon />}
                      sx={{ mt: 1 }}
                    >
                      Clear filters to see all students
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TablePagination
                rowsPerPageOptions={[5, 10, 25, 50]}
                count={filteredStudents.length}
                rowsPerPage={rowsPerPage}
                page={page}
                onPageChange={handleChangePage}
                onRowsPerPageChange={handleChangeRowsPerPage}
                labelRowsPerPage="Rows per page:"
                SelectProps={{
                  native: true,
                }}
              />
            </TableRow>
          </TableFooter>
        </Table>
      </TableContainer>

      {/* Admin Approval Dialog */}
      <Dialog
        open={openAdminApprovalDialog}
        onClose={() => setOpenAdminApprovalDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ backgroundColor: "#CC7A00", color: "white" }}>
          Admin Approval
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          {selectedStudent && (
            <Box sx={{ pt: 2, space: 2 }}>
              <Paper sx={{ p: 2, mb: 3, backgroundColor: "#fff3e0" }}>
                <Typography variant="body2">
                  <strong>{selectedStudent.CandidateName}</strong> (
                  {selectedStudent.StudentID})
                </Typography>
              </Paper>

              <Typography
                variant="subtitle2"
                sx={{ mb: 2, fontWeight: "bold", color: "#CC7A00" }}
              >
                Select Due Types to Approve:
              </Typography>

              {Object.keys(approvalChecks).map((type) => (
                <Box
                  key={type}
                  sx={{
                    mb: 2,
                    p: 1.5,
                    border: "1px solid #e0e0e0",
                    borderRadius: 1,
                    backgroundColor: "#f9f9f9",
                  }}
                >
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={approvalChecks[type]}
                        onChange={(e) =>
                          setApprovalChecks({
                            ...approvalChecks,
                            [type]: e.target.checked,
                          })
                        }
                        sx={{ color: "#CC7A00" }}
                      />
                    }
                    label={<Typography variant="subtitle2">{type}</Typography>}
                  />
                  {approvalChecks[type] && (
                    <TextField
                      fullWidth
                      multiline
                      rows={2}
                      size="small"
                      placeholder={`Remarks for ${type}`}
                      value={approvalRemarks[type]}
                      onChange={(e) =>
                        setApprovalRemarks({
                          ...approvalRemarks,
                          [type]: e.target.value,
                        })
                      }
                      sx={{ mt: 1 }}
                    />
                  )}
                </Box>
              ))}
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, backgroundColor: "#f5f5f5" }}>
          <Button onClick={() => setOpenAdminApprovalDialog(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmitAdminApproval}
            variant="contained"
            sx={{
              backgroundColor: "#CC7A00",
              "&:hover": { backgroundColor: "#b36b00" },
            }}
            disabled={approvalLoading}
          >
            {approvalLoading ? "Submitting..." : "Submit"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Admin Approval List Dialog */}
      <Dialog
        open={openAdminApprovalListDialog}
        onClose={() => setOpenAdminApprovalListDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ backgroundColor: "#CC7A00", color: "white" }}>
          Admin Approval History
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          {selectedStudent && (
            <Paper sx={{ p: 2, mb: 2, backgroundColor: "#fff3e0" }}>
              <Typography variant="body2">
                <strong>{selectedStudent.CandidateName}</strong> (
                {selectedStudent.StudentID}) - {selectedStudent.Course}
              </Typography>
            </Paper>
          )}

          {adminApprovalLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
              <CircularProgress sx={{ color: "#CC7A00" }} />
            </Box>
          ) : adminApprovalList.length > 0 ? (
            <TableContainer component={Paper}>
              <Table size="small">
                <TableHead style={{ backgroundColor: "#CC7A00" }}>
                  <TableRow>
                    <TableCell style={{ color: "white", fontWeight: "bold" }}>
                      Due Type
                    </TableCell>
                    <TableCell style={{ color: "white", fontWeight: "bold" }}>
                      Semester
                    </TableCell>
                    <TableCell style={{ color: "white", fontWeight: "bold" }}>
                      Remarks
                    </TableCell>

                    <TableCell style={{ color: "white", fontWeight: "bold" }}>
                      Date
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {adminApprovalList
                    .slice(
                      adminApprovalPage * adminApprovalRowsPerPage,
                      adminApprovalPage * adminApprovalRowsPerPage +
                        adminApprovalRowsPerPage,
                    )
                    .map((approval, index) => (
                      <TableRow key={index}>
                        <TableCell>{approval.due_type}</TableCell>
                        <TableCell>Semester {approval.sem}</TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {approval.remark}
                          </Typography>
                        </TableCell>

                        <TableCell>{approval.action_datetime}</TableCell>
                      </TableRow>
                    ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TablePagination
                      rowsPerPageOptions={[5, 10, 25]}
                      count={adminApprovalList.length}
                      rowsPerPage={adminApprovalRowsPerPage}
                      page={adminApprovalPage}
                      onPageChange={handleAdminApprovalPageChange}
                      onRowsPerPageChange={handleAdminApprovalRowsPerPageChange}
                      labelRowsPerPage="Rows per page:"
                      SelectProps={{
                        native: true,
                      }}
                    />
                  </TableRow>
                </TableFooter>
              </Table>
            </TableContainer>
          ) : (
            <Paper sx={{ p: 3, textAlign: "center" }}>
              <Typography variant="body1" sx={{ color: "#666" }}>
                No approvals found for this student
              </Typography>
            </Paper>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, backgroundColor: "#f5f5f5" }}>
          <Button onClick={() => setOpenAdminApprovalListDialog(false)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Issue Exam Form Dialog */}
      <Dialog
        open={openIssueFormDialog}
        onClose={() => setOpenIssueFormDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ backgroundColor: "#CC7A00", color: "white" }}>
          Issue Exam Form
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          {selectedStudent && (
            <Box sx={{ pt: 2, space: 2 }}>
              <Paper sx={{ p: 2, mb: 2, backgroundColor: "#fff3e0" }}>
                <Typography variant="body2">
                  <strong>{selectedStudent.CandidateName}</strong> (
                  {selectedStudent.StudentID}) - {selectedStudent.Course}
                </Typography>
              </Paper>

              <Typography
                variant="subtitle2"
                sx={{ mb: 2, fontWeight: "bold", color: "#CC7A00" }}
              >
                Existing Exam Forms:
              </Typography>

              {issueFormLoading ? (
                <Box sx={{ display: "flex", justifyContent: "center", py: 2 }}>
                  <CircularProgress sx={{ color: "#CC7A00" }} size={32} />
                </Box>
              ) : existingExamForms.length > 0 ? (
                <TableContainer component={Paper}>
                  <Table size="small">
                    <TableHead style={{ backgroundColor: "#CC7A00" }}>
                      <TableRow>
                        <TableCell
                          style={{ color: "white", fontWeight: "bold" }}
                        >
                          Form Type
                        </TableCell>

                        <TableCell
                          style={{ color: "white", fontWeight: "bold" }}
                        >
                          Semester
                        </TableCell>

                        <TableCell
                          style={{ color: "white", fontWeight: "bold" }}
                        >
                          Issue Date
                        </TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {existingExamForms
                        .slice(
                          examFormsPage * examFormsRowsPerPage,
                          examFormsPage * examFormsRowsPerPage +
                            examFormsRowsPerPage,
                        )
                        .map((form, index) => (
                          <TableRow key={index}>
                            <TableCell>
                              {getFormTypeChip(form.form_type)}
                            </TableCell>

                            <TableCell>Semester {form.sem}</TableCell>

                            <TableCell>{form.issue_datetime}</TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                    <TableFooter>
                      <TableRow>
                        <TablePagination
                          rowsPerPageOptions={[5, 10, 25]}
                          count={existingExamForms.length}
                          rowsPerPage={examFormsRowsPerPage}
                          page={examFormsPage}
                          onPageChange={handleExamFormsPageChange}
                          onRowsPerPageChange={handleExamFormsRowsPerPageChange}
                          labelRowsPerPage="Rows per page:"
                          SelectProps={{
                            native: true,
                          }}
                        />
                      </TableRow>
                    </TableFooter>
                  </Table>
                </TableContainer>
              ) : (
                <Paper sx={{ p: 3, textAlign: "center" }}>
                  <Typography variant="body1" sx={{ color: "#666" }}>
                    No exam forms issued yet
                  </Typography>
                </Paper>
              )}

              <Paper
                sx={{
                  p: 2,
                  mt: 3,
                  backgroundColor: "#fff3cd",
                  borderLeft: "4px solid #CC7A00",
                }}
              >
                <Typography variant="body2" sx={{ fontWeight: "bold" }}>
                  New Exam Form Details:
                </Typography>
                <Box sx={{ mt: 1 }}>
                  <Typography variant="body2">
                    <strong>Form Type:</strong> Regular
                  </Typography>
                  <Typography variant="body2">
                    <strong>Semester:</strong> {selectedStudent.Sem}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Session:</strong>{" "}
                    {new Date().getMonth() + 1 >= 8
                      ? `${new Date().getFullYear()}-${
                          new Date().getFullYear() + 1
                        }`
                      : `${
                          new Date().getFullYear() - 1
                        }-${new Date().getFullYear()}`}
                  </Typography>
                </Box>
              </Paper>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, backgroundColor: "#f5f5f5" }}>
          <Button onClick={() => setOpenIssueFormDialog(false)}>Cancel</Button>
          <Button
            onClick={handleSubmitIssueForm}
            variant="contained"
            sx={{
              backgroundColor: "#CC7A00",
              "&:hover": { backgroundColor: "#b36b00" },
            }}
            disabled={issueFormSubmitting}
          >
            {issueFormSubmitting ? "Issuing..." : "Issue Form"}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={openSnackbar}
        autoHideDuration={6000}
        onClose={() => setOpenSnackbar(false)}
        message={snackbarMessage}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      />
    </div>
  );
};

export default NDCList;
