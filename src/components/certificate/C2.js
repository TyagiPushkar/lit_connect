import React, { useRef, useState } from 'react';
import {
  Box,
  TextField,
  Typography,
  Button,
  Paper,
  Grid,
  Divider,
} from '@mui/material';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import backgroundImage from "../../assets/C2.png"; // Use your uploaded path
import logo from "../../assets/images (1).png";

function C2() {
  const [formData, setFormData] = useState({
    studentId: '',
    name: '',
    appreciation: '',
  });
  const [generating, setGenerating] = useState(false);

  const certificateRef = useRef(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const generatePDF = async () => {
    setGenerating(true);
    try {
      const input = certificateRef.current;
      const canvas = await html2canvas(input, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('landscape', 'pt', 'a4');
      const width = pdf.internal.pageSize.getWidth();
      const height = pdf.internal.pageSize.getHeight();
      pdf.addImage(imgData, 'PNG', 0, 0, width, height);
      pdf.save(`${formData.name || 'certificate'}.pdf`);
    } finally {
      setGenerating(false);
    }
  };

  const getTodayDate = () => {
    const today = new Date();
    const dd = String(today.getDate()).padStart(2, '0');
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const yyyy = today.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  };

  const fieldSx = {
    '& .MuiOutlinedInput-root': {
      borderRadius: 1.5,
      backgroundColor: '#fafafa',
      '&:hover fieldset': { borderColor: '#CC7A00' },
      '&.Mui-focused fieldset': { borderColor: '#CC7A00' },
    },
    '& .MuiInputLabel-root.Mui-focused': { color: '#CC7A00' },
  };

  return (
    <Box sx={{ pb: 3 }}>
      <Paper
        elevation={0}
        sx={{
          p: { xs: 1.5, sm: 2 },
          mb: 2,
          borderRadius: 2,
          border: '1px solid #e2e8f0',
          boxShadow: '0 2px 10px rgba(0, 0, 0, 0.04)',
          backgroundColor: '#fff',
        }}
      >
        <Typography variant="subtitle1" fontWeight={700} color="#1e293b" sx={{ mb: 1.25 }}>
          Certificate Details
        </Typography>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              label="Student ID"
              name="studentId"
              placeholder="e.g. STU-1024"
              size="small"
              fullWidth
              value={formData.studentId}
              onChange={handleChange}
              sx={fieldSx}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              label="Student Name"
              name="name"
              placeholder="Enter student name"
              size="small"
              fullWidth
              value={formData.name}
              onChange={handleChange}
              sx={fieldSx}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              label="Position / Appreciation"
              name="appreciation"
              placeholder="e.g. 1st Prize in Coding"
              size="small"
              fullWidth
              value={formData.appreciation}
              onChange={handleChange}
              sx={fieldSx}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Button
              variant="contained"
              fullWidth
              startIcon={<PictureAsPdfIcon />}
              onClick={generatePDF}
              disabled={generating}
              sx={{
                height: 40,
                backgroundColor: '#CC7A00',
                '&:hover': { backgroundColor: '#b36b00' },
                textTransform: 'none',
                fontWeight: 600,
                borderRadius: 1.5,
                whiteSpace: 'nowrap',
              }}
            >
              {generating ? 'Generating...' : 'Generate Certificate PDF'}
            </Button>
          </Grid>
        </Grid>
      </Paper>

      <Box
        ref={certificateRef}
        sx={{
          width: '100%',
          maxWidth: 960,
          minHeight: { xs: 420, sm: 580 },
          mx: 'auto',
          position: 'relative',
          backgroundImage: `url(${backgroundImage})`,
          backgroundSize: '100% 100%',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          px: { xs: 4, sm: 10 },
          py: { xs: 4, sm: 6 },
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          textAlign: 'center',
          boxShadow: '0 8px 28px rgba(0, 0, 0, 0.12)',
          borderRadius: 1,
          backgroundColor: '#fff',
        }}
      >
        <Box sx={{ position: 'relative', zIndex: 2, width: '100%', maxWidth: 680 }}>
          <img src={logo} alt="College Logo" style={{ width: 76, marginBottom: 8 }} />
          <Typography
            variant="h4"
            fontWeight="bold"
            sx={{ color: '#1e293b', fontSize: { xs: '1.4rem', sm: '2rem' } }}
          >
            Lakshay Institute Of Technology
          </Typography>
          <Typography variant="subtitle1" sx={{ color: '#475569', fontWeight: 500 }}>
            Affiliated To Utkal University
          </Typography>

          <Divider sx={{ width: 160, mx: 'auto', my: 2, borderColor: '#CC7A00', borderBottomWidth: 2 }} />

          <Typography
            variant="h5"
            sx={{ mb: 1.5, fontSize: { xs: '1.15rem', sm: '1.5rem' } }}
            fontWeight="bold"
            color="#0f172a"
          >
            Certificate of Appreciation
          </Typography>
          <Typography variant="body1" sx={{ fontSize: { xs: '0.95rem', sm: '1.1rem' }, color: '#475569' }}>
            This certificate is proudly presented to
          </Typography>
          <Typography
            variant="h5"
            fontWeight="bold"
            sx={{ mt: 1, color: '#1a365d', fontSize: { xs: '1.2rem', sm: '1.6rem' } }}
          >
            {formData.name || 'Student Name'}
          </Typography>
          <Typography variant="body1" sx={{ mt: 2, color: '#475569' }}>
            For outstanding performance and achievement in the role of
          </Typography>
          <Typography
            variant="h6"
            fontWeight="bold"
            sx={{ mt: 1, color: '#0f172a', fontSize: { xs: '1rem', sm: '1.25rem' } }}
          >
            {formData.appreciation || 'Position / Achievement'}
          </Typography>

          <Box
            sx={{
              mt: 4,
              pt: 2,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 2,
              maxWidth: 480,
              mx: 'auto',
              color: '#334155',
            }}
          >
            <Typography variant="body2" fontWeight={600}>
              Student ID: {formData.studentId || 'XXXX'}
            </Typography>
            <Typography variant="body2" fontWeight={600}>
              Date: {getTodayDate()}
            </Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

export default C2;
