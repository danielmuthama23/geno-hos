import React from 'react';
import {
  Timeline,
  TimelineItem,
  TimelineSeparator,
  TimelineDot,
  TimelineConnector,
  TimelineContent,
  TimelineOppositeContent,
  Typography
} from '@mui/lab';
import { Paper, Chip } from '@mui/material';
import {
  LocalHospital as DiagnosisIcon,
  Medication as TreatmentIcon,
  Assignment as OutcomeIcon,
  Science as GenomicsIcon
} from '@mui/icons-material';
import { formatDate } from '../../utils/format';

const getTimelineIcon = (category) => {
  switch (category) {
    case 'Diagnosis':
      return <DiagnosisIcon color="primary" />;
    case 'Treatment':
      return <TreatmentIcon color="secondary" />;
    case 'Follow-up':
      return <OutcomeIcon color="success" />;
    case 'Genomics':
      return <GenomicsIcon color="info" />;
    default:
      return <OutcomeIcon />;
  }
};

const PatientTimeline = ({ events, genomicAnalyses }) => {
  const allEvents = [
    ...events.map(e => ({ ...e, type: 'clinical' })),
    ...genomicAnalyses.map(a => ({
      date: a.sequencingDate,
      description: `Genomic analysis completed (${a.sequencingPlatform})`,
      category: 'Genomics',
      type: 'genomic'
    }))
  ].sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <Paper elevation={3} sx={{ p: 3, mb: 4 }}>
      <Typography variant="h6" gutterBottom>
        Patient Timeline
      </Typography>
      <Timeline position="alternate">
        {allEvents.map((event, index) => (
          <TimelineItem key={index}>
            <TimelineOppositeContent sx={{ py: 2 }}>
              <Typography variant="body2" color="textSecondary">
                {formatDate(event.date)}
              </Typography>
            </TimelineOppositeContent>
            <TimelineSeparator>
              <TimelineDot color={event.type === 'genomic' ? 'info' : 'primary'}>
                {getTimelineIcon(event.category)}
              </TimelineDot>
              {index < allEvents.length - 1 && <TimelineConnector />}
            </TimelineSeparator>
            <TimelineContent sx={{ py: 2 }}>
              <Paper elevation={2} sx={{ p: 2 }}>
                <Typography variant="body1">{event.description}</Typography>
                {event.response && (
                  <Chip
                    label={`Response: ${event.response}`}
                    size="small"
                    sx={{ mt: 1 }}
                  />
                )}
              </Paper>
            </TimelineContent>
          </TimelineItem>
        ))}
      </Timeline>
    </Paper>
  );
};

export default PatientTimeline;