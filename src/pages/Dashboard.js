import React from 'react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { Box, useMediaQuery, Container } from '@mui/material';
import DashboardData from '../components/dashboard/DashboardData';

function Dashboard() {
    const isMobile = useMediaQuery('(max-width:600px)');
    const drawerWidth = isMobile ? 0 : 80;

    return (
        <Box sx={{ display: 'flex', height: '100vh' }}>
            {/* Sidebar with fixed width */}
            <Box sx={{ width: drawerWidth, flexShrink: 0 }}>
                <Sidebar />
            </Box>
           
            <Box
                component="main"
                className="scrollable-y"
                sx={{ flexGrow: 1, p: 0, minWidth: 0, height: '100vh', overflowY: 'auto' }}
            >
                <Navbar />
                <Container maxWidth="xl" disableGutters sx={{ bgcolor: "#EFF6FF", px: { xs: 0.5, sm: 1 } }}>
                    <Box sx={{ mt: 0 }}>
                        <DashboardData />
                    </Box>
                </Container>
            </Box>
        </Box>
    );
}

export default Dashboard;
