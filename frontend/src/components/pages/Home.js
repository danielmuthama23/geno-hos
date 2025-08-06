import React, { useState, useEffect } from 'react';
import { Box, Typography, Container, Grid, Paper, CircularProgress } from '@mui/material';
import OverviewCards from '../Dashboard/OverviewCards';
import RecentAnalyses from '../Dashboard/RecentAnalyses';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext'; 

const Home = () => {
  const { user } = useAuth(); 
  const [stats, setStats] = useState(null);
  const [recentAnalyses, setRecentAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const [statsRes, analysesRes] = await Promise.all([
          axios.get('/api/dashboard/stats'),
          axios.get('/api/genomic-data/recent')
        ]);
        setStats(statsRes.data);
        setRecentAnalyses(analysesRes.data);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="xl">
      <Box sx={{ my: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Welcome back, {user?.firstName || 'User'}
        </Typography>
        <Typography variant="subtitle1" color="textSecondary" gutterBottom>
          GenoHos Dashboard - {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </Typography>

        {stats && <OverviewCards stats={stats} />}

        <Grid container spacing={4}>
          <Grid item xs={12} md={8}>
            <Paper elevation={3} sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Recent Activity
              </Typography>
              <RecentAnalyses analyses={recentAnalyses} />
            </Paper>
          </Grid>
          <Grid item xs={12} md={4}>
            <Paper elevation={3} sx={{ p: 3, height: '100%' }}>
              <Typography variant="h6" gutterBottom>
                Quick Actions
              </Typography>
              {/* Quick action buttons would go here */}
            </Paper>
          </Grid>
        </Grid>
      </Box>
    </Container>
  );
};

export default Home;