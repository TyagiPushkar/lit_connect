"use client";

import { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Grid,
  Paper,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Card,
  CardContent,
  Chip,
  Stack,
  CircularProgress,
  useTheme,
  useMediaQuery,
} from "@mui/material";
import {
  School as SchoolIcon,
  People as PeopleIcon,
  CalendarMonth as CalendarMonthIcon,
  MenuBook as MenuBookIcon,
  AccountBalanceWallet as AccountBalanceWalletIcon,
  CheckCircleOutline as CheckCircleOutlineIcon,
  AccessTime as AccessTimeIcon,
  CurrencyRupee as CurrencyRupeeIcon,
  Payments as PaymentsIcon,
  AccountBalance as AccountBalanceIcon,
  BarChart as BarChartIcon,
  Insights as InsightsIcon,
  EventAvailable as EventAvailableIcon,
  DescriptionOutlined as DescriptionOutlinedIcon,
} from "@mui/icons-material";
import axios from "axios";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LabelList,
} from "recharts";
import { MENU_ROUTES } from "../../routes";

const COLORS = [
  "#2563EB",
  "#F59E0B",
  "#10B981",
  "#7C3AED",
  "#EC4899",
  "#0EA5E9",
  "#9C755F",
  "#64748B",
];

const ATTENDANCE_COLORS = ["#16A34A", "#EF4444"]; // Green for Present, Red for Absent
const FEES_COLORS = ["#2563EB", "#F59E0B", "#10B981"]; // Blue for Net Fee, Amber for Paid, Green for Due
const YEAR_FEE_COLORS = ["#F59E0B", "#14B8A6"]; // Amber for Paid, Teal for Due

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount || 0);

const cardSurfaceSx = {
  borderRadius: 3,
  border: "1px solid #E2E8F0",
  boxShadow: "0 4px 20px rgba(15, 23, 42, 0.04)",
  backgroundColor: "#FFFFFF",
};

