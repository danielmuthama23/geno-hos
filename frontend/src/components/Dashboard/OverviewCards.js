import React from 'react';
import { Card, CardContent, Typography, Grid, Box } from '@mui/material';
import { styled } from '@mui/material/styles';
import {
  People as PeopleIcon,
  Science as ScienceIcon,
  Biotech as BiotechIcon,
  AccountBalanceWallet as WalletIcon
} from '@mui/icons-material';

const StyledCard = styled(Card)(({ theme }) => ({
  minHeight: '150px',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  transition: 'transform 0.3s',
  '&:hover': {
    transform: 'scale(1.03)'
  }
}));

const OverviewCards = ({ stats }) => {
  const cards = [
    {
      title: 'Total Patients',
      value: stats.patientCount,
      icon: <PeopleIcon fontSize="large" />,
      color: '#4e79a7'
    },
    {
      title: 'Genomic Analyses',
      value: stats.analysisCount,
      icon: <ScienceIcon fontSize="large" />,
      color: '#f28e2b'
    },
    {
      title: 'Novel Variants',
      value: stats.novelVariants,
      icon: <BiotechIcon fontSize="large" />,
      color: '#e15759'
    },
    {
      title: 'Research Tokens',
      value: stats.totalTokens,
      icon: <WalletIcon fontSize="large" />,
      color: '#76b7b2'
    }
  ];

  return (
    <Grid container spacing={3} sx={{ mb: 4 }}>
      {cards.map((card, index) => (
        <Grid item xs={12} sm={6} md={3} key={index}>
          <StyledCard>
            <CardContent>
              <Box display="flex" justifyContent="space-between">
                <div>
                  <Typography variant="h6" color="textSecondary">
                    {card.title}
                  </Typography>
                  <Typography variant="h4" component="div">
                    {card.value}
                  </Typography>
                </div>
                <Box
                  sx={{
                    color: card.color,
                    backgroundColor: `${card.color}20`,
                    borderRadius: '50%',
                    width: '60px',
                    height: '60px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  {card.icon}
                </Box>
              </Box>
            </CardContent>
          </StyledCard>
        </Grid>
      ))}
    </Grid>
  );
};

export default OverviewCards;