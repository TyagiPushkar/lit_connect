import React, { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Snackbar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Paper,
  Autocomplete,
  Box,
  Tooltip,
  IconButton,
  CircularProgress,
  FormControlLabel,
  Checkbox,
  Typography,
  Divider,
  MenuItem,
} from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import ClearIcon from "@mui/icons-material/Clear";
import AddIcon from "@mui/icons-material/Add";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import * as XLSX from "xlsx";
import axios from "axios";
import Swal from "sweetalert2";
import { STUDENTS_ROUTES } from "../../routes";

const isHoldActive = (holdVal) => {
  const normalized = String(holdVal ?? "").trim().toLowerCase();
  return normalized === "yes" || normalized === "1" || normalized === "true" || normalized === "hold";
};

const AttendanceHoldManager = () => {
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [holdStatus, setHoldStatus] = useState("Yes");
  const [particular, setParticular] = useState("");
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [openSnackbar, setOpenSnackbar] = useState(false);
  const [attendanceHolds, setAttendanceHolds] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const fileInputRef = useRef(null);

  // Export & Filter states
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  const [exportOnlySelected, setExportOnlySelected] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  useEffect(() => {
    fetchStudents();
    fetchAttendanceHolds();
  }, []);

  const fetchStudents = async () => {
    try {
      const response = await axios.get(STUDENTS_ROUTES.GET_STUDENT);
      if (response.data.success) {
        setStudents(response.data.data);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const fetchAttendanceHolds = async (studentId = "") => {
    try {
      const url = studentId
        ? `${STUDENTS_ROUTES.ATTENDANCE_HOLD}?student_id=${encodeURIComponent(studentId)}`
        : STUDENTS_ROUTES.ATTENDANCE_HOLD;
      const res = await axios.get(url);
      if (res.data.success && Array.isArray(res.data.data)) {
        setAttendanceHolds(res.data.data);
      } else {
        setAttendanceHolds([]);
      }
    } catch (err) {
      console.error(err);
      setAttendanceHolds([]);
    }
  };

  const handleAddHold = async () => {
    if (!selectedStudent || !holdStatus || !particular.trim()) {
      setSnackbarMessage("All fields are required.");
      setOpenSnackbar(true);
      return;
    }

    try {
      const res = await axios.post(STUDENTS_ROUTES.ATTENDANCE_HOLD, {
        student_id: selectedStudent.StudentID,
        particular: particular.trim(),
        hold: holdStatus,
      });

      if (res.data.success) {
        Swal.fire("Success", "Attendance hold record added successfully.", "success");
        fetchAttendanceHolds(selectedStudent.StudentID);
        setHoldStatus("Yes");
        setParticular("");
        setOpenDialog(false);
      } else {
        Swal.fire("Error", res.data.message || "Failed to add record.", "error");
      }
    } catch (error) {
      Swal.fire("Error", "API error: " + error.message, "error");
    }
  };

  const handleSampleDownload = () => {
    const header = ["student_id", "particular", "hold"];
    const sample = [
      ["STU001", '"Low attendance in Semester 3"', "Yes"],
      ["STU002", '"Medical leave approved"', "No"],
    ];

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [header, ...sample].map((e) => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "attendance_hold_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileUpload = async () => {
    if (!uploadFile) {
      Swal.fire("Error", "Please select a file to upload.", "error");
      return;
    }

    const formData = new FormData();
    formData.append("file", uploadFile);

    try {
      const res = await axios.post(STUDENTS_ROUTES.ATTENDANCE_HOLD, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (res.data.success) {
        Swal.fire("Success", res.data.message, "success");
        setUploadFile(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
        fetchAttendanceHolds(selectedStudent ? selectedStudent.StudentID : "");
      } else {
        Swal.fire("Error", res.data.message || "Upload failed.", "error");
      }
    } catch (error) {
      Swal.fire("Error", error.message, "error");
    }
  };

  const getRecordTimestamp = (item) => {
    const d = item.DateTime || item.date || item.created_at;
    if (d) {
      const t = new Date(d).getTime();
      if (!isNaN(t)) return t;
    }
    return 0;
  };

  const formatDateTimeStr = (datetime) => {
    if (!datetime) return "-";
    const dateObj = new Date(datetime);
    return isNaN(dateObj.getTime())
      ? datetime
      : dateObj.toLocaleString("en-IN", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        });
  };

  const handleExportToExcel = async () => {
    try {
      setIsExporting(true);

      let allRecords = [];

      if (exportOnlySelected && selectedStudent?.StudentID) {
        if (attendanceHolds && attendanceHolds.length > 0) {
          allRecords = attendanceHolds;
        } else {
          const res = await axios.get(
            `${STUDENTS_ROUTES.ATTENDANCE_HOLD}?student_id=${selectedStudent.StudentID}`,
          );
          if (res.data.success && Array.isArray(res.data.data)) {
            allRecords = res.data.data;
          }
        }
      } else {
        const res = await axios.get(STUDENTS_ROUTES.ATTENDANCE_HOLD);
        if (res.data.success && Array.isArray(res.data.data)) {
          allRecords = res.data.data;
        }
      }

      if (!allRecords || allRecords.length === 0) {
        Swal.fire("Info", "Export karne ke liye koi data nahi mila.", "info");
        setIsExporting(false);
        return;
      }

      let filteredRecords = [...allRecords];

      if (fromDate) {
        const fromTime = new Date(`${fromDate}T00:00:00`).getTime();
        filteredRecords = filteredRecords.filter((item) => {
          const t = getRecordTimestamp(item);
          return t >= fromTime;
        });
      }

      if (toDate) {
        const toTime = new Date(`${toDate}T23:59:59.999`).getTime();
        filteredRecords = filteredRecords.filter((item) => {
          const t = getRecordTimestamp(item);
          return t > 0 && t <= toTime;
        });
      }

      if (filteredRecords.length === 0) {
        Swal.fire(
          "Info",
          "Chuni gayi date range me koi record nahi mila.",
          "info",
        );
        setIsExporting(false);
        return;
      }

      filteredRecords.sort((a, b) => {
        const timeDiff = getRecordTimestamp(b) - getRecordTimestamp(a);
        if (timeDiff !== 0) return timeDiff;
        return (Number(b.id) || 0) - (Number(a.id) || 0);
      });

      const studentMap = {};
      students.forEach((s) => {
        if (s.StudentID) {
          studentMap[String(s.StudentID).trim()] = s.CandidateName;
        }
      });

      const dataForExport = filteredRecords.map((item, index) => {
        const sid = String(
          item.student_id ||
            item.StudentID ||
            (selectedStudent ? selectedStudent.StudentID : ""),
        ).trim();

        const sname =
          studentMap[sid] ||
          (selectedStudent && sid === String(selectedStudent.StudentID).trim()
            ? selectedStudent.CandidateName
            : "") ||
          item.CandidateName ||
          item.student_name ||
          "-";

        return {
          "S.No.": index + 1,
          ID: item.id || "-",
          "Student ID": sid || "-",
          "Student Name": sname,
          Particular: item.particular || "-",
          Hold: item.hold || "-",
          "Date / Time": formatDateTimeStr(
            item.DateTime || item.date || item.created_at,
          ),
        };
      });

      const ws = XLSX.utils.json_to_sheet(dataForExport);
      const colWidths = Object.keys(dataForExport[0] || {}).map((key) => ({
        wch: key === "Particular" ? 40 : Math.max(key.length + 4, 15),
      }));
      ws["!cols"] = colWidths;

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Attendance Hold");

      const dateSuffix =
        fromDate || toDate
          ? `${fromDate || "start"}_to_${toDate || "latest"}`
          : new Date().toISOString().slice(0, 10);
      const fileName = `Attendance_Hold_Report_${dateSuffix}.xlsx`;

      XLSX.writeFile(wb, fileName);

      setSnackbarMessage("Excel file successfully download ho gayi hai!");
      setOpenSnackbar(true);
    } catch (error) {
      console.error("Export error:", error);
      Swal.fire("Error", "Excel export me samasya aayi: " + error.message, "error");
    } finally {
      setIsExporting(false);
    }
  };

  const studentNameMap = React.useMemo(() => {
    const map = {};
    students.forEach((s) => {
      if (s.StudentID) {
        map[String(s.StudentID).trim()] = s.CandidateName;
      }
    });
    return map;
  }, [students]);

  const filteredTableRecords = React.useMemo(() => {
    let list = [...attendanceHolds];

    if (fromDate) {
      const fromTime = new Date(`${fromDate}T00:00:00`).getTime();
      list = list.filter((item) => getRecordTimestamp(item) >= fromTime);
    }

    if (toDate) {
      const toTime = new Date(`${toDate}T23:59:59.999`).getTime();
      list = list.filter((item) => {
        const t = getRecordTimestamp(item);
        return t > 0 && t <= toTime;
      });
    }

    list.sort((a, b) => {
      const timeDiff = getRecordTimestamp(b) - getRecordTimestamp(a);
      if (timeDiff !== 0) return timeDiff;
      return (Number(b.id) || 0) - (Number(a.id) || 0);
    });

    return list;
  }, [attendanceHolds, fromDate, toDate]);

  const hasTableFilter = Boolean(selectedStudent || fromDate || toDate);

  return (
    <Box sx={{ width: "100%", p: 0 }}>
      {/* Top Header Bar */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 2,
          mb: 1.5,
        }}
      >
        <Typography variant="h5" sx={{ fontWeight: 700, color: "#CC7A00" }}>
          Attendance Hold
        </Typography>

        {/* Template & Upload Controls */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            flexWrap: "wrap",
          }}
        >
          <Button
            variant="outlined"
            size="small"
            sx={{
              color: "#CC7A00",
              borderColor: "#CC7A00",
              textTransform: "none",
              fontWeight: 600,
              height: 38,
              "&:hover": {
                borderColor: "#b56700",
                color: "#b56700",
                backgroundColor: "#fff8f0",
              },
            }}
            onClick={handleSampleDownload}
          >
            Download Template
          </Button>

          {/* Styled Custom File Upload Button */}
          <Button
            component="label"
            variant="outlined"
            size="small"
            startIcon={<UploadFileIcon sx={{ color: "#CC7A00" }} />}
            sx={{
              color: "#444",
              borderColor: "#ccc",
              textTransform: "none",
              fontWeight: 500,
              height: 38,
              maxWidth: 200,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              backgroundColor: "#fff",
              "&:hover": { borderColor: "#CC7A00", backgroundColor: "#fafafa" },
            }}
          >
            {uploadFile ? uploadFile.name : "Choose File"}
            <input
              ref={fileInputRef}
              type="file"
              hidden
              accept=".xls,.xlsx,.csv"
              onChange={(e) => setUploadFile(e.target.files[0] || null)}
            />
          </Button>

          <Button
            variant="contained"
            size="small"
            startIcon={<CloudUploadIcon />}
            disabled={!uploadFile}
            sx={{
              backgroundColor: "#CC7A00",
              textTransform: "none",
              fontWeight: 600,
              height: 38,
              "&:hover": { backgroundColor: "#b56700" },
              "&.Mui-disabled": { backgroundColor: "#e0e0e0" },
            }}
            onClick={handleFileUpload}
          >
            Upload
          </Button>
        </Box>
      </Box>

      {/* Unified Filter & Export Toolbar */}
      <Paper
        elevation={0}
        sx={{
          mb: 2.5,
          p: 1.5,
          borderRadius: 2,
          backgroundColor: "#ffffff",
          border: "1px solid #e2e8f0",
          boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1.5,
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            flexWrap: "wrap",
            flex: 1,
          }}
        >
          {/* Student Selector */}
          <Autocomplete
            options={students}
            size="small"
            value={selectedStudent}
            getOptionLabel={(option) =>
              `${option.StudentID} - ${option.CandidateName}`
            }
            onChange={(event, value) => {
              setSelectedStudent(value);
              setPage(0);
              fetchAttendanceHolds(value ? value.StudentID : "");
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && students.length === 1) {
                setSelectedStudent(students[0]);
                setPage(0);
                fetchAttendanceHolds(students[0].StudentID);
                event.defaultMuiPrevented = true;
              }
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Select Student"
                placeholder="Search Student..."
                sx={{ width: { xs: "100%", sm: 280, md: 320 } }}
              />
            )}
            isOptionEqualToValue={(option, value) =>
              option.StudentID === value.StudentID
            }
          />

          <Divider
            orientation="vertical"
            flexItem
            sx={{ display: { xs: "none", md: "block" }, my: 0.5 }}
          />

          {/* From Date */}
          <TextField
            label="From Date"
            type="date"
            size="small"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(0);
            }}
            InputLabelProps={{ shrink: true }}
            sx={{ width: { xs: "100%", sm: 155 } }}
          />

          {/* To Date */}
          <TextField
            label="To Date"
            type="date"
            size="small"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(0);
            }}
            InputLabelProps={{ shrink: true }}
            sx={{ width: { xs: "100%", sm: 155 } }}
          />

          {(fromDate || toDate) && (
            <Tooltip title="Reset Dates">
              <IconButton
                size="small"
                onClick={() => {
                  setFromDate("");
                  setToDate("");
                  setPage(0);
                }}
                sx={{ color: "error.main" }}
              >
                <ClearIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}

          {selectedStudent && (
            <FormControlLabel
              control={
                <Checkbox
                  size="small"
                  checked={exportOnlySelected}
                  onChange={(e) => setExportOnlySelected(e.target.checked)}
                  sx={{
                    color: "#CC7A00",
                    "&.Mui-checked": { color: "#CC7A00" },
                  }}
                />
              }
              label={
                <Typography
                  variant="body2"
                  sx={{ fontSize: "0.82rem", color: "#555" }}
                >
                  Only for{" "}
                  {selectedStudent.CandidateName || selectedStudent.StudentID}
                </Typography>
              }
              sx={{ ml: 0.5 }}
            />
          )}
        </Box>

        {/* Export Button */}
        <Box sx={{ display: "flex", alignItems: "center" }}>
          <Tooltip title="Export to Excel (Default: All data, latest on top)">
            <span>
              <Button
                variant="contained"
                startIcon={
                  isExporting ? (
                    <CircularProgress size={18} color="inherit" />
                  ) : (
                    <DownloadIcon />
                  )
                }
                disabled={isExporting}
                onClick={handleExportToExcel}
                sx={{
                  backgroundColor: "#2e7d32",
                  "&:hover": { backgroundColor: "#1b5e20" },
                  color: "#fff",
                  textTransform: "none",
                  fontWeight: 600,
                  px: 2.2,
                  height: 38,
                  boxShadow: "0 2px 4px rgba(46, 125, 50, 0.2)",
                  whiteSpace: "nowrap",
                }}
              >
                {isExporting ? "Exporting..." : "Export to Excel"}
              </Button>
            </span>
          </Tooltip>
        </Box>
      </Paper>

      {/* Attendance Hold Table (shown only when Student or Date filter is selected) */}
      {hasTableFilter && (
        <>
          <Box
            sx={{
              mt: 2,
              mb: 1.5,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Typography variant="h6" sx={{ fontWeight: 600, color: "#333" }}>
              {selectedStudent ? (
                <>
                  Attendance Hold List -{" "}
                  <span style={{ color: "#CC7A00" }}>
                    {selectedStudent.CandidateName} ({selectedStudent.StudentID})
                  </span>
                </>
              ) : (
                `Attendance Hold List (${filteredTableRecords.length})`
              )}
            </Typography>
            {selectedStudent && (
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                sx={{
                  backgroundColor: "#CC7A00",
                  "&:hover": { backgroundColor: "#b56700" },
                  textTransform: "none",
                  fontWeight: 600,
                  height: 36,
                }}
                onClick={() => setOpenDialog(true)}
              >
                Add Hold
              </Button>
            )}
          </Box>

          <TableContainer
            component={Paper}
            sx={{
              borderRadius: 2,
              border: "1px solid #e2e8f0",
              boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
            }}
          >
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell
                    sx={{
                      backgroundColor: "#CC7A00",
                      color: "white",
                      fontWeight: 600,
                    }}
                  >
                    Student ID
                  </TableCell>
                  <TableCell
                    sx={{
                      backgroundColor: "#CC7A00",
                      color: "white",
                      fontWeight: 600,
                    }}
                  >
                    Student Name
                  </TableCell>
                  <TableCell
                    sx={{
                      backgroundColor: "#CC7A00",
                      color: "white",
                      fontWeight: 600,
                    }}
                  >
                    Particular
                  </TableCell>
                  <TableCell
                    sx={{
                      backgroundColor: "#CC7A00",
                      color: "white",
                      fontWeight: 600,
                    }}
                  >
                    Hold
                  </TableCell>
                  <TableCell
                    sx={{
                      backgroundColor: "#CC7A00",
                      color: "white",
                      fontWeight: 600,
                    }}
                  >
                    Date / Time
                  </TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {filteredTableRecords.length > 0 ? (
                  filteredTableRecords
                    .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                    .map((item, index) => {
                      const held = isHoldActive(item.hold);
                      const sid = String(item.student_id || "").trim();
                      const sname =
                        studentNameMap[sid] ||
                        (selectedStudent &&
                        sid === String(selectedStudent.StudentID).trim()
                          ? selectedStudent.CandidateName
                          : "") ||
                        item.student_name ||
                        "-";
                      return (
                        <TableRow key={item.id || index} hover>
                          <TableCell sx={{ fontWeight: 500 }}>{sid || "-"}</TableCell>
                          <TableCell>{sname}</TableCell>
                          <TableCell
                            sx={{
                              maxWidth: 320,
                              whiteSpace: "pre-wrap",
                              wordBreak: "break-word",
                            }}
                          >
                            {item.particular || "-"}
                          </TableCell>
                          <TableCell>
                            <Box
                              component="span"
                              sx={{
                                display: "inline-block",
                                px: 1.5,
                                py: 0.3,
                                borderRadius: 1,
                                fontSize: "0.82rem",
                                fontWeight: 600,
                                backgroundColor: held ? "#ffebee" : "#e8f5e9",
                                color: held ? "#d32f2f" : "#2e7d32",
                              }}
                            >
                              {item.hold}
                            </Box>
                          </TableCell>
                          <TableCell>
                            {formatDateTimeStr(item.DateTime || item.created_at)}
                          </TableCell>
                        </TableRow>
                      );
                    })
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      align="center"
                      sx={{ py: 3, color: "#888" }}
                    >
                      No attendance hold records found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            <TablePagination
              rowsPerPageOptions={[10, 25, 50, 100]}
              component="div"
              count={filteredTableRecords.length}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={(event, newPage) => setPage(newPage)}
              onRowsPerPageChange={(event) => {
                setRowsPerPage(parseInt(event.target.value, 10));
                setPage(0);
              }}
            />
          </TableContainer>
        </>
      )}

      {/* Add Attendance Hold Dialog */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)}>
        <DialogTitle sx={{ fontWeight: 600 }}>Add Attendance Hold</DialogTitle>
        <DialogContent
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 16,
            minWidth: 320,
            paddingTop: 12,
          }}
        >
          <TextField
            label="Particular"
            fullWidth
            multiline
            minRows={3}
            value={particular}
            onChange={(e) => setParticular(e.target.value)}
            placeholder="Enter particular / reason..."
          />
          <TextField
            select
            label="Hold"
            fullWidth
            value={holdStatus}
            onChange={(e) => setHoldStatus(e.target.value)}
          >
            <MenuItem value="Yes">Yes</MenuItem>
            <MenuItem value="No">No</MenuItem>
          </TextField>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setOpenDialog(false)} color="inherit">
            Cancel
          </Button>
          <Button
            variant="contained"
            sx={{
              backgroundColor: "#CC7A00",
              "&:hover": { backgroundColor: "#b56700" },
              fontWeight: 600,
            }}
            onClick={handleAddHold}
          >
            Submit
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={openSnackbar}
        autoHideDuration={6000}
        onClose={() => setOpenSnackbar(false)}
        message={snackbarMessage}
      />
    </Box>
  );
};

export default AttendanceHoldManager;