function SectionHeader({ icon, title, subtitle, accentColor = "#2563EB" }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, mb: 1.5 }}>
      <Box
        sx={{
          width: 32,
          height: 32,
          borderRadius: 1.75,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: `${accentColor}15`,
          color: accentColor,
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>
      <Box>
        <Typography
          variant="h6"
          sx={{ fontWeight: 700, color: "#0F172A", lineHeight: 1.2 }}
        >
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="caption" sx={{ color: "#64748B" }}>
            {subtitle}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

function DashboardData() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const [dashboardData, setDashboardData] = useState(null);
  const [selectedSession, setSelectedSession] = useState("");
  const [availableSessions, setAvailableSessions] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState("ALL_COURSES");
  const [availableCourses, setAvailableCourses] = useState([]);

  const handleSessionChange = (event) => {
    setSelectedSession(event.target.value);
  };

  const handleCourseChange = (event) => {
    setSelectedCourse(event.target.value);
  };

  useEffect(() => {
    fetchDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (dashboardData && selectedSession) {
      const coursesForSession = (dashboardData.feesBySessionCourse || [])
        .filter((fee) => fee.session === selectedSession)
        .map((fee) => fee.course);

      setAvailableCourses([...new Set(coursesForSession)]);
      setSelectedCourse("ALL_COURSES");
    }
  }, [selectedSession, dashboardData]);

  const fetchDashboardData = async () => {
    try {
      const response = await axios.get(MENU_ROUTES.ADMIN_DASH);

      if (response.data.success) {
        const data = response.data.data;
        setDashboardData(data);

        const sessionList = [
          ...(data.feesBySession?.map((fee) => fee.session) || []),
          ...(data.feesBySessionCourse?.map((fee) => fee.course && fee.session) || []),
        ].filter(Boolean);

        const sortedSessions = [...new Set(sessionList)].sort((a, b) =>
          b.localeCompare(a),
        );
        setAvailableSessions(sortedSessions);

        if (sortedSessions.length > 0 && !selectedSession) {
          setSelectedSession(sortedSessions[0]);
        }
      }
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    }
  };

  const getSelectedFees = () => {
    if (!dashboardData || !selectedSession) return null;

    const emptyFees = {
      netFee: 0,
      paid: 0,
      due: 0,
      firstYearNetFee: 0,
      firstYearPaid: 0,
      firstYearDue: 0,
      secondYearNetFee: 0,
      secondYearPaid: 0,
      secondYearDue: 0,
      thirdYearNetFee: 0,
      thirdYearPaid: 0,
      thirdYearDue: 0,
    };

    const courseList = dashboardData.feesBySessionCourse || [];

    if (selectedCourse === "ALL_COURSES") {
      return courseList
        .filter((fee) => fee.session === selectedSession)
        .reduce((acc, fee) => {
          acc.netFee += Number.parseFloat(fee.netFee || 0);
          acc.paid += Number.parseFloat(fee.paid || 0);
          acc.due += Number.parseFloat(fee.due || 0);
          acc.firstYearNetFee += Number.parseFloat(fee.firstYearNetFee || 0);
          acc.firstYearPaid += Number.parseFloat(fee.firstYearPaid || 0);
          acc.firstYearDue += Number.parseFloat(fee.firstYearDue || 0);
          acc.secondYearNetFee += Number.parseFloat(fee.secondYearNetFee || 0);
          acc.secondYearPaid += Number.parseFloat(fee.secondYearPaid || 0);
          acc.secondYearDue += Number.parseFloat(fee.secondYearDue || 0);
          acc.thirdYearNetFee += Number.parseFloat(fee.thirdYearNetFee || 0);
          acc.thirdYearPaid += Number.parseFloat(fee.thirdYearPaid || 0);
          acc.thirdYearDue += Number.parseFloat(fee.thirdYearDue || 0);
          return acc;
        }, emptyFees);
    }

    const feeData = courseList.find(
      (fee) => fee.session === selectedSession && fee.course === selectedCourse,
    );

    if (!feeData) return emptyFees;

    return {
      netFee: Number.parseFloat(feeData.netFee || 0),
      paid: Number.parseFloat(feeData.paid || 0),
      due: Number.parseFloat(feeData.due || 0),
      firstYearNetFee: Number.parseFloat(feeData.firstYearNetFee || 0),
      firstYearPaid: Number.parseFloat(feeData.firstYearPaid || 0),
      firstYearDue: Number.parseFloat(feeData.firstYearDue || 0),
      secondYearNetFee: Number.parseFloat(feeData.secondYearNetFee || 0),
      secondYearPaid: Number.parseFloat(feeData.secondYearPaid || 0),
      secondYearDue: Number.parseFloat(feeData.secondYearDue || 0),
      thirdYearNetFee: Number.parseFloat(feeData.thirdYearNetFee || 0),
      thirdYearPaid: Number.parseFloat(feeData.thirdYearPaid || 0),
      thirdYearDue: Number.parseFloat(feeData.thirdYearDue || 0),
    };
  };

  const getTotalStudentCount = () => {
    if (!dashboardData || !selectedSession) return 0;
    const studentList = dashboardData.studentsBySessionCourse || [];

    if (selectedCourse === "ALL_COURSES") {
      return studentList
        .filter((item) => item.Session === selectedSession)
        .reduce((total, item) => total + Number(item.TotalStudents || 0), 0);
    }

    const courseData = studentList.find(
      (item) =>
        item.Session === selectedSession && item.Course === selectedCourse,
    );
    return courseData ? Number(courseData.TotalStudents || 0) : 0;
  };

  const processChartData = (fees) => {
    if (!dashboardData) return null;

    const studentList = dashboardData.studentsBySessionCourse || [];
    let selectedSessionData = [];

    if (selectedCourse === "ALL_COURSES") {
      selectedSessionData = studentList
        .filter((item) => item.Session === selectedSession)
        .map((item) => ({
          name: item.Course,
          students: Number(item.TotalStudents || 0),
        }));
    } else {
      const courseData = studentList.find(
        (item) =>
          item.Session === selectedSession && item.Course === selectedCourse,
      );
      if (courseData) {
        selectedSessionData = [
          {
            name: courseData.Course,
            students: Number(courseData.TotalStudents || 0),
          },
        ];
      }
    }

    const employeeData = [
      { name: "Present", value: Number(dashboardData.presentEmployees || 0) },
      { name: "Absent", value: Number(dashboardData.absentEmployees || 0) },
    ];

    const studentData = [
      {
        name: "Present",
        value: Number(dashboardData.presentStudentEmployees || 0),
      },
      {
        name: "Absent",
        value: Number(dashboardData.absentStudentEmployees || 0),
      },
    ];

    const overallFeesData = fees
      ? [
          { name: "Net Fee", value: fees.netFee },
          { name: "Paid", value: fees.paid },
          { name: "Due", value: fees.due },
        ]
      : [];

    return {
      selectedSessionData,
      employeeData,
      studentData,
      overallFeesData,
    };
  };

  const selectedFees = getSelectedFees();
  const chartData = processChartData(selectedFees);
  const totalStudentCount = getTotalStudentCount();

  const paidPercent =
    selectedFees && selectedFees.netFee > 0
      ? ((selectedFees.paid / selectedFees.netFee) * 100).toFixed(1)
      : "0.0";
  const duePercent =
    selectedFees && selectedFees.netFee > 0
      ? ((selectedFees.due / selectedFees.netFee) * 100).toFixed(1)
      : "0.0";

  const kpiCards = selectedFees
    ? [
        {
          title: "Total Net Fee",
          value: formatCurrency(selectedFees.netFee),
          subtitle:
            selectedCourse !== "ALL_COURSES"
              ? `${selectedCourse} only`
              : "All courses combined",
          gradient: "linear-gradient(135deg, #1D4ED8 0%, #0EA5E9 100%)",
          shadow: "0 10px 24px -6px rgba(29, 78, 216, 0.45)",
          leftIcon: <AccountBalanceIcon sx={{ fontSize: 22 }} />,
          bgIcon: <AccountBalanceWalletIcon sx={{ fontSize: 56 }} />,
        },
        {
          title: "Total Paid",
          value: formatCurrency(selectedFees.paid),
          subtitle: `${paidPercent}% collected`,
          gradient: "linear-gradient(135deg, #EA580C 0%, #FBBF24 100%)",
          shadow: "0 10px 24px -6px rgba(234, 88, 12, 0.42)",
          leftIcon: <PaymentsIcon sx={{ fontSize: 22 }} />,
          bgIcon: <CheckCircleOutlineIcon sx={{ fontSize: 56 }} />,
        },
        {
          title: "Total Due",
          value: formatCurrency(selectedFees.due),
          subtitle: `${duePercent}% pending`,
          gradient: "linear-gradient(135deg, #059669 0%, #10B981 100%)",
          shadow: "0 10px 24px -6px rgba(5, 150, 105, 0.42)",
          leftIcon: <CurrencyRupeeIcon sx={{ fontSize: 22 }} />,
          bgIcon: <AccessTimeIcon sx={{ fontSize: 56 }} />,
        },
      ]
    : [];

  const yearBreakdown = selectedFees
    ? [
        {
          label: "First Year",
          netFee: selectedFees.firstYearNetFee,
          paid: selectedFees.firstYearPaid,
          due: selectedFees.firstYearDue,
        },
        {
          label: "Second Year",
          netFee: selectedFees.secondYearNetFee,
          paid: selectedFees.secondYearPaid,
          due: selectedFees.secondYearDue,
        },
        {
          label: "Third Year",
          netFee: selectedFees.thirdYearNetFee,
          paid: selectedFees.thirdYearPaid,
          due: selectedFees.thirdYearDue,
        },
      ]
    : [];

  const attendanceCards = [
    {
      title: "Employee Attendance",
      total: Number(dashboardData?.totalEmployees || 0),
      present: Number(dashboardData?.presentEmployees || 0),
      absent: Number(dashboardData?.absentEmployees || 0),
      data: chartData?.employeeData || [],
    },
    {
      title: "Student Attendance",
      total: Number(dashboardData?.totalStudentEmployees || 0),
      present: Number(dashboardData?.presentStudentEmployees || 0),
      absent: Number(dashboardData?.absentStudentEmployees || 0),
      data: chartData?.studentData || [],
    },
  ];

  return (
    <Box
      sx={{
        p: { xs: 1, md: 2 },
        pb: 2.5,
        background: "linear-gradient(180deg, #EFF6FF 0%, #F8FAFC 45%, #F1F5F9 100%)",
        minHeight: "calc(100vh - 64px)",
      }}
    >
      {/* Top Header Banner */}
      <Paper
        elevation={0}
        sx={{
          ...cardSurfaceSx,
          p: { xs: 1.5, md: 2 },
          mb: 1.75,
          background:
            "linear-gradient(135deg, #FFFFFF 0%, #F0F7FF 65%, #E0EEFF 100%)",
        }}
      >
        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", md: "row" },
            alignItems: { xs: "flex-start", md: "center" },
            justifyContent: "space-between",
            gap: 2,
          }}
        >
          <Box>
            <Typography
              variant={isMobile ? "h5" : "h4"}
              sx={{
                fontWeight: 800,
                color: "#0F172A",
                letterSpacing: "-0.02em",
              }}
            >
              Dashboard Overview
            </Typography>
            <Typography variant="body2" sx={{ color: "#64748B", mt: 0.5 }}>
              Fee, Analytics &amp; Attendance Summary
            </Typography>
          </Box>

          {dashboardData && selectedSession && (
            <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
              <Chip
                icon={<SchoolIcon sx={{ color: "#1D4ED8 !important" }} />}
                label={`Session: ${selectedSession}`}
                sx={{
                  bgcolor: "#FFFFFF",
                  border: "1px solid #DBEAFE",
                  fontWeight: 600,
                  color: "#1E3A8A",
                  px: 0.5,
                  height: 36,
                }}
              />
              <Chip
                icon={<PeopleIcon sx={{ color: "#1D4ED8 !important" }} />}
                label={`${totalStudentCount} Students`}
                sx={{
                  bgcolor: "#FFFFFF",
                  border: "1px solid #DBEAFE",
                  fontWeight: 700,
                  color: "#1D4ED8",
                  px: 0.5,
                  height: 36,
                }}
              />
            </Stack>
          )}
        </Box>
      </Paper>

      {/* Loading State */}
      {!dashboardData || !selectedSession ? (
        <Paper
          elevation={0}
          sx={{
            ...cardSurfaceSx,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            gap: 2,
            height: "55vh",
          }}
        >
          <CircularProgress size={36} sx={{ color: "#2563EB" }} />
          <Typography variant="body1" color="text.secondary" fontWeight={500}>
            Loading dashboard data...
          </Typography>
        </Paper>
      ) : (
        <Stack spacing={1.75}>
          {/* Filter Controls */}
          <Grid container spacing={1.5} alignItems="center">
            <Grid item xs={12} sm={6} md={4}>
              <FormControl fullWidth size="small">
                <InputLabel id="session-select-label">
                  Select Academic Session
                </InputLabel>
                <Select
                  labelId="session-select-label"
                  id="session-select"
                  value={selectedSession}
                  label="Select Academic Session"
                  onChange={handleSessionChange}
                  startAdornment={
                    <CalendarMonthIcon
                      sx={{ color: "#2563EB", mr: 1, fontSize: 20 }}
                    />
                  }
                  sx={{
                    bgcolor: "#FFFFFF",
                    borderRadius: 2.5,
                    boxShadow: "0 2px 10px rgba(15, 23, 42, 0.04)",
                    "& .MuiOutlinedInput-notchedOutline": {
                      borderColor: "#E2E8F0",
                    },
                    "&:hover .MuiOutlinedInput-notchedOutline": {
                      borderColor: "#93C5FD",
                    },
                  }}
                >
                  {availableSessions.map((session) => (
                    <MenuItem key={session} value={session}>
                      {session}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6} md={4}>
              <FormControl fullWidth size="small">
                <InputLabel id="course-select-label">
                  Select Course
                </InputLabel>
                <Select
                  labelId="course-select-label"
                  id="course-select"
                  value={selectedCourse}
                  label="Select Course"
                  onChange={handleCourseChange}
                  startAdornment={
                    <MenuBookIcon
                      sx={{ color: "#2563EB", mr: 1, fontSize: 20 }}
                    />
                  }
                  sx={{
                    bgcolor: "#FFFFFF",
                    borderRadius: 2.5,
                    boxShadow: "0 2px 10px rgba(15, 23, 42, 0.04)",
                    "& .MuiOutlinedInput-notchedOutline": {
                      borderColor: "#E2E8F0",
                    },
                    "&:hover .MuiOutlinedInput-notchedOutline": {
                      borderColor: "#93C5FD",
                    },
                  }}
                >
                  <MenuItem value="ALL_COURSES">
                    <em>All Courses (Session Total)</em>
                  </MenuItem>
                  {availableCourses.map((course) => (
                    <MenuItem key={course} value={course}>
                      {course}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>

          {/* Fee Summary KPI Cards */}
          {selectedFees && (
            <Box>
              <Typography
                variant="subtitle1"
                sx={{ fontWeight: 700, color: "#1E293B", mb: 1 }}
              >
                Fee Summary — {selectedSession}
                {selectedCourse !== "ALL_COURSES"
                  ? ` (${selectedCourse})`
                  : " (All Courses)"}
              </Typography>
              <Grid container spacing={1.5}>
                {kpiCards.map((card) => (
                  <Grid item xs={12} md={4} key={card.title}>
                    <Card
                      elevation={0}
                      sx={{
                        background: card.gradient,
                        color: "#FFFFFF",
                        borderRadius: 3,
                        boxShadow: card.shadow,
                        height: "100%",
                        position: "relative",
                        overflow: "hidden",
                      }}
                    >
                      <Box
                        sx={{
                          position: "absolute",
                          right: 12,
                          bottom: 8,
                          opacity: 0.18,
                          pointerEvents: "none",
                          display: "flex",
                        }}
                      >
                        {card.bgIcon}
                      </Box>
                      <CardContent
                        sx={{
                          p: 2,
                          "&:last-child": { pb: 2 },
                          position: "relative",
                        }}
                      >
                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 1,
                            mb: 1,
                          }}
                        >
                          <Box
                            sx={{
                              width: 34,
                              height: 34,
                              borderRadius: 2,
                              bgcolor: "rgba(255, 255, 255, 0.22)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            {card.leftIcon}
                          </Box>
                          <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                            {card.title}
                          </Typography>
                        </Box>
                        <Typography
                          variant={isMobile ? "h5" : "h4"}
                          sx={{ fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.15 }}
                        >
                          {card.value}
                        </Typography>
                        <Typography
                          variant="caption"
                          sx={{ opacity: 0.9, mt: 0.5, fontWeight: 500, display: "block" }}
                        >
                          {card.subtitle}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}

          {/* Year-wise Fee Breakdown */}
          {selectedFees && (
            <Paper elevation={0} sx={{ ...cardSurfaceSx, p: { xs: 1.5, md: 2 } }}>
              <SectionHeader
                icon={<BarChartIcon fontSize="small" />}
                title={`Year-wise Fee Breakdown${
                  selectedCourse === "ALL_COURSES" ? " (Aggregated)" : ""
                }`}
                subtitle={
                  selectedCourse === "ALL_COURSES"
                    ? `Combined across all courses for ${selectedSession}`
                    : `${selectedCourse} — ${selectedSession}`
                }
                accentColor="#2563EB"
              />

              <Grid container spacing={1.5}>
                {yearBreakdown.map((year, idx) => {
                  const hasFeeData = year.paid > 0 || year.due > 0;
                  const yearCollectedPct =
                    year.netFee > 0
                      ? ((year.paid / year.netFee) * 100).toFixed(1)
                      : "0.0";

                  return (
                    <Grid
                      item
                      xs={12}
                      md={4}
                      key={year.label}
                      sx={{
                        borderRight: {
                          md: idx < 2 ? "1px solid #E2E8F0" : "none",
                        },
                      }}
                    >
                      <Box
                        sx={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          px: { md: 1 },
                          height: "100%",
                        }}
                      >
                        <Chip
                          label={year.label}
                          size="small"
                          sx={{
                            bgcolor: "#EFF6FF",
                            color: "#1E3A8A",
                            fontWeight: 700,
                            px: 1.5,
                            mb: 0.5,
                          }}
                        />

                        <Box sx={{ width: "100%", height: 185 }}>
                          {hasFeeData ? (
                            <ResponsiveContainer width="100%" height="100%">
                              <PieChart
                                margin={{ top: 10, right: 20, bottom: 4, left: 20 }}
                              >
                                <Pie
                                  data={[
                                    { name: "Paid", value: year.paid },
                                    { name: "Due", value: year.due },
                                  ]}
                                  cx="50%"
                                  cy="50%"
                                  outerRadius={48}
                                  innerRadius={26}
                                  dataKey="value"
                                  label={({ name, percent }) =>
                                    `${name}: ${(percent * 100).toFixed(0)}%`
                                  }
                                  labelLine={false}
                                >
                                  <Cell fill={YEAR_FEE_COLORS[0]} />
                                  <Cell fill={YEAR_FEE_COLORS[1]} />
                                </Pie>
                                <Tooltip
                                  formatter={(value) => formatCurrency(value)}
                                />
                              </PieChart>
                            </ResponsiveContainer>
                          ) : (
                            <Box
                              sx={{
                                height: "100%",
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: 1,
                              }}
                            >
                              <Box
                                sx={{
                                  width: 48,
                                  height: 48,
                                  borderRadius: 2.5,
                                  bgcolor: "#F1F5F9",
                                  color: "#94A3B8",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                }}
                              >
                                <DescriptionOutlinedIcon sx={{ fontSize: 26 }} />
                              </Box>
                              <Typography
                                variant="body2"
                                sx={{ color: "#64748B", fontWeight: 500 }}
                              >
                                No fee data available
                              </Typography>
                            </Box>
                          )}
                        </Box>

                        <Stack spacing={0.25} sx={{ mt: 0.5, alignItems: "center" }}>
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              gap: 1,
                            }}
                          >
                            <Box
                              sx={{
                                width: 8,
                                height: 8,
                                borderRadius: "50%",
                                bgcolor: YEAR_FEE_COLORS[0],
                              }}
                            />
                            <Typography variant="body2" sx={{ color: "#334155" }}>
                              Paid: <strong>{formatCurrency(year.paid)}</strong>
                            </Typography>
                          </Box>
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              gap: 1,
                            }}
                          >
                            <Box
                              sx={{
                                width: 8,
                                height: 8,
                                borderRadius: "50%",
                                bgcolor: YEAR_FEE_COLORS[1],
                              }}
                            />
                            <Typography variant="body2" sx={{ color: "#334155" }}>
                              Due: <strong>{formatCurrency(year.due)}</strong>
                            </Typography>
                          </Box>
                          <Typography
                            variant="caption"
                            sx={{ color: "#64748B", pt: 0.25 }}
                          >
                            Net: {formatCurrency(year.netFee)} ({yearCollectedPct}% collected)
                          </Typography>
                        </Stack>
                      </Box>
                    </Grid>
                  );
                })}
              </Grid>
            </Paper>
          )}

          {/* Data Visualization Section */}
          <Paper elevation={0} sx={{ ...cardSurfaceSx, p: { xs: 1.5, md: 2 } }}>
            <SectionHeader
              icon={<InsightsIcon fontSize="small" />}
              title="Data Visualization"
              subtitle={`Fee & student distribution for ${selectedSession}`}
              accentColor="#2563EB"
            />

            <Grid container spacing={1.5}>
              {/* Overall Fees Distribution */}
              <Grid item xs={12} lg={6}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 1.75,
                    height: isMobile ? 270 : 300,
                    borderRadius: 2.5,
                    border: "1px solid #E2E8F0",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <Typography
                    variant="subtitle1"
                    align="center"
                    sx={{ fontWeight: 700, color: "#1E293B", mb: 0.5 }}
                  >
                    Overall Fees Distribution ({selectedSession}
                    {selectedCourse !== "ALL_COURSES" && ` - ${selectedCourse}`})
                  </Typography>
                  {chartData &&
                  chartData.overallFeesData.some((entry) => entry.value > 0) ? (
                    <Box sx={{ flex: 1, minHeight: 0 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart
                          margin={{ top: 10, right: 20, bottom: 4, left: 20 }}
                        >
                          <Pie
                            data={chartData.overallFeesData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            outerRadius={isMobile ? 52 : 70}
                            innerRadius={isMobile ? 28 : 38}
                            dataKey="value"
                            label={({ name, value, percent }) =>
                              value > 0
                                ? `${name}: ${(percent * 100).toFixed(0)}%`
                                : ""
                            }
                          >
                            {chartData.overallFeesData.map((entry, index) => (
                              <Cell
                                key={`cell-${entry.name}`}
                                fill={FEES_COLORS[index % FEES_COLORS.length]}
                              />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value) => formatCurrency(value)} />
                          <Legend
                            layout="horizontal"
                            verticalAlign="bottom"
                            align="center"
                            wrapperStyle={{ paddingTop: "8px" }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </Box>
                  ) : (
                    <Box
                      sx={{
                        flex: 1,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Typography variant="body1" color="text.secondary">
                        No fee data available for the selected criteria
                      </Typography>
                    </Box>
                  )}
                </Paper>
              </Grid>

              {/* Student Distribution */}
              <Grid item xs={12} lg={6}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 1.75,
                    height: isMobile ? 270 : 300,
                    borderRadius: 2.5,
                    border: "1px solid #E2E8F0",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <Typography
                    variant="subtitle1"
                    align="center"
                    sx={{ fontWeight: 700, color: "#1E293B", mb: 0.5 }}
                  >
                    Student Distribution — {selectedSession}
                    {selectedCourse !== "ALL_COURSES" && ` (${selectedCourse})`}
                  </Typography>
                  {chartData && chartData.selectedSessionData.length > 0 ? (
                    <Box sx={{ flex: 1, minHeight: 0 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={chartData.selectedSessionData}
                          margin={{ top: 24, right: 16, bottom: 8, left: 0 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke="#E2E8F0"
                          />
                          <XAxis
                            dataKey="name"
                            angle={isMobile ? -30 : 0}
                            textAnchor={isMobile ? "end" : "middle"}
                            height={isMobile ? 65 : 40}
                            tick={{ fill: "#475569", fontSize: 12 }}
                          />
                          <YAxis
                            allowDecimals={false}
                            tick={{ fill: "#475569", fontSize: 12 }}
                          />
                          <Tooltip />
                          <Legend />
                          <Bar
                            dataKey="students"
                            fill={COLORS[0]}
                            name="Students"
                            maxBarSize={72}
                            radius={[8, 8, 0, 0]}
                          >
                            <LabelList
                              dataKey="students"
                              position="top"
                              style={{
                                fill: "#1E293B",
                                fontWeight: 700,
                                fontSize: 12,
                              }}
                            />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </Box>
                  ) : (
                    <Box
                      sx={{
                        flex: 1,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Typography variant="body1" color="text.secondary">
                        No student data available for the selected criteria
                      </Typography>
                    </Box>
                  )}
                </Paper>
              </Grid>
            </Grid>
          </Paper>

          {/* Today's Attendance Overview */}
          <Paper elevation={0} sx={{ ...cardSurfaceSx, p: { xs: 1.5, md: 2 } }}>
            <SectionHeader
              icon={<EventAvailableIcon fontSize="small" />}
              title="Today's Attendance Overview"
              subtitle="Live employee and student attendance ratio"
              accentColor="#16A34A"
            />

            <Grid container spacing={1.5}>
              {attendanceCards.map((attendance, idx) => {
                const hasAttendanceData = attendance.data.some(
                  (entry) => entry.value > 0,
                );
                return (
                  <Grid
                    item
                    xs={12}
                    md={6}
                    key={attendance.title}
                    sx={{
                      borderRight: {
                        md: idx === 0 ? "1px solid #E2E8F0" : "none",
                      },
                    }}
                  >
                    <Box
                      sx={{
                        height: 245,
                        display: "flex",
                        flexDirection: "column",
                        px: { md: 1.5 },
                      }}
                    >
                      <Typography
                        variant="subtitle1"
                        align="center"
                        sx={{ fontWeight: 700, color: "#1E293B", mb: 0.25 }}
                      >
                        {attendance.title}
                      </Typography>

                      {hasAttendanceData ? (
                        <Box sx={{ flex: 1, minHeight: 0 }}>
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart
                              margin={{ top: 10, right: 20, bottom: 4, left: 20 }}
                            >
                              <Pie
                                data={attendance.data}
                                cx="50%"
                                cy="50%"
                                outerRadius={isMobile ? 46 : 56}
                                innerRadius={isMobile ? 24 : 30}
                                dataKey="value"
                                label={({ name, percent }) =>
                                  `${name}: ${(percent * 100).toFixed(0)}%`
                                }
                                labelLine={false}
                              >
                                {attendance.data.map((entry, index) => (
                                  <Cell
                                    key={`cell-${entry.name}`}
                                    fill={
                                      ATTENDANCE_COLORS[
                                        index % ATTENDANCE_COLORS.length
                                      ]
                                    }
                                  />
                                ))}
                              </Pie>
                              <Tooltip />
                              <Legend
                                layout="horizontal"
                                verticalAlign="bottom"
                                align="center"
                                wrapperStyle={{ paddingTop: "6px" }}
                              />
                            </PieChart>
                          </ResponsiveContainer>
                        </Box>
                      ) : (
                        <Box
                          sx={{
                            flex: 1,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Typography variant="body2" color="text.secondary">
                            No attendance data available
                          </Typography>
                        </Box>
                      )}

                      <Typography
                        variant="caption"
                        align="center"
                        sx={{ color: "#64748B", mt: 0.5 }}
                      >
                        Total: <strong>{attendance.total}</strong> • Present:{" "}
                        <strong style={{ color: "#16A34A" }}>
                          {attendance.present}
                        </strong>{" "}
                        • Absent:{" "}
                        <strong style={{ color: "#EF4444" }}>
                          {attendance.absent}
                        </strong>
                      </Typography>
                    </Box>
                  </Grid>
                );
              })}
            </Grid>
          </Paper>
        </Stack>
      )}
    </Box>
  );
}

export default DashboardData;
