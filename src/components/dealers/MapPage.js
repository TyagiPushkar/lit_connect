"use client"

import React, { useEffect, useState } from "react"
import {
  TextField,
  Button,
  FormControl,
  Autocomplete,
  Box,
  Typography,
  List,
  ListItem,
  ListItemText,
  Card,
  CardContent,
  CardHeader,
  Grid,
  Chip,
  Avatar,
  Divider,
  Paper,
  IconButton,
  Tooltip,
  useTheme,
  useMediaQuery,
  Alert,
  CircularProgress,
  ListItemAvatar,
  Stack,
} from "@mui/material"
import {
  LocationOn,
  AccessTime,
  DirectionsCar,
  Business,
  Person,
  CalendarToday,
  Timeline,
  MyLocation,
  Route,
  Schedule,
  TrendingUp,
  Refresh,
  Map as MapIcon,
  ListAlt,
  Analytics,
} from "@mui/icons-material"
import { motion } from "framer-motion"
import axios from "axios"
import { useAuth } from "../auth/AuthContext"
import VisitMap from "./VisitMap"
import { ATTENDANCE_ROUTES, EMPLOYEE_ROUTES, VISIT_ROUTES } from "../../routes";

const cardSurfaceSx = {
  borderRadius: 2,
  border: "1px solid rgba(0, 0, 0, 0.06)",
  boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
};

const sectionTitleProps = {
  variant: "h6",
  fontSize: "1.05rem",
  fontWeight: 600,
};

// Compact Stats Card Component
const StatsCard = ({ icon, title, value, subtitle, color, trend }) => {
  const theme = useTheme()

  return (
    <Card
      component={motion.div}
      whileHover={{
        translateY: -2,
        boxShadow: theme.shadows[4],
        transition: { duration: 0.2 },
      }}
      sx={{
        ...cardSurfaceSx,
        height: "100%",
        overflow: "hidden",
        borderLeft: `4px solid ${color}`,
        background: `linear-gradient(135deg, ${color}08 0%, ${color}03 100%)`,
        minHeight: 70,
      }}
    >
      <CardContent sx={{ p: 1.5, "&:last-child": { pb: 1.5 } }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Avatar 
            sx={{ 
              bgcolor: `${color}15`, 
              color: color, 
              width: 40, 
              height: 40,
              fontSize: '1rem'
            }}
          >
            {icon}
          </Avatar>
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography variant="body2" color="text.secondary" noWrap>
              {title}
            </Typography>
            <Typography variant="h6" fontWeight="bold" color={color} noWrap>
              {value}
            </Typography>
            {subtitle && (
              <Typography variant="caption" color="text.secondary" noWrap>
                {subtitle}
              </Typography>
            )}
          </Box>
        </Box>
      </CardContent>
    </Card>
  )
}

// Timeline Item Component
const TimelineItem = ({ visit, index, isFirst, isLast, attendanceData }) => {
  const theme = useTheme()
  const isAttendance = visit.type === "attendance"

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <ListItem
        sx={{
          px: 1,
          py: 1,
          borderLeft: `3px solid ${
            isAttendance
              ? isFirst
                ? theme.palette.success.main
                : theme.palette.error.main
              : theme.palette.primary.main
          }`,
          mb: 1,
          backgroundColor: 'background.paper',
          borderRadius: 1,
          '&:hover': {
            backgroundColor: 'action.hover',
          }
        }}
      >
        <ListItemAvatar sx={{ minWidth: 40 }}>
          <Avatar
            sx={{
              bgcolor: isAttendance
                ? isFirst
                  ? theme.palette.success.main
                  : theme.palette.error.main
                : theme.palette.primary.main,
              width: 32,
              height: 32,
              fontSize: '0.8rem'
            }}
          >
            {isAttendance ? (
              isFirst ? (
                <MyLocation fontSize="small" />
              ) : (
                <Schedule fontSize="small" />
              )
            ) : (
              <Business fontSize="small" />
            )}
          </Avatar>
        </ListItemAvatar>
        <ListItemText
          primary={
            <Typography variant="subtitle2" fontWeight="medium" noWrap>
              {isAttendance
                ? isFirst
                  ? "Check In"
                  : "Check Out"
                : `${visit.CompanyName || "Visit"}`}
            </Typography>
          }
          secondary={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
              <AccessTime fontSize="small" sx={{ fontSize: '0.8rem', color: "text.secondary" }} />
              <Typography variant="caption" color="text.secondary">
                {isAttendance
                  ? isFirst
                    ? attendanceData?.firstIn || "N/A"
                    : attendanceData?.lastOut || "N/A"
                  : new Date(visit.VisitTime).toLocaleTimeString()}
              </Typography>
            </Box>
          }
        />
        <Chip
          label={isAttendance ? (isFirst ? "IN" : "OUT") : `#${index}`}
          size="small"
          color={isAttendance ? (isFirst ? "success" : "error") : "primary"}
          variant="outlined"
          sx={{ height: 24, fontSize: '0.7rem' }}
        />
      </ListItem>
    </motion.div>
  )
}

