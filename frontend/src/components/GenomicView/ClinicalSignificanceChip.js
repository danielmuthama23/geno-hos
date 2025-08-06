import React from 'react';
import { Chip } from '@mui/material';

const significanceColors = {
  Pathogenic: 'error',
  'Likely pathogenic': 'warning',
  Benign: 'success',
  'Likely benign': 'info',
  Uncertain: 'default'
};

const ClinicalSignificanceChip = ({ significance }) => {
  return (
    <Chip
      label={significance || 'Unknown'}
      color={significanceColors[significance] || 'default'}
      size="small"
      variant="outlined"
    />
  );
};

export { ClinicalSignificanceChip };

export default ClinicalSignificanceChip;