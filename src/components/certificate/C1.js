import React, { useEffect, useRef, useState } from 'react';
import {
  Box, TextField, Typography, Button, Autocomplete, Paper, Grid
} from '@mui/material';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import axios from 'axios';
import logo from "../../assets/images (1).png";
import awardIcon from "../../assets/award.png";
import { CERTIFICATE_ROUTES, STUDENTS_ROUTES } from "../../routes";

function C1() {
  const [formData, setFormData] = useState({
    studentId: '',
    name: '',
    appreciation: '',
    title: 'Certificate of Appreciation',
  });

  const [studentOptions, setStudentOptions] = useState([]);
  const certificateRef = useRef(null);
const [loading, setLoading] = useState(false);

  useEffect(() => {
    axios.get(STUDENTS_ROUTES.GET_STUDENT)
      .then(response => {
        if (response.data.success) {
          const options = response.data.data.map(student => ({
            label: `${student.StudentID} - ${student.CandidateName}`,
            studentId: student.StudentID,
            name: student.CandidateName,
          }));
          setStudentOptions(options);
        }
      })
      .catch(error => {
        console.error('Error fetching student data:', error);
      });
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleStudentSelect = (_, selectedOption) => {
    if (selectedOption) {
      setFormData(prev => ({
        ...prev,
        studentId: selectedOption.studentId,
        name: selectedOption.name,
      }));
    }
  };

  const user = JSON.parse(localStorage.getItem("user") || "{}"); // assumes emp_id is in user object

const generatePDF = async () => {
  if (!formData.studentId || !formData.name || !formData.appreciation || !formData.title) {
    alert("Please fill all fields before generating the certificate.");
    return;
  }

  setLoading(true); // Start loader

  try {
    const input = certificateRef.current;
    const canvas = await html2canvas(input, { scale: 2, useCORS: true });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('landscape', 'pt', 'a4');
    const width = pdf.internal.pageSize.getWidth();
    const height = pdf.internal.pageSize.getHeight();
    pdf.addImage(imgData, 'PNG', 0, 0, width, height);

    const pdfBlob = pdf.output('blob');

    const formDataToUpload = new FormData();
    formDataToUpload.append("StudentId", formData.studentId);
    formDataToUpload.append("Title", formData.title);
    formDataToUpload.append("IssuedBy", user.emp_id || '');
    formDataToUpload.append("certificate", pdfBlob, `${formData.name || 'certificate'}.pdf`);

    const response = await axios.post(
      CERTIFICATE_ROUTES.UPLOAD_CERTIFICATE,
      formDataToUpload,
      { headers: { "Content-Type": "multipart/form-data" } }
    );

    if (response.data.success) {
      alert("Certificate uploaded successfully!");
      setFormData({
        studentId: '',
        name: '',
        appreciation: '',
        title: 'Certificate of Appreciation',
      });
    } else {
      alert("Failed to upload certificate.");
    }
  } catch (err) {
    console.error("Upload error:", err);
    alert("Error uploading certificate.");
  }

  setLoading(false); // Stop loader
};



  const getTodayDate = () => {
    const today = new Date();
    const dd = String(today.getDate()).padStart(2, '0');
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const yyyy = today.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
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
            <Autocomplete
              size="small"
              options={studentOptions}
              onChange={handleStudentSelect}
              renderInput={(params) => <TextField {...params} label="Select Student" fullWidth />}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              size="small"
              fullWidth
              label="Certificate Title"
              name="title"
              value={formData.title}
              onChange={handleChange}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              size="small"
              fullWidth
              label="Position / Appreciation"
              name="appreciation"
              value={formData.appreciation}
              onChange={handleChange}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Button
              variant="contained"
              fullWidth
              startIcon={<PictureAsPdfIcon />}
              onClick={generatePDF}
              disabled={loading}
              sx={{
                height: 40,
                backgroundColor: '#8a4f7d',
                '&:hover': { backgroundColor: '#733f67' },
                color: '#fff',
                textTransform: 'none',
                fontWeight: 600,
                borderRadius: 1.5,
                whiteSpace: 'nowrap',
              }}
            >
              {loading ? 'Uploading...' : 'Generate Certificate PDF'}
            </Button>
          </Grid>
        </Grid>
      </Paper>

      <Box
        ref={certificateRef}
        sx={{
          width: '100%',
          maxWidth: 1000,
          mx: 'auto',
          p: 5,
          background: '#fffdf6',
          border: '8px double #8a4f7d',
         
          textAlign: 'center',
          boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <img src={logo} alt="College Logo" style={{ width: 80, marginBottom: 8 }} />
        <Typography variant="h4" fontWeight="bold" sx={{ color: '#8a4f7d' }}>
          Lakshay Institute Of Technology
        </Typography>
        <Typography variant="h6" sx={{ mb: 2, color: '#444' }}>
          Affiliated To Utkal University
        </Typography>

        <img src={awardIcon} alt="Award" style={{ width: 60, marginTop: 10 }} />
        <Typography variant="h5" sx={{ mt: 1, mb: 2, fontWeight: 'bold', color: '#333' }}>
          {formData.title || 'Certificate Title'}
        </Typography>

        <Typography variant="body1" sx={{ fontSize: '1.2rem', color: '#555' }}>
          This certificate is proudly presented to
        </Typography>
        <Typography variant="h5" sx={{ mt: 1, fontWeight: 'bold', color: '#222' }}>
          {formData.name || 'Student Name'}
        </Typography>

        <Typography variant="body1" sx={{ mt: 2, fontSize: '1.1rem', color: '#555' }}>
          For outstanding performance and achievement in the role of
        </Typography>
        <Typography variant="h6" sx={{ mt: 1, fontWeight: 'bold', color: '#222' }}>
          {formData.appreciation || 'Position / Achievement'}
        </Typography>

        <Typography variant="body2" sx={{ mt: 4, color: '#666' }}>
          Student ID: {formData.studentId || 'XXXX'}
        </Typography>
        <Typography variant="body2" sx={{ mt: 1, color: '#666' }}>
          Date: {getTodayDate()}
        </Typography>
      </Box>
    </Box>
  );
}

export default C1;
