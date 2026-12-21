"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  Box,
  Typography,
  Autocomplete,
  TextField,
  Button,
  Snackbar,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
} from "@mui/material";
import axios from "axios";
import DownloadIcon from "@mui/icons-material/Download";
import SummarizeIcon from "@mui/icons-material/Summarize";
import * as XLSX from "xlsx";
import { FEES_ROUTES } from "../../routes";

const INSTALLMENT_NUMBERS = Array.from({ length: 12 }, (_, i) => i + 1);

const createEmptyInstallments = () =>
  INSTALLMENT_NUMBERS.reduce((acc, num) => {
    acc[num] = 0;
    return acc;
  }, {});

const InstallmentDueSummary = () => {
  const [loading, setLoading] = useState(true);
  const [bucketData, setBucketData] = useState([]);
  const [selectedSession, setSelectedSession] = useState("");
  const [selectedBranch, setSelectedBranch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [selectedReferenceBy, setSelectedReferenceBy] = useState("");
  const [distinctSessions, setDistinctSessions] = useState([]);
  const [distinctBranches, setDistinctBranches] = useState([]);
  const [distinctReferenceBys, setDistinctReferenceBys] = useState([]);
  const [openSnackbar, setOpenSnackbar] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");

  useEffect(() => {
    fetchInstallmentDueData();
  }, []);

  const fetchInstallmentDueData = async () => {
    setLoading(true);

    try {
      const response = await axios.get(
        `${FEES_ROUTES.GET_INSTALLMENT_DUE_SUMMARY}?Tenent_Id=1`,
        { timeout: 30000 }
      );

      if (!response.data?.success || !Array.isArray(response.data.data)) {
        throw new Error(response.data?.message || "Failed to fetch installment due summary");
      }

      const buckets = response.data.data.map((item) => {
        const installments = createEmptyInstallments();
        INSTALLMENT_NUMBERS.forEach((num) => {
          installments[num] = Number(item.installments?.[num] || 0);
        });
        return {
          session: item.session || "Unknown",
          branch: item.branch || "Unknown",
          status: item.status || "ACTIVE",
          referenceBy: item.referenceBy || "Unknown",
          installments,
          totalDue: Number(item.totalDue || 0),
        };
      });

      setBucketData(buckets);
      setDistinctSessions([...new Set(buckets.map((item) => item.session))].filter(Boolean));
      setDistinctBranches([...new Set(buckets.map((item) => item.branch))].filter(Boolean));
      setDistinctReferenceBys(
        [...new Set(buckets.map((item) => item.referenceBy))]
          .filter(Boolean)
          .sort((a, b) => a.localeCompare(b))
      );
    } catch (error) {
      console.error("Error fetching installment due data:", error);
      setSnackbarMessage("Error fetching installment due data: " + error.message);
      setOpenSnackbar(true);
    } finally {
      setLoading(false);
    }
  };

  const filteredData = useMemo(() => {
    let source = bucketData;

    if (selectedStatus !== "ALL") {
      source = source.filter((item) => item.status === selectedStatus);
    }
    if (selectedReferenceBy) {
      source = source.filter((item) => item.referenceBy === selectedReferenceBy);
    }
    if (selectedSession) {
      source = source.filter((item) => item.session === selectedSession);
    }
    if (selectedBranch) {
      source = source.filter((item) => item.branch === selectedBranch);
    }

    const mergedMap = new Map();
    source.forEach((item) => {
      const statusVal = selectedStatus === "ALL" ? "ALL" : item.status;
      const refVal = selectedReferenceBy ? item.referenceBy : "ALL";
      const key = `${item.session}__${item.branch}__${statusVal}__${refVal}`;
      if (!mergedMap.has(key)) {
        mergedMap.set(key, {
          session: item.session,
          branch: item.branch,
          status: statusVal,
          referenceBy: refVal,
          installments: createEmptyInstallments(),
          totalDue: 0,
        });
      }
      const merged = mergedMap.get(key);
      INSTALLMENT_NUMBERS.forEach((num) => {
        merged.installments[num] += item.installments[num];
      });
      merged.totalDue += item.totalDue;
    });

    const rows = Array.from(mergedMap.values());

    return rows.sort((a, b) => {
      const sessionCmp = a.session.localeCompare(b.session);
      return sessionCmp !== 0 ? sessionCmp : a.branch.localeCompare(b.branch);
    });
  }, [bucketData, selectedSession, selectedBranch, selectedStatus, selectedReferenceBy]);

  const totals = useMemo(() => {
    const initial = {
      installments: createEmptyInstallments(),
      totalDue: 0,
    };
    return filteredData.reduce((acc, row) => {
      INSTALLMENT_NUMBERS.forEach((num) => {
        acc.installments[num] += row.installments[num];
      });
      acc.totalDue += row.totalDue;
      return acc;
    }, initial);
  }, [filteredData]);

  const exportToExcel = () => {
    try {
      const headers = [
        "SESSION",
        "BRANCH",
        "STUDENT STATUS",
        "REFERENCE BY",
        ...INSTALLMENT_NUMBERS.map((num) => `INS ${num} DUE`),
        "TOTAL DUE",
      ];

      const worksheetData = [
        headers,
        ...filteredData.map((item) => [
          item.session,
          item.branch,
          item.status,
          item.referenceBy,
          ...INSTALLMENT_NUMBERS.map((num) => item.installments[num]),
          item.totalDue,
        ]),
        [
          "TOTAL",
          "",
          selectedStatus,
          selectedReferenceBy || "ALL",
          ...INSTALLMENT_NUMBERS.map((num) => totals.installments[num]),
          totals.totalDue,
        ],
      ];

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.aoa_to_sheet(worksheetData);
      ws["!cols"] = Array(headers.length).fill({ wch: 15 });
      XLSX.utils.book_append_sheet(wb, ws, "Installment Due");

      const date = new Date().toISOString().split("T")[0];
      XLSX.writeFile(wb, `Installment_Due_Summary_${selectedStatus}_${date}.xlsx`);

      setSnackbarMessage("Installment due summary exported successfully!");
      setOpenSnackbar(true);
    } catch (error) {
      setSnackbarMessage("Error exporting installment due summary");
      setOpenSnackbar(true);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  if (loading) {
    return (
      <Box
        display="flex"
        flexDirection="column"
        justifyContent="center"
        alignItems="center"
        height="60vh"
        gap={2}
      >
        <CircularProgress size={60} thickness={5} />
        <Typography variant="body1" align="center">
          Loading installment due summary...
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 2.5 }}>
      {/* Header */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 2.5,
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Typography variant="h5" sx={{ color: "#CC7A00", fontWeight: "bold" }}>
          <SummarizeIcon style={{ marginRight: 10, verticalAlign: "middle" }} />
          Fees Summary (Installment Wise)
        </Typography>
        <Button
          variant="contained"
          startIcon={<DownloadIcon />}
          onClick={exportToExcel}
          sx={{
            backgroundColor: "#CC7A00",
            "&:hover": { backgroundColor: "#B8690A" },
          }}
        >
          Export Excel
        </Button>
      </Box>

      {/* Filters */}
      <Box
        sx={{
          display: "flex",
          gap: 2,
          mb: 2.5,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <Autocomplete
          options={distinctSessions}
          value={selectedSession}
          onChange={(_, newValue) => setSelectedSession(newValue || "")}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Filter by Session"
              variant="outlined"
              size="small"
            />
          )}
          sx={{ minWidth: 200 }}
          clearOnEscape
        />

        <Autocomplete
          options={distinctBranches}
          value={selectedBranch}
          onChange={(_, newValue) => setSelectedBranch(newValue || "")}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Filter by Branch"
              variant="outlined"
              size="small"
            />
          )}
          sx={{ minWidth: 200 }}
          clearOnEscape
        />

        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel>Student Status</InputLabel>
          <Select
            value={selectedStatus}
            label="Student Status"
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            <MenuItem value="ALL">All</MenuItem>
            <MenuItem value="ACTIVE">Active</MenuItem>
            <MenuItem value="HOLD">Hold</MenuItem>
            <MenuItem value="INACTIVE">Inactive</MenuItem>
          </Select>
        </FormControl>

        <Autocomplete
          options={distinctReferenceBys}
          value={selectedReferenceBy}
          onChange={(_, newValue) => setSelectedReferenceBy(newValue || "")}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Filter by ReferenceBy"
              variant="outlined"
              size="small"
            />
          )}
          sx={{ minWidth: 220 }}
          clearOnEscape
        />

        <Typography variant="body2" color="textSecondary">
          Showing {filteredData.length} records
        </Typography>
      </Box>

      {/* Installment Wise Due Table */}
      <TableContainer component={Paper} elevation={3} sx={{ overflowX: "auto" }}>
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell
                sx={{
                  backgroundColor: "#CC7A00",
                  color: "white",
                  fontWeight: "bold",
                  whiteSpace: "nowrap",
                }}
              >
                SESSION
              </TableCell>
              <TableCell
                sx={{
                  backgroundColor: "#CC7A00",
                  color: "white",
                  fontWeight: "bold",
                  whiteSpace: "nowrap",
                }}
              >
                BRANCH
              </TableCell>
              <TableCell
                sx={{
                  backgroundColor: "#CC7A00",
                  color: "white",
                  fontWeight: "bold",
                  whiteSpace: "nowrap",
                }}
              >
                STUDENT STATUS
              </TableCell>
              <TableCell
                sx={{
                  backgroundColor: "#CC7A00",
                  color: "white",
                  fontWeight: "bold",
                  whiteSpace: "nowrap",
                }}
              >
                REFERENCE BY
              </TableCell>
              {INSTALLMENT_NUMBERS.map((num) => (
                <TableCell
                  key={num}
                  align="right"
                  sx={{
                    backgroundColor: "#CC7A00",
                    color: "white",
                    fontWeight: "bold",
                    whiteSpace: "nowrap",
                  }}
                >
                  INS {num} DUE
                </TableCell>
              ))}
              <TableCell
                align="right"
                sx={{
                  backgroundColor: "#B8690A",
                  color: "white",
                  fontWeight: "bold",
                  whiteSpace: "nowrap",
                }}
              >
                TOTAL DUE
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredData.map((row, index) => (
              <TableRow
                key={`${row.session}-${row.branch}-${row.status}`}
                sx={{ backgroundColor: index % 2 === 0 ? "#f9f9f9" : "white" }}
              >
                <TableCell sx={{ fontWeight: "bold", whiteSpace: "nowrap" }}>
                  {row.session}
                </TableCell>
                <TableCell sx={{ fontWeight: "bold", whiteSpace: "nowrap" }}>
                  {row.branch}
                </TableCell>
                <TableCell>
                  <Chip
                    label={row.status}
                    size="small"
                    color={
                      row.status === "ACTIVE"
                        ? "success"
                        : row.status === "HOLD"
                          ? "warning"
                          : row.status === "INACTIVE"
                            ? "error"
                            : "primary"
                    }
                    variant="outlined"
                  />
                </TableCell>
                <TableCell sx={{ fontWeight: 500, whiteSpace: "nowrap" }}>
                  {row.referenceBy}
                </TableCell>
                {INSTALLMENT_NUMBERS.map((num) => (
                  <TableCell
                    key={num}
                    align="right"
                    sx={{
                      color: row.installments[num] > 0 ? "#d32f2f" : "#2e7d32",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {formatCurrency(row.installments[num])}
                  </TableCell>
                ))}
                <TableCell
                  align="right"
                  sx={{
                    fontWeight: "bold",
                    color: row.totalDue > 0 ? "#d32f2f" : "#2e7d32",
                    whiteSpace: "nowrap",
                  }}
                >
                  {formatCurrency(row.totalDue)}
                </TableCell>
              </TableRow>
            ))}

            {/* Totals Row */}
            <TableRow sx={{ backgroundColor: "#e0e0e0" }}>
              <TableCell sx={{ fontWeight: "bold" }}>TOTAL</TableCell>
              <TableCell />
              <TableCell sx={{ fontWeight: "bold" }}>{selectedStatus}</TableCell>
              <TableCell sx={{ fontWeight: "bold" }}>
                {selectedReferenceBy || "ALL"}
              </TableCell>
              {INSTALLMENT_NUMBERS.map((num) => (
                <TableCell
                  key={num}
                  align="right"
                  sx={{ fontWeight: "bold", color: "#d32f2f", whiteSpace: "nowrap" }}
                >
                  {formatCurrency(totals.installments[num])}
                </TableCell>
              ))}
              <TableCell
                align="right"
                sx={{ fontWeight: "bold", color: "#d32f2f", whiteSpace: "nowrap" }}
              >
                {formatCurrency(totals.totalDue)}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>

      <Snackbar
        open={openSnackbar}
        autoHideDuration={6000}
        onClose={() => setOpenSnackbar(false)}
        message={snackbarMessage}
      />
    </Box>
  );
};

export default InstallmentDueSummary;
