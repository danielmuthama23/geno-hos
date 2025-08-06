import React from 'react';
import { Box, Typography, Chip, Divider, Avatar } from '@mui/material';
import { calculateAge, formatDate } from '../../utils/format';

const PatientHeader = ({ patient }) => {
  return (
    <Box sx={{ mb: 4 }}>
      <Box display="flex" alignItems="center" sx={{ mb: 2 }}>
        <Avatar
          sx={{
            width: 80,
            height: 80,
            mr: 3,
            bgcolor: 'primary.main',
            fontSize: '2rem'
          }}
        >
          {patient.firstName.charAt(0)}
          {patient.lastName.charAt(0)}
        </Avatar>
        <div>
          <Typography variant="h4" component="h1">
            {patient.firstName} {patient.lastName}
          </Typography>
          <Typography variant="subtitle1" color="textSecondary">
            {calculateAge(patient.dateOfBirth)} years • {patient.sex}
          </Typography>
        </div>
      </Box>

      <Divider sx={{ my: 2 }} />

      <Box display="flex" flexWrap="wrap" gap={2}>
        <Chip
          label={`Diagnosis: ${patient.primaryDiagnosis}`}
          color="primary"
          variant="outlined"
        />
        <Chip
          label={`Stage: ${patient.stageAtDiagnosis}`}
          color="secondary"
          variant="outlined"
        />
        <Chip
          label={`Diagnosis Date: ${formatDate(patient.diagnosisDate)}`}
          variant="outlined"
        />
        <Chip
          label={`Wallet: ${patient.walletId?.slice(0, 8)}...`}
          variant="outlined"
        />
      </Box>
    </Box>
  );
};

export default PatientHeader;