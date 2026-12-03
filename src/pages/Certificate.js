import React, { useState } from 'react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { Box, Button, ButtonGroup, useMediaQuery } from '@mui/material';

import CertificateSelector from '../components/certificate/CertificateSelector';
import CertificateListView from '../components/certificate/CertificateListView';

function Certificate() {
  const isMobile = useMediaQuery('(max-width:600px)');
  const drawerWidth = isMobile ? 0 : 100;

  const [viewMode, setViewMode] = useState('issued'); // 'issued' | 'generate'

  return (
    <Box sx={{ display: 'flex', height: '100vh' }}>
      {/* Sidebar with fixed width */}
      <Box sx={{ width: drawerWidth, flexShrink: 0 }}>
        <Sidebar />
      </Box>

      <Box component="main" className="scrollable-y" sx={{ flexGrow: 1, p: 0, height: '100vh', overflowY: 'auto', bgcolor: '#f8fafc' }}>
        <Navbar />
        <Box sx={{ mt: 0, p: 1 }}>
          {/* Centered & Styled Toggle Buttons */}
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'center',
              mb: 1,
            }}
          >
            <ButtonGroup
              variant="outlined"
              sx={{
                bgcolor: '#fff',
                borderRadius: 2,
                boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
                overflow: 'hidden',
              }}
            >
              <Button
                sx={{
                  px: 3,
                  py: 0.8,
                  borderColor: '#CC7A00',
                  backgroundColor: viewMode === 'issued' ? '#CC7A00' : '#fff',
                  color: viewMode === 'issued' ? '#fff' : '#CC7A00',
                  fontWeight: 700,
                  '&:hover': {
                    borderColor: '#CC7A00',
                    backgroundColor: viewMode === 'issued' ? '#b86a00' : 'rgba(204, 122, 0, 0.08)',
                  },
                }}
                onClick={() => setViewMode('issued')}
              >
                Issued
              </Button>
              <Button
                sx={{
                  px: 3,
                  py: 0.8,
                  borderColor: '#CC7A00',
                  backgroundColor: viewMode === 'generate' ? '#CC7A00' : '#fff',
                  color: viewMode === 'generate' ? '#fff' : '#CC7A00',
                  fontWeight: 700,
                  '&:hover': {
                    borderColor: '#CC7A00',
                    backgroundColor: viewMode === 'generate' ? '#b86a00' : 'rgba(204, 122, 0, 0.08)',
                  },
                }}
                onClick={() => setViewMode('generate')}
              >
                Generate
              </Button>
            </ButtonGroup>
          </Box>

          {/* Conditional Rendering */}
          {viewMode === 'issued' ? <CertificateListView /> : <CertificateSelector />}
        </Box>
      </Box>
    </Box>
  );
}

export default Certificate;