function MapPage() {
  const [visits, setVisits] = useState([])
  const [attendanceData, setAttendanceData] = useState(null)
  const { user } = useAuth()
  const [mapCenter, setMapCenter] = useState({ lat: 28.6139, lng: 77.209 })
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [markers, setMarkers] = useState([])
  const [employees, setEmployees] = useState([])
  const [selectedEmpId, setSelectedEmpId] = useState(user.role === "HR" ? "" : user.emp_id)
  const [totalDistance, setTotalDistance] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [viewMode, setViewMode] = useState("map")

  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down("md"))

  // Fetch employees for HR role
  useEffect(() => {
    if (user.role === "Admin") {
      const fetchEmployees = async () => {
        try {
          const response = await axios.get(
            `${EMPLOYEE_ROUTES.LIST_EMPLOYEE}?Tenent_Id=${user.tenent_id}`,
          )
          if (response.data.success) {
            setEmployees(response.data.data)
          }
        } catch (error) {
          console.error("Error fetching employee list:", error.message)
        }
      }
      fetchEmployees()
    }
  }, [user.role, user.tenent_id])

  // Update map center and calculate total distance when markers change
  useEffect(() => {
    if (markers.length > 0) {
      const avgLat = markers.reduce((sum, marker) => sum + marker.lat, 0) / markers.length
      const avgLng = markers.reduce((sum, marker) => sum + marker.lng, 0) / markers.length
      setMapCenter({ lat: avgLat, lng: avgLng })

      let totalKm = 0
      for (let i = 1; i < markers.length; i++) {
        const prev = markers[i - 1]
        const curr = markers[i]
        totalKm += calculateDistance(prev.lat, prev.lng, curr.lat, curr.lng)
      }
      setTotalDistance(totalKm.toFixed(2))
    }
  }, [markers])

  // Fetch attendance data for the selected date
  const fetchAttendanceData = async (empId, date) => {
    try {
      const response = await axios.get(
        `${ATTENDANCE_ROUTES.VIEW_ATTENDANCE}?EmpId=${empId}`,
      )
      if (response.data.success && response.data.data.length > 0) {
        const formattedDate = date.toLocaleDateString("en-GB")
        const dayAttendance = response.data.data.find((day) => day.date === formattedDate)
        return dayAttendance || null
      }
      return null
    } catch (error) {
      console.error("Error fetching attendance data:", error)
      return null
    }
  }

  // Fetch visits and attendance data
  const fetchData = async () => {
    if (!selectedEmpId) {
      setError("Please select an employee")
      return
    }

    setLoading(true)
    setError("")

    try {
      const formattedDate = selectedDate.toISOString().substr(0, 10)

      // Fetch visits
      const visitsResponse = await axios.get(
        `${VISIT_ROUTES.VIEW_VISIT}?empId=${selectedEmpId}&date=${formattedDate}`,
      )

      // Fetch attendance data
      const attendance = await fetchAttendanceData(selectedEmpId, selectedDate)
      setAttendanceData(attendance)

      const allMarkers = []
      const combinedTimeline = []

      // Add attendance check-in as first marker if available
      if (attendance && attendance.firstInLocation && attendance.firstInLocation !== "N/A") {
        const [lat, lng] = attendance.firstInLocation.split(",").map(Number)
        if (!isNaN(lat) && !isNaN(lng)) {
          allMarkers.push({
            lat,
            lng,
            label: "IN",
            type: "checkin",
            companyName: "Check In",
            dealerName: "Office Location",
            visitTime: attendance.firstIn,
          })
          combinedTimeline.push({
            type: "attendance",
            isFirst: true,
            time: attendance.firstIn,
          })
        }
      }

      // Add visit markers
      if (visitsResponse.data.success && visitsResponse.data.data.length > 0) {
        const visitData = visitsResponse.data.data
        visitData.forEach((visit, index) => {
          const [lat, lng] = visit.VisitLatLong.split(",").map(Number)
          if (!isNaN(lat) && !isNaN(lng)) {
            allMarkers.push({
              lat,
              lng,
              label: `${index + 1}`,
              type: "visit",
              companyName: visit.CompanyName,
              dealerName: visit.DealerName,
              visitTime: new Date(visit.VisitTime).toLocaleString(),
            })
          }
        })
        setVisits(visitData)
        combinedTimeline.push(...visitData)
      } else {
        setVisits([])
      }

      // Add attendance check-out as last marker if available
      if (attendance && attendance.lastOutLocation && attendance.lastOutLocation !== "N/A") {
        const [lat, lng] = attendance.lastOutLocation.split(",").map(Number)
        if (!isNaN(lat) && !isNaN(lng)) {
          allMarkers.push({
            lat,
            lng,
            label: "OUT",
            type: "checkout",
            companyName: "Check Out",
            dealerName: "Office Location",
            visitTime: attendance.lastOut,
          })
          combinedTimeline.push({
            type: "attendance",
            isFirst: false,
            time: attendance.lastOut,
          })
        }
      }

      setMarkers(allMarkers)
    } catch (err) {
      console.error("Error fetching data:", err)
      setError("Failed to fetch data. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleDateChange = (event) => {
    setSelectedDate(new Date(event.target.value))
  }

  // Function to calculate distance between two lat/lng points
  function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371
    const dLat = ((lat2 - lat1) * Math.PI) / 180
    const dLon = ((lon2 - lon1) * Math.PI) / 180
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  // Calculate working hours
  const calculateWorkingHours = () => {
    if (!attendanceData || !attendanceData.firstIn || !attendanceData.lastOut) return "N/A"
    return attendanceData.workingHours || "N/A"
  }

  // Create timeline data combining attendance and visits
  const createTimelineData = () => {
    const timeline = []

    if (attendanceData && attendanceData.firstIn !== "N/A") {
      timeline.push({
        type: "attendance",
        isFirst: true,
        time: attendanceData.firstIn,
      })
    }

    visits.forEach((visit, index) => {
      timeline.push({
        ...visit,
        type: "visit",
        index: index + 1,
      })
    })

    if (attendanceData && attendanceData.lastOut !== "N/A") {
      timeline.push({
        type: "attendance",
        isFirst: false,
        time: attendanceData.lastOut,
      })
    }

    return timeline
  }

  const timelineData = createTimelineData()

  return (
    <Box
      sx={{
        p: { xs: 1.5, md: 2 },
        bgcolor: "#f8fafc",
        flex: 1,
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        overflow: { xs: "visible", lg: "hidden" },
        boxSizing: "border-box",
      }}
    >
      {/* Header */}
      <Paper
        elevation={0}
        sx={{
          ...cardSurfaceSx,
          p: { xs: 1.5, md: 1.75 },
          mb: 1.5,
          flexShrink: 0,
        }}
      >
        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", md: "row" },
            justifyContent: "space-between",
            alignItems: { xs: "stretch", md: "center" },
            flexWrap: "wrap",
            gap: 1.5,
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 1.5,
              flex: 1,
              minWidth: 0,
            }}
          >
            <Typography
              variant="h5"
              fontWeight="bold"
              color="#8d0638ff"
              sx={{ fontSize: { xs: "1.2rem", md: "1.35rem" }, whiteSpace: "nowrap" }}
            >
              Field Activity Tracker
            </Typography>

            {user.role === "Admin" && (
              <Autocomplete
                size="small"
                options={employees}
                getOptionLabel={(option) => `${option.Name} (${option.EmpId})`}
                value={employees.find((emp) => emp.EmpId === selectedEmpId) || null}
                onChange={(event, newValue) => {
                  setSelectedEmpId(newValue ? newValue.EmpId : "")
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Select Employee"
                    variant="outlined"
                    fullWidth
                  />
                )}
                sx={{ width: { xs: "100%", sm: 220 } }}
              />
            )}

            <TextField
              size="small"
              type="date"
              value={selectedDate.toISOString().substr(0, 10)}
              onChange={handleDateChange}
              variant="outlined"
              sx={{ width: { xs: "100%", sm: 170 } }}
            />

            <Button
              variant="contained"
              onClick={fetchData}
              disabled={loading || !selectedEmpId}
              startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <Analytics />}
              sx={{ height: 40, px: 2.5, whiteSpace: "nowrap", width: { xs: "100%", sm: "auto" } }}
            >
              {loading ? "Loading..." : "Analyze"}
            </Button>
          </Box>

          <Box sx={{ display: "flex", gap: 1, flexShrink: 0 }}>
            <Button
              variant={viewMode === "map" ? "contained" : "outlined"}
              onClick={() => setViewMode("map")}
              startIcon={<MapIcon />}
              sx={{ flex: { xs: 1, md: "none" }, height: 36, px: 2, whiteSpace: "nowrap" }}
            >
              Map
            </Button>
            <Button
              variant={viewMode === "list" ? "contained" : "outlined"}
              onClick={() => setViewMode("list")}
              startIcon={<ListAlt />}
              sx={{ flex: { xs: 1, md: "none" }, height: 36, px: 2, whiteSpace: "nowrap" }}
            >
              List
            </Button>
          </Box>
        </Box>
      </Paper>

      {/* Error Alert */}
      {error && (
        <Alert severity="error" sx={{ mb: 1.5, flexShrink: 0 }} onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      {/* Compact Stats Cards */}
      <Grid container spacing={1.5} sx={{ mb: 1.5, flexShrink: 0 }}>
        <Grid item xs={6} sm={3}>
          <StatsCard
            icon={<Business />}
            title="Total Visits"
            value={visits.length}
            color={theme.palette.primary.main}
          />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatsCard
            icon={<DirectionsCar />}
            title="Distance"
            value={`${totalDistance} km`}
            color={theme.palette.info.main}
          />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatsCard
            icon={<AccessTime />}
            title="Work Hours"
            value={calculateWorkingHours()}
            color={theme.palette.success.main}
          />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatsCard
            icon={<Timeline />}
            title="Activities"
            value={timelineData.length}
            color={theme.palette.warning.main}
          />
        </Grid>
      </Grid>

      {/* Main Content */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", lg: "2fr 1fr" },
          gap: 1.5,
          flex: { lg: 1 },
          minHeight: { lg: 0 },
        }}
      >
        {/* Map/Timeline View */}
        <Box sx={{ height: { lg: "100%" }, minHeight: { lg: 0 }, minWidth: 0 }}>
          <Paper
            elevation={0}
            sx={{
              ...cardSurfaceSx,
              height: { xs: 400, lg: "100%" },
              minHeight: { lg: 0 },
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            {viewMode === "map" ? (
              <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
                <Box sx={{ px: 2, pt: 1.5, pb: 1 }}>
                  <Typography {...sectionTitleProps}>Route Map</Typography>
                </Box>
                <Box sx={{ flex: 1, minHeight: 0, px: 2, pb: 2 }}>
                  <VisitMap markers={markers} mapCenter={mapCenter} />
                </Box>
              </Box>
            ) : (
              <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
                <Box sx={{ px: 2, pt: 1.5, pb: 1 }}>
                  <Typography {...sectionTitleProps}>Activity Timeline</Typography>
                </Box>
                <List sx={{ flex: 1, minHeight: 0, overflow: "auto", p: 1 }}>
                  {timelineData.map((item, index) => (
                    <TimelineItem
                      key={index}
                      visit={item}
                      index={index}
                      isFirst={item.type === "attendance" && item.isFirst}
                      isLast={item.type === "attendance" && !item.isFirst}
                      attendanceData={attendanceData}
                    />
                  ))}
                  {timelineData.length === 0 && (
                    <Box sx={{ textAlign: "center", py: 4 }}>
                      <Typography variant="body1" color="text.secondary">
                        No activities found
                      </Typography>
                    </Box>
                  )}
                </List>
              </Box>
            )}
          </Paper>
        </Box>

        {/* Summary Panel */}
        <Box sx={{ height: { lg: "100%" }, minHeight: { lg: 0 }, minWidth: 0 }}>
          <Stack spacing={1.5} sx={{ height: { lg: "100%" }, minHeight: { lg: 0 } }}>
            {/* Attendance Summary */}
            {attendanceData && (
              <Card elevation={0} sx={{ ...cardSurfaceSx, flexShrink: 0 }}>
                <CardHeader
                  title="Attendance"
                  titleTypographyProps={sectionTitleProps}
                  avatar={
                    <Avatar sx={{ bgcolor: theme.palette.success.main, width: 32, height: 32 }}>
                      <Schedule fontSize="small" />
                    </Avatar>
                  }
                  sx={{ pb: 1 }}
                />
                <CardContent sx={{ pt: 0 }}>
                  <Grid container spacing={1}>
                    <Grid item xs={6}>
                      <Box sx={{ textAlign: "center" }}>
                        <Typography variant="body1" color="success.main" fontWeight="medium">
                          {attendanceData.firstIn || "N/A"}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Check In
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ textAlign: "center" }}>
                        <Typography variant="body1" color="error.main" fontWeight="medium">
                          {attendanceData.lastOut || "N/A"}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Check Out
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            )}

            {/* Visit Details */}
            <Card
              elevation={0}
              sx={{
                ...cardSurfaceSx,
                flex: { lg: 1 },
                minHeight: { lg: 120 },
                display: "flex",
                flexDirection: "column",
              }}
            >
              <CardHeader
                title="Visits"
                titleTypographyProps={sectionTitleProps}
                avatar={
                  <Avatar sx={{ bgcolor: theme.palette.primary.main, width: 32, height: 32 }}>
                    <Business fontSize="small" />
                  </Avatar>
                }
                sx={{ pb: 1 }}
              />
              <List dense sx={{ flex: 1, minHeight: 0, maxHeight: { xs: 200, lg: "none" }, overflow: "auto" }}>
                {visits.map((visit, index) => (
                  <ListItem key={index} sx={{ px: 2, py: 0.5 }}>
                    <ListItemAvatar sx={{ minWidth: 32 }}>
                      <Avatar sx={{ bgcolor: theme.palette.primary.main, width: 24, height: 24, fontSize: '0.8rem' }}>
                        {index + 1}
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={
                        <Typography variant="body2" noWrap>
                          {visit.CompanyName}
                        </Typography>
                      }
                      secondary={
                        <Typography variant="caption" color="text.secondary" noWrap>
                          {new Date(visit.VisitTime).toLocaleTimeString()}
                        </Typography>
                      }
                    />
                  </ListItem>
                ))}
                {visits.length === 0 && (
                  <ListItem>
                    <ListItemText
                      primary="No visits recorded"
                      primaryTypographyProps={{ variant: 'body2', color: 'text.secondary' }}
                    />
                  </ListItem>
                )}
              </List>
            </Card>

            {/* Route Summary */}
            <Card elevation={0} sx={{ ...cardSurfaceSx, flexShrink: 0 }}>
              <CardHeader
                title="Route Summary"
                titleTypographyProps={sectionTitleProps}
                avatar={
                  <Avatar sx={{ bgcolor: theme.palette.info.main, width: 32, height: 32 }}>
                    <Route fontSize="small" />
                  </Avatar>
                }
                sx={{ pb: 1 }}
              />
              <CardContent sx={{ pt: 0 }}>
                <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    Distance:
                  </Typography>
                  <Typography variant="body2" fontWeight="medium">
                    {totalDistance} km
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    Stops:
                  </Typography>
                  <Typography variant="body2" fontWeight="medium">
                    {markers.length}
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    Efficiency:
                  </Typography>
                  <Chip
                    label={visits.length > 3 ? "High" : visits.length > 1 ? "Medium" : "Low"}
                    color={visits.length > 3 ? "success" : visits.length > 1 ? "warning" : "error"}
                    size="small"
                    sx={{ height: 22, fontSize: '0.72rem', fontWeight: 600 }}
                  />
                </Box>
              </CardContent>
            </Card>
          </Stack>
        </Box>
      </Box>
    </Box>
  )
}

export default MapPage