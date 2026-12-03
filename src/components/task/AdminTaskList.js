import React, { useState, useEffect } from "react";
import {
  Box,
  Typography,
  CircularProgress,
  Grid,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Tooltip,
  Chip,
  Avatar,
  Drawer,
  Card,
  CardContent,
  Stack,
  useMediaQuery,
  DialogContentText,
  Divider,
  Alert,
  Snackbar,
  Badge,
  Autocomplete,
  Radio,
  RadioGroup,
  FormControlLabel,
  FormLabel,
  InputAdornment,
  ListItem,
  ListItemAvatar,
  ListItemText,
  List,
  Tab,
  Tabs,
  AppBar,
  Toolbar,
  Container,
  Fade,
  Zoom,
  Slide,
  Grow,
} from "@mui/material";
import {
  Add,
  FilterAlt,
  Close,
  Delete,
  Edit,
  CheckCircle,
  Schedule,
  PriorityHigh,
  Sort,
  Menu as MenuIcon,
  ViewList,
  Update,
  MoreVert,
  CalendarToday,
  Person,
  Description,
  AssignmentInd,
  Group,
  PersonAdd,
  Search,
  Dashboard,
  Assignment,
  People,
  TrendingUp,
  AssignmentTurnedIn,
  HourglassEmpty,
  Warning,
  KeyboardArrowDown,
  KeyboardArrowUp,
  School,
  Book,
  Class,
  DateRange,
} from "@mui/icons-material";
import { useParams } from "react-router-dom";
import axios from "axios";
import { styled } from "@mui/material/styles";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { EMPLOYEE_ROUTES, TASKLIST_ROUTES } from "../../routes";

// Styled components for professional look
const StyledTab = styled(Tab)(({ theme }) => ({
  textTransform: "none",
  fontWeight: 600,
  fontSize: "0.95rem",
  minHeight: 48,
  "&.Mui-selected": {
    color: theme.palette.primary.main,
  },
}));

const StatsCard = styled(Card)(({ theme }) => ({
  borderRadius: 12,
  boxShadow: "0 2px 12px rgba(15, 23, 42, 0.06)",
  border: "1px solid #E2E8F0",
  transition: "transform 0.2s, box-shadow 0.2s",
  "&:hover": {
    transform: "translateY(-2px)",
    boxShadow: "0 6px 18px rgba(15, 23, 42, 0.1)",
  },
}));

const TaskCardStyled = styled(Card)(({ theme }) => ({
  borderRadius: 12,
  boxShadow: "0 2px 10px rgba(15, 23, 42, 0.05)",
  transition: "all 0.2s",
  border: "1px solid #E2E8F0",
  height: "100%",
  "&:hover": {
    boxShadow: "0 6px 18px rgba(15, 23, 42, 0.09)",
    borderColor: theme.palette.primary.light,
  },
}));

