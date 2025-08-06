import React from 'react';
import {
  Paper,
  Typography,
  Grid,
  Box,
  LinearProgress,
  Chip,
  Divider,
  Tooltip
} from '@mui/material';
import { Info as InfoIcon } from '@mui/icons-material';

const PathwayCard = ({ pathway }) => {
  return (
    <Paper elevation={2} sx={{ p: 2, height: '100%' }}>
      <Box display="flex" justifyContent="space-between">
        <Typography variant="subtitle1">{pathway.pathway}</Typography>
        <Chip
          label={`${(pathway.activationScore * 100).toFixed(0)}%`}
          size="small"
          color={
            pathway.activationScore > 0.7
              ? 'error'
              : pathway.activationScore > 0.4
              ? 'warning'
              : 'success'
          }
        />
      </Box>
      <LinearProgress
        variant="determinate"
        value={pathway.activationScore * 100}
        sx={{ height: 8, mt: 1, mb: 2 }}
        color={
          pathway.activationScore > 0.7
            ? 'error'
            : pathway.activationScore > 0.4
            ? 'warning'
            : 'success'
        }
      />
      <Typography variant="body2" color="textSecondary">
        Involved Genes: {pathway.involvedGenes.join(', ')}
      </Typography>
    </Paper>
  );
};

const DrugResponseCard = ({ response }) => {
  const getColor = () => {
    switch (response.predictedResponse) {
      case 'Sensitive':
        return 'success';
      case 'Resistant':
        return 'error';
      case 'Intermediate':
        return 'warning';
      default:
        return 'default';
    }
  };

  return (
    <Paper elevation={2} sx={{ p: 2, height: '100%' }}>
      <Box display="flex" justifyContent="space-between">
        <Typography variant="subtitle1">{response.drug}</Typography>
        <Chip
          label={response.predictedResponse}
          color={getColor()}
          size="small"
        />
      </Box>
      <Typography variant="body2" sx={{ mt: 1 }}>
        Confidence: {(response.confidence * 100).toFixed(0)}%
      </Typography>
      {response.biomarkers.length > 0 && (
        <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
          Biomarkers: {response.biomarkers.join(', ')}
        </Typography>
      )}
    </Paper>
  );
};

const PhenotypeSummary = ({ molecularPhenotype }) => {
  return (
    <Paper elevation={3} sx={{ p: 3, mb: 4 }}>
      <Box display="flex" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="h6" component="h2">
          Molecular Phenotype Summary
        </Typography>
        <Tooltip title="Predicted molecular characteristics based on genomic analysis">
          <InfoIcon color="action" sx={{ ml: 1 }} />
        </Tooltip>
      </Box>

      <Typography variant="subtitle1" gutterBottom>
        Pathway Activations
      </Typography>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {molecularPhenotype.pathwayActivations
          .sort((a, b) => b.activationScore - a.activationScore)
          .slice(0, 4)
          .map((pathway, index) => (
            <Grid item xs={12} sm={6} md={3} key={index}>
              <PathwayCard pathway={pathway} />
            </Grid>
          ))}
      </Grid>

      <Divider sx={{ my: 2 }} />

      <Typography variant="subtitle1" gutterBottom>
        Drug Response Predictions
      </Typography>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {molecularPhenotype.drugResponses
          .sort((a, b) => b.confidence - a.confidence)
          .slice(0, 4)
          .map((response, index) => (
            <Grid item xs={12} sm={6} md={3} key={index}>
              <DrugResponseCard response={response} />
            </Grid>
          ))}
      </Grid>

      <Divider sx={{ my: 2 }} />

      <Typography variant="subtitle1" gutterBottom>
        Disease Risks
      </Typography>
      <Box display="flex" flexWrap="wrap" gap={1}>
        {molecularPhenotype.diseaseRisks
          .sort((a, b) => b.riskScore - a.riskScore)
          .slice(0, 6)
          .map((risk, index) => (
            <Chip
              key={index}
              label={`${risk.condition} (${(risk.riskScore * 100).toFixed(0)}%)`}
              color={
                risk.riskScore > 0.7 ? 'error' : risk.riskScore > 0.4 ? 'warning' : 'default'
              }
              variant="outlined"
            />
          ))}
      </Box>
    </Paper>
  );
};

export default PhenotypeSummary;