import React, { useState } from 'react';
import {
    Box,
    Button,
    MenuItem,
    Select,
    InputLabel,
    FormControl,
    Typography,
    Grid,
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DownloadIcon from '@mui/icons-material/Download';
import * as XLSX from 'xlsx';
import Swal from 'sweetalert2';
// import ListInternalExam from './ListInternalExam';
import ListSkillsGrade from './ListSkillsGrade';
import { REPORT_ROUTES } from "../../routes";
import { formatSubjectLabel, useReportOptions, useReportSubjects } from "./useReportOptions";

function Skills() {
    const [course, setCourse] = useState('');
    const [sem, setSem] = useState('');
    const [subject, setSubject] = useState('');
    const [file, setFile] = useState(null);
    const { courses, semesters } = useReportOptions(course);
    const { subjectsList, setSubjectsList } = useReportSubjects(course, sem, {
        onNoSubjects: (message) =>
            Swal.fire({
                icon: 'info',
                title: message || 'No subjects found.',
            }),
        onError: () =>
            Swal.fire({
                icon: 'error',
                title: 'Failed to fetch subjects.',
            }),
    });

    const handleDownloadSample = () => {
        const sampleData = [
            ['StudId', 'Grade'],
            ['1001', 'C'],
            ['1002', 'B'],
            ['1003', 'A'],
        ];
        const worksheet = XLSX.utils.aoa_to_sheet(sampleData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Sample');
        XLSX.writeFile(workbook, 'SkillsGrade.xlsx');
    };

    const handleFileChange = (e) => {
        setFile(e.target.files[0]);
    };

    const handleUpload = async () => {
        if (!course || !sem || !subject || !file) {
            Swal.fire({
                icon: 'warning',
                title: 'All fields are required!',
                showConfirmButton: true,
            });
            return;
        }

        const formData = new FormData();
        formData.append('Course', course);
        formData.append('Sem', sem);
        formData.append('Subject', subject);
        formData.append('file', file);

        try {
            const res = await fetch(REPORT_ROUTES.ADD_SKILLS_GRADE, {
                method: 'POST',
                body: formData,
            });

            const result = await res.json();

            if (result.success) {
                Swal.fire({
                    icon: 'success',
                    title: result.message,
                    showConfirmButton: true,
                });

                setCourse('');
                setSem('');
                setSubject('');
                setFile(null);
                setSubjectsList([]);
            } else {
                Swal.fire({
                    icon: 'error',
                    title: result.message || 'Upload failed',
                    showConfirmButton: true,
                });
            }

        } catch (err) {
            Swal.fire({
                icon: 'error',
                title: 'Network or server error.',
                showConfirmButton: true,
            });
        }
    };

    return (
        <Box sx={{ p: 0 }}>
            <Grid container spacing={5} alignItems="center">
                <Grid item>
                    <FormControl size="small" sx={{ minWidth: 180 }}>
                        <InputLabel>Course</InputLabel>
                        <Select
                            value={course}
                            label="Course"
                            onChange={(e) => {
                                setCourse(e.target.value);
                                setSem('');
                                setSubject('');
                            }}
                        >
<<<<<<< HEAD
                            <MenuItem value="BSc. DS">BSc. DS</MenuItem>
                            <MenuItem value="BSc. CS(H)">BSc. CS(H)</MenuItem>
                            <MenuItem value="BSc. ITM(H)">BSc. ITM(H)</MenuItem>
                            <MenuItem value="BCA">BCA</MenuItem>
                                <MenuItem value="+2">+2</MenuItem>
=======
                            {courses.map((c) => (
                                <MenuItem key={c} value={c}>{c}</MenuItem>
                            ))}
>>>>>>> 82e19f6 (changes token)
                        </Select>
                    </FormControl>
                </Grid>

                <Grid item>
                    <FormControl size="small" sx={{ minWidth: 120 }}>
                        <InputLabel>Semester</InputLabel>
                        <Select
                            value={sem}
                            label="Semester"
                            onChange={(e) => {
                                setSem(e.target.value);
                                setSubject('');
                            }}
                        >
                            {semesters.map((num) => (
                                <MenuItem key={num} value={num}>{num}</MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                </Grid>

                <Grid item>
                    <FormControl size="small" sx={{ minWidth: 200 }}>
                        <InputLabel>Subject</InputLabel>
                        <Select
                            value={subject}
                            label="Subject"
                            onChange={(e) => setSubject(e.target.value)}
                            disabled={subjectsList.length === 0}
                        >
                            {subjectsList.map((subj, index) => (
                                <MenuItem key={index} value={subj.Subject}>
                                    {formatSubjectLabel(subj.Subject, subj.SubjectCode)}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                </Grid>

                <Grid item>
                    <Button
                        size="small"
                        variant="outlined"
                        startIcon={<DownloadIcon />}
                        onClick={handleDownloadSample}
                    >
                        Download Sample
                    </Button>
                </Grid>

                <Grid item>
                    <Button
                        size="small"
                        variant="contained"
                        component="label"
                        startIcon={<CloudUploadIcon />}
                        sx={{ backgroundColor: "#CC7A00", '&:hover': { backgroundColor: "#b36600" } }}
                    >
                        Upload Excel
                        <input
                            type="file"
                            accept=".xlsx, .xls"
                            hidden
                            onChange={handleFileChange}
                        />
                    </Button>
                </Grid>

                <Grid item>
                    <Button
                        size="small"
                        variant="contained"
                        disabled={!file || !course || !sem || !subject}
                        onClick={handleUpload}
                        sx={{ backgroundColor: "#CC7A00", '&:hover': { backgroundColor: "#b36600" } }}
                    >
                        Submit
                    </Button>
                </Grid>

                {file && (
                    <Grid item>
                        <Typography variant="caption" color="text.secondary">
                            {file.name}
                        </Typography>
                    </Grid>
                )}
            </Grid>

            <Box mt={2}>
                <ListSkillsGrade />
            </Box>
        </Box>
    );
}

export default Skills;
