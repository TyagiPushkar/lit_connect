import React from 'react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { Box, useMediaQuery } from '@mui/material';
import ViewNews from '../components/news/ViewNews';
import SubjectsList from '../components/subjects/SubjectList';
import AdminTaskList from '../components/task/AdminTaskList';

function AdminTask() {
  const isMobile = useMediaQuery("(max-width:600px)");
  const drawerWidth = isMobile ? 0 : 11;
  return (
    <Box sx={{ display: "flex" }}>
      {/* Sidebar with fixed width */}
      <Box sx={{ width: drawerWidth, flexShrink: 0 }}>
        <Sidebar />
      </Box>
      <Box
        component="main"
        className="scrollable-y"
        sx={{ flexGrow: 1, p: 0, minWidth: 0, height: "100vh", overflowY: "auto" }}
      >
        <Navbar />
        <div style={{ marginTop: "0px", marginLeft: "0px" }}>
          <AdminTaskList/>
        </div>
      </Box>
    </Box>
  );
}

export default AdminTask;
