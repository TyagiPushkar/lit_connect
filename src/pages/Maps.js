import React, { useState } from 'react';
import { Box, useMediaQuery, Button, Stack } from '@mui/material';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import MapPage from "../components/dealers/MapPage";

function Maps() {
  const isMobile = useMediaQuery("(max-width:600px)");
  const drawerWidth = isMobile ? 0 : 100;

  return (
    <Box sx={{ display: "flex", height: "100vh" }}>
      {/* Sidebar */}
      <Box sx={{ width: drawerWidth, flexShrink: 0 }}>
        <Sidebar />
      </Box>

      {/* Main Content */}
      <Box
        component="main"
        className="scrollable-y"
        sx={{
          flexGrow: 1,
          p: 0,
          minWidth: 0,
          height: "100vh",
          display: "flex",
          flexDirection: "column",
          overflowY: { xs: "auto", lg: "hidden" },
        }}
      >
        <Navbar />

        <Box sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          <MapPage />
        </Box>
      </Box>
    </Box>
  );
}

export default Maps;
