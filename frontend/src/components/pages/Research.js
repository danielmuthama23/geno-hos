import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext'; 
import {
  Container,
  Box,
  Typography,
  Paper,
  Grid,
  Card,
  CardContent,
  CardActionArea,
  Chip,
  TextField,
  Button,
  CircularProgress,
  Tabs,
  Tab
} from '@mui/material';
import { Link } from 'react-router-dom';
import axios from 'axios';

function TabPanel(props) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`research-tabpanel-${index}`}
      aria-labelledby={`research-tab-${index}`}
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

const Research = () => {
  const [tabValue, setTabValue] = useState(0);
  const [researchData, setResearchData] = useState({
    variants: [],
    drugs: [],
    trials: []
  });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    const fetchResearchData = async () => {
      try {
        setLoading(true);
        const [variantsRes, drugsRes, trialsRes] = await Promise.all([
          axios.get('/api/research/variants'),
          axios.get('/api/research/drugs'),
          axios.get('/api/research/trials')
        ]);
        setResearchData({
          variants: variantsRes.data,
          drugs: drugsRes.data,
          trials: trialsRes.data
        });
      } catch (error) {
        console.error('Error fetching research data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchResearchData();
  }, []);

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const filteredVariants = researchData.variants.filter(variant =>
    variant.gene.toLowerCase().includes(searchTerm.toLowerCase()) ||
    variant.clinicalSignificance.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredDrugs = researchData.drugs.filter(drug =>
    drug.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    drug.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredTrials = researchData.trials.filter(trial =>
    trial.condition.toLowerCase().includes(searchTerm.toLowerCase()) ||
    trial.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Container maxWidth="xl">
      <Box sx={{ my: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Research Portal
        </Typography>
        <Typography variant="subtitle1" color="textSecondary" gutterBottom>
          Explore genomic discoveries and therapeutic opportunities
        </Typography>

        <Paper elevation={3} sx={{ mt: 3 }}>
          <Tabs
            value={tabValue}
            onChange={handleTabChange}
            variant="scrollable"
            scrollButtons="auto"
          >
            <Tab label="Novel Variants" />
            <Tab label="Targeted Therapies" />
            <Tab label="Clinical Trials" />
          </Tabs>

          <Box sx={{ p: 2 }}>
            <TextField
              fullWidth
              variant="outlined"
              placeholder={`Search ${tabValue === 0 ? 'variants' : tabValue === 1 ? 'drugs' : 'trials'}...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              sx={{ mb: 2 }}
            />
          </Box>

          <TabPanel value={tabValue} index={0}>
            {loading ? (
              <Box display="flex" justifyContent="center">
                <CircularProgress />
              </Box>
            ) : (
              <Grid container spacing={3}>
                {filteredVariants.slice(0, 12).map((variant) => (
                  <Grid item xs={12} sm={6} md={4} key={variant._id}>
                    <Card elevation={2}>
                      <CardActionArea component={Link} to={`/variants/${variant._id}`}>
                        <CardContent>
                          <Typography variant="h6" component="div">
                            {variant.gene}: {variant.proteinChange || variant.variantType}
                          </Typography>
                          <Chip
                            label={variant.clinicalSignificance}
                            size="small"
                            sx={{
                              mt: 1,
                              backgroundColor:
                                variant.clinicalSignificance === 'Pathogenic'
                                  ? '#ffebee'
                                  : variant.clinicalSignificance === 'Likely pathogenic'
                                  ? '#fff8e1'
                                  : '#e8f5e9',
                              color: '#000'
                            }}
                          />
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                            {variant.therapeuticImplications?.length || 0} therapeutic implications
                          </Typography>
                        </CardContent>
                      </CardActionArea>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </TabPanel>

          <TabPanel value={tabValue} index={1}>
            {loading ? (
              <Box display="flex" justifyContent="center">
                <CircularProgress />
              </Box>
            ) : (
              <Grid container spacing={3}>
                {filteredDrugs.slice(0, 12).map((drug) => (
                  <Grid item xs={12} sm={6} md={4} key={drug._id}>
                    <Card elevation={2}>
                      <CardActionArea component={Link} to={`/drugs/${drug._id}`}>
                        <CardContent>
                          <Typography variant="h6" component="div">
                            {drug.name}
                          </Typography>
                          <Chip
                            label={drug.type}
                            size="small"
                            sx={{ mt: 1 }}
                          />
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                            Targets: {drug.biomarkers.slice(0, 3).join(', ')}
                            {drug.biomarkers.length > 3 ? '...' : ''}
                          </Typography>
                        </CardContent>
                      </CardActionArea>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </TabPanel>

          <TabPanel value={tabValue} index={2}>
            {loading ? (
              <Box display="flex" justifyContent="center">
                <CircularProgress />
              </Box>
            ) : (
              <Grid container spacing={3}>
                {filteredTrials.slice(0, 12).map((trial) => (
                  <Grid item xs={12} sm={6} md={4} key={trial._id}>
                    <Card elevation={2}>
                      <CardActionArea component={Link} to={`/trials/${trial._id}`}>
                        <CardContent>
                          <Typography variant="h6" component="div">
                            {trial.title}
                          </Typography>
                          <Typography variant="subtitle2" color="primary" sx={{ mt: 1 }}>
                            {trial.condition}
                          </Typography>
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                            Phase {trial.phase} • {trial.status}
                          </Typography>
                          {trial.genomicRequirements && (
                            <Box sx={{ mt: 1 }}>
                              {trial.genomicRequirements.slice(0, 2).map((req, i) => (
                                <Chip
                                  key={i}
                                  label={req}
                                  size="small"
                                  sx={{ mr: 1, mb: 1 }}
                                />
                              ))}
                              {trial.genomicRequirements.length > 2 && (
                                <Chip label="..." size="small" />
                              )}
                            </Box>
                          )}
                        </CardContent>
                      </CardActionArea>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </TabPanel>
        </Paper>

        {user?.role === 'researcher' && (
          <Box sx={{ mt: 3, textAlign: 'center' }}>
            <Button
              variant="contained"
              color="primary"
              size="large"
              component={Link}
              to="/research/request"
            >
              Request Data Access
            </Button>
          </Box>
        )}
      </Box>
    </Container>
  );
};

export default Research;