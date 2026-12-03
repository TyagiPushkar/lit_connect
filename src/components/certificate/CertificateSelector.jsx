import React, { useState } from "react";
import {
  Box,
  Typography,
  Grid,
  Card,
  CardMedia,
  CardActionArea,
  Button,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";


import cert1 from "./assets/C1.png";
import cert2 from "./assets/C2.png";
import C1 from "./C1";
import C2 from "./C2";


const templates = [
  { id: 1, image: cert1, label: "Standard Certificate" },

  { id: 2, image: cert2, label: "Blue Certificate" },
];

const CertificateSelector = () => {
  const [selected, setSelected] = useState(null);

  const renderCertificate = () => {
    switch (selected) {
      case 1:
        return <C1 />;
        case 2:
            return <C2/>
      default:
        return null;
    }
  };

  if (selected) {
    return (
      <Box sx={{ width: "100%" }}>
        <Box sx={{ mb: 1 }}>
          <Button
            startIcon={<ArrowBackIcon />}
            variant="outlined"
            size="small"
            onClick={() => setSelected(null)}
            sx={{
              color: "#CC7A00",
              borderColor: "#CC7A00",
              textTransform: "none",
              fontWeight: 600,
              "&:hover": {
                borderColor: "#b86a00",
                backgroundColor: "rgba(204, 122, 0, 0.08)",
              },
            }}
          >
            Back to Templates
          </Button>
        </Box>
        {renderCertificate()}
      </Box>
    );
  }

  return (
    <Box sx={{ p: 0.5 }}>
      <Typography variant="h5" fontWeight={700} color="#CC7A00" gutterBottom>
        Select Certificate Design
      </Typography>
      <Grid container spacing={3}>
        {templates.map((tpl) => (
          <Grid item xs={12} sm={6} md={3} key={tpl.id}>
            <Card
              sx={{
                borderRadius: 2,
                boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
                transition: "transform 0.2s, box-shadow 0.2s",
                "&:hover": {
                  transform: "translateY(-2px)",
                  boxShadow: "0 6px 18px rgba(0,0,0,0.12)",
                },
              }}
            >
              <CardActionArea onClick={() => setSelected(tpl.id)}>
                <CardMedia
                  component="img"
                  height="180"
                  image={tpl.image}
                  alt={`Certificate ${tpl.id}`}
                />
                <Box sx={{ textAlign: "center", p: 1.5 }}>
                  <Typography variant="subtitle1" fontWeight={600}>
                    {tpl.label}
                  </Typography>
                </Box>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

export default CertificateSelector;
