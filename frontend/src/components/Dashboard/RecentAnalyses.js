import React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Link,
  Chip
} from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { formatDate } from '../../utils/format';

const RecentAnalyses = ({ analyses }) => {
  return (
    <Paper elevation={3} sx={{ p: 2, mb: 4 }}>
      <Typography variant="h6" gutterBottom>
        Recent Genomic Analyses
      </Typography>
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Patient</TableCell>
              <TableCell>Date</TableCell>
              <TableCell>Platform</TableCell>
              <TableCell>Variants</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {analyses.map((analysis) => (
              <TableRow key={analysis._id}>
                <TableCell>
                  <Link
                    component={RouterLink}
                    to={`/patients/${analysis.patientId._id}`}
                  >
                    {analysis.patientId.firstName} {analysis.patientId.lastName}
                  </Link>
                </TableCell>
                <TableCell>{formatDate(analysis.sequencingDate)}</TableCell>
                <TableCell>{analysis.sequencingPlatform}</TableCell>
                <TableCell>
                  {analysis.processedData?.variants?.length || 0}
                </TableCell>
                <TableCell>
                  <Chip
                    label={
                      analysis.molecularPhenotype ? 'Completed' : 'Processing'
                    }
                    color={analysis.molecularPhenotype ? 'success' : 'warning'}
                    size="small"
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
};

export default RecentAnalyses;