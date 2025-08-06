import React, { useState, useEffect } from 'react';
import {
  Container,
  Box,
  Typography,
  Tabs,
  Tab,
  Paper,
  CircularProgress,
  Grid,
  Button
} from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import PatientHeader from '../PatientView/PatientHeader';
import VariantTable from '../GenomicView/VariantTable';
import PhenotypeSummary from '../GenomicView/PhenotypeSummary';
import GenomicChat from '../ChatInterface/GenomicChat';
import DataNFT from '../Hedera/DataNFT';

function TabPanel(props) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`analysis-tabpanel-${index}`}
      aria-labelledby={`analysis-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

const Analysis = () => {
  const { genomicDataId } = useParams();
  const navigate = useNavigate();
  const [tabValue, setTabValue] = useState(0);
  const [genomicData, setGenomicData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchGenomicData = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`/api/genomic-data/${genomicDataId}`);
        setGenomicData(response.data.genomicData);
      } catch (err) {
        console.error('Error fetching genomic data:', err);
        setError('Failed to load genomic analysis');
      } finally {
        setLoading(false);
      }
    };

    fetchGenomicData();
  }, [genomicDataId]);

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Container maxWidth="xl">
        <Box sx={{ my: 4 }}>
          <Typography color="error">{error}</Typography>
          <Button variant="contained" onClick={() => navigate(-1)} sx={{ mt: 2 }}>
            Back to Patient
          </Button>
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl">
      {genomicData && (
        <>
          <Box sx={{ my: 4 }}>
            <PatientHeader patient={genomicData.patientId} />
            
            <Typography variant="h5" gutterBottom>
              Genomic Analysis: {genomicData.sequencingPlatform}
            </Typography>
            <Typography color="textSecondary" gutterBottom>
              Sequenced on {new Date(genomicData.sequencingDate).toLocaleDateString()}
            </Typography>

            <Paper elevation={3} sx={{ mt: 3 }}>
              <Tabs
                value={tabValue}
                onChange={handleTabChange}
                variant="scrollable"
                scrollButtons="auto"
              >
                <Tab label="Variant Analysis" />
                <Tab label="Molecular Phenotype" />
                <Tab label="Genomic Assistant" />
                <Tab label="Data Ownership" />
              </Tabs>

              <TabPanel value={tabValue} index={0}>
                <VariantTable variants={genomicData.processedData.variants} />
              </TabPanel>

              <TabPanel value={tabValue} index={1}>
                <PhenotypeSummary molecularPhenotype={genomicData.molecularPhenotype} />
              </TabPanel>

              <TabPanel value={tabValue} index={2}>
                <Grid container spacing={3}>
                  <Grid item xs={12} md={8}>
                    <GenomicChat
                      patientId={genomicData.patientId._id}
                      genomicDataId={genomicData._id}
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <Paper elevation={3} sx={{ p: 3, height: '100%' }}>
                      <Typography variant="h6" gutterBottom>
                        Analysis Context
                      </Typography>
                      <Typography paragraph>
                        Ask the Genomic Assistant about:
                      </Typography>
                      <ul>
                        <li>Variant significance</li>
                        <li>Treatment implications</li>
                        <li>Research opportunities</li>
                        <li>Clinical trial matches</li>
                      </ul>
                    </Paper>
                  </Grid>
                </Grid>
              </TabPanel>

              <TabPanel value={tabValue} index={3}>
                <Grid container spacing={3}>
                  <Grid item xs={12} md={6}>
                    <DataNFT genomicDataId={genomicData._id} />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Paper elevation={3} sx={{ p: 3, height: '100%' }}>
                      <Typography variant="h6" gutterBottom>
                        Data Sharing Benefits
                      </Typography>
                      <Typography paragraph>
                        By minting your genomic data as an NFT, you:
                      </Typography>
                      <ul>
                        <li>Maintain ownership of your data</li>
                        <li>Earn tokens when researchers access it</li>
                        <li>Contribute to medical breakthroughs</li>
                        <li>Enable precision medicine research</li>
                      </ul>
                    </Paper>
                  </Grid>
                </Grid>
              </TabPanel>
            </Paper>
          </Box>
        </>
      )}
    </Container>
  );
};

export default Analysis;