function AdminTaskList() {
  // const { empId } = useParams();
  const empId = "LIT0001"; 
  const isMobile = useMediaQuery("(max-width:768px)");
  const isTablet = useMediaQuery("(max-width:1024px)");

  // Check if current user is LIT0001 (admin)
  const isAdmin = empId === "LIT0001";

  // Tab state
  const [currentTab, setCurrentTab] = useState(0);

  // Data states
  const [personalTasks, setPersonalTasks] = useState([]);
  const [teamTasks, setTeamTasks] = useState([]);
  const [adminTasks, setAdminTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [employees, setEmployees] = useState([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [teamMembers, setTeamMembers] = useState([]);
  const [loadingTeam, setLoadingTeam] = useState(false);

  // Filter states
  const [filters, setFilters] = useState({
    status: "",
    priority: "",
    assignedBy: null,
    assignedTo: null,
    dateFrom: null,
    dateTo: null,
  });

  // UI states
  const [openAddDialog, setOpenAddDialog] = useState(false);
  const [openFilterDrawer, setOpenFilterDrawer] = useState(false);
  const [openUpdateDialog, setOpenUpdateDialog] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [updateData, setUpdateData] = useState({
    status: "",
    remarks: "",
  });
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  const [expandedTask, setExpandedTask] = useState(null);

  // New task state
  const [newTask, setNewTask] = useState({
    Title: "",
    Description: "",
    Priority: "Medium",
    DueDate: "",
    Status: "Pending",
    assignedToType: "self", // "self", "team", "other"
    assignedToEmpId: "",
    assignedToName: "",
    assignedToTeam: "",
  });

  // Options
  const statusOptions = ["Pending", "In Progress", "Completed", "On Hold"];
  const priorityOptions = ["Low", "Medium", "High", "Critical"];

  useEffect(() => {
    if (empId) {
      fetchAllTasks();
      fetchTeamMembers();
      if (isAdmin) {
        fetchAdminTasks();
      }
    }
  }, [empId]);

  useEffect(() => {
    if (newTask.assignedToType !== "self") {
      fetchAllEmployees();
    }
  }, [newTask.assignedToType, empId]);

  const fetchAllTasks = async () => {
    setLoading(true);
    try {
      // Fetch personal tasks (assigned to self)
      const personalResponse = await axios.get(
        `${TASKLIST_ROUTES.GET_TASK}?empId=${empId}`,
      );

      // Fetch team tasks (assigned by HOD to team members)
      const teamResponse = await axios.get(
        `${TASKLIST_ROUTES.GET_TEAM_TASKS}?hodId=${empId}`,
      );

      if (personalResponse.data.success) {
        setPersonalTasks(personalResponse.data.tasks || []);
      }

      if (teamResponse.data.success) {
        setTeamTasks(teamResponse.data.tasks || []);
      }
    } catch (err) {
      console.error("Failed to load tasks:", err);
      showSnackbar("Failed to load tasks", "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchAdminTasks = async () => {
    try {
      const response = await axios.get(
        TASKLIST_ROUTES.GET_ADMIN_TASK,
      );
      if (response.data.success) {
        setAdminTasks(response.data.tasks || []);
      }
    } catch (err) {
      console.error("Failed to load admin tasks:", err);
      showSnackbar("Failed to load admin tasks", "error");
    }
  };

  const fetchAllEmployees = async () => {
    setLoadingEmployees(true);
    try {
      const response = await axios.get(
        `${EMPLOYEE_ROUTES.LIST_EMPLOYEE}?Tenent_Id=1`,
      );
      if (response.data.success) {
        setEmployees(response.data.data || []);
      }
    } catch (err) {
      console.error("Failed to load employees:", err);
      showSnackbar("Failed to load employees list", "error");
    } finally {
      setLoadingEmployees(false);
    }
  };

  const fetchTeamMembers = async () => {
    setLoadingTeam(true);
    try {
      const response = await axios.get(
        `${EMPLOYEE_ROUTES.LIST_EMPLOYEE_HOD}?Tenent_Id=1&EmpId=${empId}`,
      );
      if (response.data.success) {
        setTeamMembers(response.data.data || []);
      }
    } catch (err) {
      console.error("Failed to load team members:", err);
    } finally {
      setLoadingTeam(false);
    }
  };

  const handleTabChange = (event, newValue) => {
    setCurrentTab(newValue);
    resetFilters();
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleAssignToChange = (event, newValue) => {
    setFilters((prev) => ({
      ...prev,
      assignedTo: newValue,
    }));
  };

  const handleAssignByChange = (event, newValue) => {
    setFilters((prev) => ({
      ...prev,
      assignedBy: newValue,
    }));
  };

  const handleDateFromChange = (date) => {
    setFilters((prev) => ({
      ...prev,
      dateFrom: date,
    }));
  };

  const handleDateToChange = (date) => {
    setFilters((prev) => ({
      ...prev,
      dateTo: date,
    }));
  };

  const handleAddTask = async () => {
    try {
      let assignedToEmpId, assignedToName, assignedByEmpId, assignedByName;

      switch (newTask.assignedToType) {
        case "self":
          assignedToEmpId = empId;
          assignedToName = "Self";
          assignedByEmpId = empId;
          assignedByName = "Self";
          break;

        case "team":
          // Assign to multiple team members - we'll handle this differently
          assignedToEmpId = "TEAM";
          assignedToName = "Team Members";
          assignedByEmpId = empId;
          assignedByName = "Self";
          break;

        case "other":
          assignedToEmpId = newTask.assignedToEmpId;
          assignedToName = newTask.assignedToName;
          assignedByEmpId = empId;
          assignedByName = "Self";
          break;

        default:
          assignedToEmpId = empId;
          assignedToName = "Self";
          assignedByEmpId = empId;
          assignedByName = "Self";
      }

      const taskPayload = {
        title: newTask.Title,
        description: newTask.Description,
        assignedToEmpId: assignedToEmpId,
        assignedToName: assignedToName,
        assignedByEmpId: assignedByEmpId,
        assignedByName: assignedByName,
        assignedByType: newTask.assignedToType === "team" ? "HOD" : "Self",
        priority: newTask.Priority,
        dueDate: newTask.DueDate,
        status: newTask.Status,
      };

      const response = await axios.post(
        TASKLIST_ROUTES.CREATE_TASK,
        taskPayload,
      );

      if (response.data.success) {
        fetchAllTasks();
        if (isAdmin) {
          fetchAdminTasks();
        }
        setOpenAddDialog(false);
        setNewTask({
          Title: "",
          Description: "",
          Priority: "Medium",
          DueDate: "",
          Status: "Pending",
          assignedToType: "self",
          assignedToEmpId: "",
          assignedToName: "",
          assignedToTeam: "",
        });
        showSnackbar("Task added successfully", "success");
      }
    } catch (err) {
      console.error("Failed to add task:", err);
      showSnackbar("Failed to add task", "error");
    }
  };

  const handleUpdateTask = async () => {
    if (!selectedTask) return;

    try {
      const response = await axios.post(
        TASKLIST_ROUTES.TASK_ACTION,
        {
          taskId: selectedTask.TaskId,
          status: updateData.status,
          remarks: updateData.remarks,
        },
      );

      if (response.data.success) {
        fetchAllTasks();
        if (isAdmin) {
          fetchAdminTasks();
        }
        setOpenUpdateDialog(false);
        setSelectedTask(null);
        setUpdateData({ status: "", remarks: "" });
        showSnackbar("Task updated successfully", "success");
      } else {
        showSnackbar(response.data.message || "Failed to update task", "error");
      }
    } catch (err) {
      console.error("Failed to update task:", err);
      showSnackbar("Failed to update task", "error");
    }
  };

  const showSnackbar = (message, severity) => {
    setSnackbar({ open: true, message, severity });
  };

  const openUpdateModal = (task) => {
    setSelectedTask(task);
    setUpdateData({
      status: task.Status,
      remarks: "",
    });
    setOpenUpdateDialog(true);
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case "Critical":
        return "error";
      case "High":
        return "warning";
      case "Medium":
        return "info";
      case "Low":
        return "success";
      default:
        return "default";
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "Completed":
        return "success";
      case "In Progress":
        return "info";
      case "Pending":
        return "warning";
      case "On Hold":
        return "error";
      default:
        return "default";
    }
  };

  const getTasksForCurrentTab = () => {
    if (currentTab === 0) {
      return personalTasks;
    } else {
      // For admin users (NI003), show admin tasks in team tab
      // For other users, show regular team tasks
      return isAdmin ? adminTasks : teamTasks;
    }
  };

  // Get unique assignees and assigners for filter options
  const getUniqueAssignees = () => {
    const tasks = getTasksForCurrentTab();
    const assignees = [
      ...new Set(tasks.map((task) => task.AssignedToName).filter(Boolean)),
    ];
    return assignees.map((name) => ({ label: name, value: name }));
  };

  const getUniqueAssigners = () => {
    const tasks = getTasksForCurrentTab();
    const assigners = [
      ...new Set(tasks.map((task) => task.AssignedByName).filter(Boolean)),
    ];
    return assigners.map((name) => ({ label: name, value: name }));
  };

  const filterTasksByDate = (task) => {
    if (!filters.dateFrom && !filters.dateTo) return true;

    const taskDate = new Date(task.CreatedDate || task.DueDate);
    if (!taskDate) return true;

    if (filters.dateFrom && filters.dateTo) {
      return taskDate >= filters.dateFrom && taskDate <= filters.dateTo;
    } else if (filters.dateFrom) {
      return taskDate >= filters.dateFrom;
    } else if (filters.dateTo) {
      return taskDate <= filters.dateTo;
    }
    return true;
  };

  const filteredTasks = getTasksForCurrentTab().filter((task) => {
    const matchesStatus =
      filters.status === "" || task.Status === filters.status;
    const matchesPriority =
      filters.priority === "" || task.Priority === filters.priority;
    const matchesAssignBy =
      !filters.assignedBy || task.AssignedByName === filters.assignedBy.value;
    const matchesAssignTo =
      !filters.assignedTo || task.AssignedToName === filters.assignedTo.value;
    const matchesDate = filterTasksByDate(task);

    return (
      matchesStatus &&
      matchesPriority &&
      matchesAssignBy &&
      matchesAssignTo &&
      matchesDate
    );
  });

  const resetFilters = () => {
    setFilters({
      status: "",
      priority: "",
      assignedBy: null,
      assignedTo: null,
      dateFrom: null,
      dateTo: null,
    });
  };

  const formatDate = (dateString) => {
    if (!dateString) return "No due date";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      ...(date.getFullYear() !== new Date().getFullYear() && {
        year: "numeric",
      }),
    });
  };

  const isOverdue = (dueDate) => {
    if (!dueDate) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    return due < today;
  };

  const getTaskStats = (tasks) => {
    return {
      total: tasks.length,
      completed: tasks.filter((t) => t.Status === "Completed").length,
      inProgress: tasks.filter((t) => t.Status === "In Progress").length,
      pending: tasks.filter((t) => t.Status === "Pending").length,
      onHold: tasks.filter((t) => t.Status === "On Hold").length,
      overdue: tasks.filter(
        (t) => isOverdue(t.DueDate) && t.Status !== "Completed",
      ).length,
    };
  };

  const personalStats = getTaskStats(personalTasks);
  const teamStats = getTaskStats(isAdmin ? adminTasks : teamTasks);

  // Professional Task Card Component
  const ProfessionalTaskCard = ({ task, onUpdate }) => {
    const [expanded, setExpanded] = useState(false);
    const overdue = isOverdue(task.DueDate) && task.Status !== "Completed";
    const accentColor =
      task.Status === "Completed"
        ? "#2e7d32"
        : overdue || task.Priority === "Critical"
          ? "#d32f2f"
          : "#1976d2";

    return (
      <TaskCardStyled sx={{ borderLeft: `4px solid ${accentColor}` }}>
        <CardContent sx={{ p: 1.5, "&:last-child": { pb: 1.5 } }}>
          {/* Row 1: Title, Status Chips & Actions */}
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: 1,
              mb: 1,
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1.25,
                flex: 1,
                minWidth: 0,
              }}
            >
              <Avatar
                sx={{
                  width: 34,
                  height: 34,
                  bgcolor: task.Priority === "Critical" ? "#d32f2f" : "#CC7A00",
                  fontSize: "0.9rem",
                  fontWeight: 700,
                  flexShrink: 0,
                }}
              >
                {task.Title?.charAt(0)}
              </Avatar>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                    flexWrap: "wrap",
                  }}
                >
                  <Typography
                    variant="subtitle2"
                    sx={{ fontWeight: 700, lineHeight: 1.25, color: "#0F172A" }}
                  >
                    {task.Title}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ color: "#64748B", fontWeight: 600 }}
                  >
                    #{task.TaskId}
                  </Typography>
                </Box>

                <Box sx={{ display: "flex", gap: 0.75, flexWrap: "wrap", mt: 0.5 }}>
                  <Chip
                    label={task.Priority}
                    color={getPriorityColor(task.Priority)}
                    size="small"
                    sx={{ height: 20, fontSize: "0.7rem", fontWeight: 600 }}
                  />
                  <Chip
                    label={task.Status}
                    color={getStatusColor(task.Status)}
                    size="small"
                    sx={{ height: 20, fontSize: "0.7rem", fontWeight: 600 }}
                  />
                  {overdue && (
                    <Chip
                      icon={<Warning sx={{ fontSize: 12 }} />}
                      label="Overdue"
                      size="small"
                      color="error"
                      sx={{ height: 20, fontSize: "0.7rem", fontWeight: 600 }}
                    />
                  )}
                </Box>
              </Box>
            </Box>

            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, flexShrink: 0 }}>
              <Button
                size="small"
                variant="outlined"
                startIcon={<Update sx={{ fontSize: 15 }} />}
                onClick={() => onUpdate(task)}
                sx={{
                  py: 0.25,
                  px: 1,
                  fontSize: "0.75rem",
                  minWidth: "auto",
                  borderRadius: 1.5,
                  textTransform: "none",
                }}
              >
                Update
              </Button>
              {task.Description && (
                <IconButton
                  size="small"
                  onClick={() => setExpanded(!expanded)}
                  aria-label="Toggle task description"
                >
                  {expanded ? (
                    <KeyboardArrowUp fontSize="small" />
                  ) : (
                    <KeyboardArrowDown fontSize="small" />
                  )}
                </IconButton>
              )}
            </Box>
          </Box>

          {/* Row 2: Compact Metadata Strip */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 1.5,
              px: 1.25,
              py: 0.75,
              bgcolor: "#F8FAFC",
              borderRadius: 1.5,
              border: "1px solid #F1F5F9",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
              <CalendarToday
                sx={{
                  fontSize: 14,
                  color: overdue ? "error.main" : "text.secondary",
                }}
              />
              <Typography
                variant="caption"
                sx={{
                  color: overdue ? "error.main" : "text.primary",
                  fontWeight: overdue ? 600 : 500,
                }}
              >
                Due: {formatDate(task.DueDate)}
              </Typography>
            </Box>

            {task.CreatedDate && (
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                <DateRange sx={{ fontSize: 14, color: "text.secondary" }} />
                <Typography variant="caption" color="text.secondary">
                  Created: {formatDate(task.CreatedDate)}
                </Typography>
              </Box>
            )}

            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
              <Person sx={{ fontSize: 14, color: "text.secondary" }} />
              <Typography variant="caption" color="text.secondary">
                By: <strong>{task.AssignedByName || "Unknown"}</strong>
              </Typography>
            </Box>

            {task.AssignedToName && (
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                <Group sx={{ fontSize: 14, color: "text.secondary" }} />
                <Typography variant="caption" color="text.secondary">
                  To: <strong>{task.AssignedToName}</strong>
                </Typography>
              </Box>
            )}
          </Box>

          {/* Expandable Description */}
          {task.Description && (
            <Collapse in={expanded}>
              <Paper
                variant="outlined"
                sx={{ p: 1.25, mt: 1, bgcolor: "#FAFAFA", borderRadius: 1.5 }}
              >
                <Typography variant="body2" color="text.secondary">
                  {task.Description}
                </Typography>
              </Paper>
            </Collapse>
          )}
        </CardContent>
      </TaskCardStyled>
    );
  };

  // Statistics Cards Component
  const StatisticsCards = ({ stats }) => {
    const statItems = [
      {
        label: "Total Tasks",
        value: stats.total,
        color: "#1976d2",
        icon: <Assignment sx={{ fontSize: 22 }} />,
      },
      {
        label: "Completed",
        value: stats.completed,
        color: "#2e7d32",
        icon: <AssignmentTurnedIn sx={{ fontSize: 22 }} />,
      },
      {
        label: "Pending",
        value: stats.pending,
        color: "#9c27b0",
        icon: <Schedule sx={{ fontSize: 22 }} />,
      },
    ];

    return (
      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        {statItems.map((item) => (
          <Grid item xs={4} sm={4} md={4} key={item.label}>
            <StatsCard>
              <CardContent
                sx={{
                  p: { xs: 1.25, sm: 1.5 },
                  "&:last-child": { pb: { xs: 1.25, sm: 1.5 } },
                  display: "flex",
                  alignItems: "center",
                  gap: { xs: 1, sm: 1.5 },
                }}
              >
                <Box
                  sx={{
                    width: { xs: 34, sm: 40 },
                    height: { xs: 34, sm: 40 },
                    borderRadius: 2,
                    bgcolor: `${item.color}15`,
                    color: item.color,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {item.icon}
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 700, lineHeight: 1.1, color: "#0F172A" }}
                  >
                    {item.value}
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    noWrap
                    display="block"
                  >
                    {item.label}
                  </Typography>
                </Box>
              </CardContent>
            </StatsCard>
          </Grid>
        ))}
      </Grid>
    );
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box
        sx={{
          minHeight: "100vh",
          bgcolor: "#f5f7fa",
        }}
      >
        {/* App Bar for Mobile */}
        {isMobile && (
          <AppBar
            position="sticky"
            color="default"
            elevation={0}
            sx={{
              bgcolor: "white",
              borderBottom: "1px solid",
              borderColor: "divider",
            }}
          >
            <Toolbar sx={{ minHeight: 64 }}>
              <Typography
                variant="h6"
                sx={{ flex: 1, fontWeight: 600, color: "#333" }}
              >
                Task Manager {isAdmin && "(Admin View)"}
              </Typography>
              <Badge badgeContent={filteredTasks.length} color="primary">
                <Assignment />
              </Badge>
            </Toolbar>
          </AppBar>
        )}

        <Container maxWidth="xl" sx={{ py: isMobile ? 1.5 : 2 }}>
          {/* Tabs */}
          <Paper
            elevation={0}
            sx={{
              mb: 2,
              borderRadius: 2.5,
              overflow: "hidden",
              border: "1px solid",
              borderColor: "divider",
            }}
          >
            <Tabs
              value={currentTab}
              onChange={handleTabChange}
              variant={isMobile ? "fullWidth" : "standard"}
              indicatorColor="primary"
              textColor="primary"
              sx={{
                bgcolor: "white",
                "& .MuiTab-root": {
                  py: 1.25,
                  minHeight: 44,
                },
              }}
            >
              <StyledTab
                icon={<Person />}
                iconPosition="start"
                label="My Tasks"
                sx={{ fontSize: isMobile ? "0.85rem" : "0.95rem" }}
              />
              <StyledTab
                icon={<Group />}
                iconPosition="start"
                label={isAdmin ? "Admin Tasks" : "Team Tasks"}
                sx={{ fontSize: isMobile ? "0.85rem" : "0.95rem" }}
              />
            </Tabs>
          </Paper>

          {/* Statistics */}
          <Fade in timeout={500}>
            <Box>
              <StatisticsCards
                stats={currentTab === 0 ? personalStats : teamStats}
                title={
                  currentTab === 0
                    ? "Personal Tasks"
                    : isAdmin
                      ? "Admin Tasks"
                      : "Team Tasks"
                }
              />
            </Box>
          </Fade>

          {/* Header Section */}
          <Paper
            elevation={0}
            sx={{
              p: isMobile ? 1.5 : 2,
              mb: 2,
              borderRadius: 2.5,
              bgcolor: "white",
              border: "1px solid",
              borderColor: "divider",
            }}
          >
            <Box
              sx={{
                display: "flex",
                flexDirection: isMobile ? "column" : "row",
                justifyContent: "space-between",
                alignItems: isMobile ? "stretch" : "center",
                gap: isMobile ? 2 : 0,
              }}
            >
              <Box>
                <Typography
                  variant={isMobile ? "h6" : "h5"}
                  sx={{ fontWeight: 700, color: "#333", mb: 0.5 }}
                >
                  {currentTab === 0
                    ? "My Tasks"
                    : isAdmin
                      ? "Admin Tasks"
                      : "Team Tasks"}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {currentTab === 0
                    ? "Tasks assigned to you"
                    : isAdmin
                      ? "All tasks in the system"
                      : "Tasks assigned to your team members"}
                </Typography>
              </Box>

              {/* Desktop Controls */}
              {!isMobile && (
                <Stack direction="row" spacing={2} alignItems="center">
                  <Button
                    variant="outlined"
                    startIcon={<FilterAlt />}
                    onClick={() => setOpenFilterDrawer(true)}
                  >
                    Filters
                  </Button>
                  <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => setOpenAddDialog(true)}
                    sx={{
                      bgcolor: "#1976d2",
                      "&:hover": { bgcolor: "#1565c0" },
                    }}
                  >
                    Add Task
                  </Button>
                </Stack>
              )}

              {/* Mobile Controls */}
              {isMobile && (
                <Stack direction="row" spacing={1}>
                  <Button
                    variant="outlined"
                    startIcon={<FilterAlt />}
                    onClick={() => setOpenFilterDrawer(true)}
                    fullWidth
                    size="small"
                  >
                    Filter
                  </Button>
                  <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => setOpenAddDialog(true)}
                    fullWidth
                    size="small"
                  >
                    Add
                  </Button>
                </Stack>
              )}
            </Box>

            {/* Active Filters Display */}
            {Object.values(filters).some((f) => f !== "" && f !== null) && (
              <Box
                sx={{
                  mt: 2,
                  pt: 2,
                  borderTop: "1px solid",
                  borderColor: "divider",
                  display: "flex",
                  gap: 1,
                  flexWrap: "wrap",
                }}
              >
                {filters.status && (
                  <Chip
                    label={`Status: ${filters.status}`}
                    size="small"
                    onDelete={() => setFilters({ ...filters, status: "" })}
                    sx={{ height: 28 }}
                  />
                )}
                {filters.priority && (
                  <Chip
                    label={`Priority: ${filters.priority}`}
                    size="small"
                    onDelete={() => setFilters({ ...filters, priority: "" })}
                    sx={{ height: 28 }}
                  />
                )}
                {filters.assignedTo && (
                  <Chip
                    label={`Assigned To: ${filters.assignedTo.label}`}
                    size="small"
                    onDelete={() =>
                      setFilters({ ...filters, assignedTo: null })
                    }
                    sx={{ height: 28 }}
                  />
                )}
                {filters.assignedBy && (
                  <Chip
                    label={`Assigned By: ${filters.assignedBy.label}`}
                    size="small"
                    onDelete={() =>
                      setFilters({ ...filters, assignedBy: null })
                    }
                    sx={{ height: 28 }}
                  />
                )}
                {filters.dateFrom && (
                  <Chip
                    label={`From: ${formatDate(filters.dateFrom)}`}
                    size="small"
                    onDelete={() => setFilters({ ...filters, dateFrom: null })}
                    sx={{ height: 28 }}
                  />
                )}
                {filters.dateTo && (
                  <Chip
                    label={`To: ${formatDate(filters.dateTo)}`}
                    size="small"
                    onDelete={() => setFilters({ ...filters, dateTo: null })}
                    sx={{ height: 28 }}
                  />
                )}
                <Button size="small" onClick={resetFilters} sx={{ ml: "auto" }}>
                  Clear All
                </Button>
              </Box>
            )}
          </Paper>

          {/* Filter Drawer */}
          <Drawer
            anchor={isMobile ? "bottom" : "right"}
            open={openFilterDrawer}
            onClose={() => setOpenFilterDrawer(false)}
            PaperProps={{
              sx: {
                width: isMobile ? "100%" : 400,
                maxHeight: isMobile ? "80vh" : "100%",
                borderTopLeftRadius: isMobile ? 20 : 0,
                borderTopRightRadius: isMobile ? 20 : 0,
              },
            }}
          >
            <Box sx={{ p: 3 }}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  mb: 3,
                }}
              >
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Filter Tasks
                </Typography>
                <IconButton onClick={() => setOpenFilterDrawer(false)}>
                  <Close />
                </IconButton>
              </Box>

              <Stack spacing={2.5}>
                <FormControl fullWidth size="small">
                  <InputLabel>Status</InputLabel>
                  <Select
                    name="status"
                    value={filters.status}
                    onChange={handleFilterChange}
                    label="Status"
                  >
                    <MenuItem value="">All Status</MenuItem>
                    {statusOptions.map((status) => (
                      <MenuItem key={status} value={status}>
                        {status}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl fullWidth size="small">
                  <InputLabel>Priority</InputLabel>
                  <Select
                    name="priority"
                    value={filters.priority}
                    onChange={handleFilterChange}
                    label="Priority"
                  >
                    <MenuItem value="">All Priority</MenuItem>
                    {priorityOptions.map((priority) => (
                      <MenuItem key={priority} value={priority}>
                        {priority}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                {/* Assign To Autocomplete */}
                <Autocomplete
                  fullWidth
                  size="small"
                  options={getUniqueAssignees()}
                  getOptionLabel={(option) => option?.label || ""}
                  value={filters.assignedTo}
                  onChange={handleAssignToChange}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Assigned To"
                      placeholder="Search by name"
                      InputProps={{
                        ...params.InputProps,
                        startAdornment: (
                          <>
                            <InputAdornment position="start">
                              <Search sx={{ fontSize: 18 }} />
                            </InputAdornment>
                            {params.InputProps.startAdornment}
                          </>
                        ),
                      }}
                    />
                  )}
                  renderOption={(props, option) => (
                    <ListItem {...props}>
                      <ListItemText primary={option.label} />
                    </ListItem>
                  )}
                  noOptionsText="No assignees found"
                  isOptionEqualToValue={(option, value) =>
                    option.value === value?.value
                  }
                />

                {/* Assign By Autocomplete */}
                <Autocomplete
                  fullWidth
                  size="small"
                  options={getUniqueAssigners()}
                  getOptionLabel={(option) => option?.label || ""}
                  value={filters.assignedBy}
                  onChange={handleAssignByChange}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Assigned By"
                      placeholder="Search by name"
                      InputProps={{
                        ...params.InputProps,
                        startAdornment: (
                          <>
                            <InputAdornment position="start">
                              <Search sx={{ fontSize: 18 }} />
                            </InputAdornment>
                            {params.InputProps.startAdornment}
                          </>
                        ),
                      }}
                    />
                  )}
                  renderOption={(props, option) => (
                    <ListItem {...props}>
                      <ListItemText primary={option.label} />
                    </ListItem>
                  )}
                  noOptionsText="No assigners found"
                  isOptionEqualToValue={(option, value) =>
                    option.value === value?.value
                  }
                />

                {/* Date Range Filters */}
                <Typography
                  variant="subtitle2"
                  sx={{ mt: 1, color: "text.secondary" }}
                >
                  Date Range
                </Typography>

                <DatePicker
                  label="From Date"
                  value={filters.dateFrom}
                  onChange={handleDateFromChange}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      fullWidth
                      size="small"
                      InputProps={{
                        ...params.InputProps,
                        startAdornment: (
                          <>
                            <InputAdornment position="start">
                              <DateRange sx={{ fontSize: 18 }} />
                            </InputAdornment>
                            {params.InputProps?.startAdornment}
                          </>
                        ),
                      }}
                    />
                  )}
                />

                <DatePicker
                  label="To Date"
                  value={filters.dateTo}
                  onChange={handleDateToChange}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      fullWidth
                      size="small"
                      InputProps={{
                        ...params.InputProps,
                        startAdornment: (
                          <>
                            <InputAdornment position="start">
                              <DateRange sx={{ fontSize: 18 }} />
                            </InputAdornment>
                            {params.InputProps?.startAdornment}
                          </>
                        ),
                      }}
                    />
                  )}
                />

                <Button
                  variant="contained"
                  onClick={() => setOpenFilterDrawer(false)}
                  sx={{ mt: 2 }}
                >
                  Apply Filters
                </Button>

                <Button variant="text" onClick={resetFilters}>
                  Reset Filters
                </Button>
              </Stack>
            </Box>
          </Drawer>

          {/* Tasks List */}
          <Fade in timeout={800}>
            <Box>
              {loading ? (
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    minHeight: 300,
                  }}
                >
                  <CircularProgress />
                </Box>
              ) : filteredTasks.length === 0 ? (
                <Paper
                  sx={{
                    p: 6,
                    textAlign: "center",
                    borderRadius: 4,
                    bgcolor: "white",
                  }}
                >
                  <Assignment sx={{ fontSize: 80, color: "#e0e0e0", mb: 2 }} />
                  <Typography
                    variant="h6"
                    gutterBottom
                    sx={{ fontWeight: 600 }}
                  >
                    No Tasks Found
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 3 }}
                  >
                    {Object.values(filters).some((f) => f !== "" && f !== null)
                      ? "Try adjusting your filters"
                      : currentTab === 0
                        ? "You don't have any tasks yet"
                        : isAdmin
                          ? "No admin tasks available"
                          : "No team tasks available"}
                  </Typography>
                  <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => setOpenAddDialog(true)}
                  >
                    Create New Task
                  </Button>
                </Paper>
              ) : (
                <Grid container spacing={1.5}>
                  {filteredTasks.map((task) => (
                    <Grid item xs={12} md={6} key={task.TaskId}>
                      <Grow in timeout={400}>
                        <Box sx={{ height: "100%" }}>
                          <ProfessionalTaskCard
                            task={task}
                            onUpdate={openUpdateModal}
                          />
                        </Box>
                      </Grow>
                    </Grid>
                  ))}
                </Grid>
              )}
            </Box>
          </Fade>

          {/* Add Task Dialog */}
          <Dialog
            open={openAddDialog}
            onClose={() => setOpenAddDialog(false)}
            maxWidth="md"
            fullWidth
            fullScreen={isMobile}
            PaperProps={{
              sx: {
                borderRadius: isMobile ? 0 : 3,
              },
            }}
          >
            <DialogTitle
              sx={{
                bgcolor: "primary.main",
                color: "white",
                py: 2,
                px: 3,
                fontSize: "1.25rem",
                fontWeight: 600,
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Add />
                Create New Task
              </Box>
            </DialogTitle>

            <DialogContent sx={{ p: 3 }}>
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Task Title"
                    value={newTask.Title}
                    onChange={(e) =>
                      setNewTask({ ...newTask, Title: e.target.value })
                    }
                    required
                    variant="outlined"
                    placeholder="Enter task title"
                    sx={{ mt: 1 }}
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Description"
                    value={newTask.Description}
                    onChange={(e) =>
                      setNewTask({ ...newTask, Description: e.target.value })
                    }
                    multiline
                    rows={3}
                    variant="outlined"
                    placeholder="Enter task description (optional)"
                  />
                </Grid>

                <Grid item xs={12}>
                  <FormControl component="fieldset">
                    <FormLabel component="legend" sx={{ mb: 1 }}>
                      Assign To
                    </FormLabel>
                    <RadioGroup
                      row={!isMobile}
                      value={newTask.assignedToType}
                      onChange={(e) => {
                        setNewTask({
                          ...newTask,
                          assignedToType: e.target.value,
                          assignedToEmpId: "",
                          assignedToName: "",
                        });
                      }}
                    >
                      <FormControlLabel
                        value="self"
                        control={<Radio />}
                        label={
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              gap: 1,
                            }}
                          >
                            <Person fontSize="small" />
                            <Typography>Assign to Self</Typography>
                          </Box>
                        }
                      />
                      <FormControlLabel
                        value="team"
                        control={<Radio />}
                        label={
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              gap: 1,
                            }}
                          >
                            <Group fontSize="small" />
                            <Typography>Assign to Team</Typography>
                          </Box>
                        }
                      />
                      <FormControlLabel
                        value="other"
                        control={<Radio />}
                        label={
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              gap: 1,
                            }}
                          >
                            <PersonAdd fontSize="small" />
                            <Typography>Assign to Specific Person</Typography>
                          </Box>
                        }
                      />
                    </RadioGroup>
                  </FormControl>
                </Grid>

                {newTask.assignedToType === "team" && (
                  <Grid item xs={12}>
                    <Alert severity="info" sx={{ mb: 2 }}>
                      This task will be assigned to all team members
                    </Alert>
                    <Box
                      sx={{
                        maxHeight: 200,
                        overflow: "auto",
                        border: "1px solid",
                        borderColor: "divider",
                        borderRadius: 1,
                        p: 1,
                      }}
                    >
                      <List dense>
                        {teamMembers.map((member) => (
                          <ListItem key={member.EmpId}>
                            <ListItemAvatar>
                              <Avatar sx={{ bgcolor: "#CC7A00" }}>
                                {member.Name?.charAt(0)}
                              </Avatar>
                            </ListItemAvatar>
                            <ListItemText
                              primary={member.Name}
                              secondary={`${member.EmpId} • ${member.Designation || "Team Member"}`}
                            />
                          </ListItem>
                        ))}
                      </List>
                    </Box>
                  </Grid>
                )}

                {newTask.assignedToType === "other" && (
                  <Grid item xs={12}>
                    {loadingEmployees ? (
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "center",
                          py: 2,
                        }}
                      >
                        <CircularProgress size={24} />
                      </Box>
                    ) : (
                      <Autocomplete
                        fullWidth
                        options={employees}
                        getOptionLabel={(option) =>
                          typeof option === "string"
                            ? option
                            : `${option.Name} (${option.EmpId})`
                        }
                        value={
                          employees.find(
                            (emp) => emp.EmpId === newTask.assignedToEmpId,
                          ) || null
                        }
                        onChange={(event, newValue) => {
                          setNewTask({
                            ...newTask,
                            assignedToEmpId: newValue?.EmpId || "",
                            assignedToName: newValue?.Name || "",
                          });
                        }}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label="Select Employee"
                            required
                            placeholder="Search by name or ID"
                            InputProps={{
                              ...params.InputProps,
                              startAdornment: (
                                <>
                                  <InputAdornment position="start">
                                    <Search />
                                  </InputAdornment>
                                  {params.InputProps.startAdornment}
                                </>
                              ),
                            }}
                          />
                        )}
                        renderOption={(props, option) => (
                          <ListItem {...props}>
                            <ListItemAvatar>
                              <Avatar sx={{ bgcolor: "#CC7A00" }}>
                                {option.Name?.charAt(0)}
                              </Avatar>
                            </ListItemAvatar>
                            <ListItemText
                              primary={option.Name}
                              secondary={
                                <>
                                  <Typography component="span" variant="body2">
                                    {option.EmpId}
                                  </Typography>
                                  {option.Designation &&
                                    ` • ${option.Designation}`}
                                </>
                              }
                            />
                          </ListItem>
                        )}
                        loading={loadingEmployees}
                        noOptionsText="No employees found"
                      />
                    )}
                  </Grid>
                )}

                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Priority</InputLabel>
                    <Select
                      value={newTask.Priority}
                      onChange={(e) =>
                        setNewTask({ ...newTask, Priority: e.target.value })
                      }
                      label="Priority"
                    >
                      {priorityOptions.map((priority) => (
                        <MenuItem key={priority} value={priority}>
                          {priority}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Status</InputLabel>
                    <Select
                      value={newTask.Status}
                      onChange={(e) =>
                        setNewTask({ ...newTask, Status: e.target.value })
                      }
                      label="Status"
                    >
                      {statusOptions.map((status) => (
                        <MenuItem key={status} value={status}>
                          {status}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Due Date"
                    type="date"
                    value={newTask.DueDate}
                    onChange={(e) =>
                      setNewTask({ ...newTask, DueDate: e.target.value })
                    }
                    InputLabelProps={{ shrink: true }}
                    inputProps={{
                      min: new Date().toISOString().split("T")[0],
                    }}
                  />
                </Grid>
              </Grid>
            </DialogContent>

            <DialogActions sx={{ p: 3, gap: 1 }}>
              <Button
                onClick={() => setOpenAddDialog(false)}
                variant="outlined"
                fullWidth={isMobile}
              >
                Cancel
              </Button>
              <Button
                onClick={handleAddTask}
                variant="contained"
                disabled={
                  !newTask.Title ||
                  (newTask.assignedToType === "other" &&
                    !newTask.assignedToEmpId)
                }
                fullWidth={isMobile}
                sx={{
                  bgcolor: "#1976d2",
                  "&:hover": { bgcolor: "#1565c0" },
                }}
              >
                Create Task
              </Button>
            </DialogActions>
          </Dialog>

          {/* Update Task Dialog */}
          <Dialog
            open={openUpdateDialog}
            onClose={() => setOpenUpdateDialog(false)}
            maxWidth="sm"
            fullWidth
            fullScreen={isMobile}
            PaperProps={{
              sx: {
                borderRadius: isMobile ? 0 : 3,
              },
            }}
          >
            <DialogTitle
              sx={{
                bgcolor: "#1976d2",
                color: "white",
                py: 2,
                px: 3,
                fontSize: "1.25rem",
                fontWeight: 600,
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Update />
                Update Task Status
              </Box>
            </DialogTitle>

            <DialogContent sx={{ p: 3 }}>
              {selectedTask && (
                <Stack spacing={3}>
                  <Paper
                    variant="outlined"
                    sx={{ p: 2, bgcolor: "#f8f9fa", borderRadius: 2 }}
                  >
                    <Typography
                      variant="subtitle1"
                      sx={{ fontWeight: 600, mb: 1 }}
                    >
                      {selectedTask.Title}
                    </Typography>
                    {selectedTask.Description && (
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ mb: 2 }}
                      >
                        {selectedTask.Description}
                      </Typography>
                    )}
                    <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                      <Chip
                        label={selectedTask.Priority}
                        color={getPriorityColor(selectedTask.Priority)}
                        size="small"
                      />
                      <Chip
                        label={selectedTask.Status}
                        color={getStatusColor(selectedTask.Status)}
                        size="small"
                      />
                      <Chip
                        icon={<CalendarToday />}
                        label={`Due: ${formatDate(selectedTask.DueDate)}`}
                        size="small"
                        variant="outlined"
                      />
                    </Box>
                  </Paper>

                  <FormControl fullWidth>
                    <InputLabel>New Status</InputLabel>
                    <Select
                      value={updateData.status}
                      onChange={(e) =>
                        setUpdateData({ ...updateData, status: e.target.value })
                      }
                      label="New Status"
                    >
                      {statusOptions.map((status) => (
                        <MenuItem key={status} value={status}>
                          {status}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <TextField
                    fullWidth
                    label="Remarks (Optional)"
                    value={updateData.remarks}
                    onChange={(e) =>
                      setUpdateData({ ...updateData, remarks: e.target.value })
                    }
                    multiline
                    rows={3}
                    placeholder="Add any comments about the status update..."
                  />
                </Stack>
              )}
            </DialogContent>

            <DialogActions sx={{ p: 3, gap: 1 }}>
              <Button
                onClick={() => setOpenUpdateDialog(false)}
                variant="outlined"
                fullWidth={isMobile}
              >
                Cancel
              </Button>
              <Button
                onClick={handleUpdateTask}
                variant="contained"
                disabled={!updateData.status}
                fullWidth={isMobile}
                sx={{
                  bgcolor: "#1976d2",
                  "&:hover": { bgcolor: "#1565c0" },
                }}
              >
                Update Status
              </Button>
            </DialogActions>
          </Dialog>

          {/* Snackbar */}
          <Snackbar
            open={snackbar.open}
            autoHideDuration={4000}
            onClose={() => setSnackbar({ ...snackbar, open: false })}
            anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
          >
            <Alert
              onClose={() => setSnackbar({ ...snackbar, open: false })}
              severity={snackbar.severity}
              sx={{ width: "100%" }}
            >
              {snackbar.message}
            </Alert>
          </Snackbar>
        </Container>
      </Box>
    </LocalizationProvider>
  );
}

// Collapse component for expandable content
function Collapse({ in: inProp, children }) {
  return (
    <Box
      sx={{
        display: inProp ? "block" : "none",
        animation: inProp ? "fadeIn 0.3s ease-in" : "none",
        "@keyframes fadeIn": {
          from: { opacity: 0, transform: "translateY(-10px)" },
          to: { opacity: 1, transform: "translateY(0)" },
        },
      }}
    >
      {children}
    </Box>
  );
}

export default AdminTaskList;
