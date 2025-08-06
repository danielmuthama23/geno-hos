import React, { useState, useEffect } from 'react';
import {
  Paper,
  Typography,
  Box,
  Button,
  Divider,
  List,
  ListItem,
  ListItemText,
  CircularProgress,
  Avatar
} from '@mui/material';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { formatHash } from '../../utils/format';

const TokenBalance = ({ patientId }) => {
  const [balance, setBalance] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    const fetchBalance = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`/api/hedera/tokens/balance/${patientId}`);
        setBalance(response.data);
      } catch (err) {
        console.error('Error fetching token balance:', err);
        setError('Failed to load token balance');
      } finally {
        setLoading(false);
      }
    };

    fetchBalance();
  }, [patientId]);

  const handleTransfer = async (amount) => {
    try {
      setLoading(true);
      await axios.post('/api/hedera/tokens/transfer', {
        fromPatientId: patientId,
        toPatientId: '0.0.123456', // Example research institution account
        amount
      });
      // Refresh balance after transfer
      const response = await axios.get(`/api/hedera/tokens/balance/${patientId}`);
      setBalance(response.data);
    } catch (err) {
      console.error('Error transferring tokens:', err);
      setError('Transfer failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (loading && !balance) {
    return (
      <Paper elevation={3} sx={{ p: 3, textAlign: 'center' }}>
        <CircularProgress />
      </Paper>
    );
  }

  if (!balance) {
    return (
      <Paper elevation={3} sx={{ p: 3 }}>
        <Typography color="error">Unable to load token balance</Typography>
      </Paper>
    );
  }

  return (
    <Paper elevation={3} sx={{ p: 3 }}>
      <Box display="flex" alignItems="center" sx={{ mb: 2 }}>
        <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
          <AccountBalanceWalletIcon />
        </Avatar>
        <Typography variant="h6">Research Token Balance</Typography>
      </Box>

      {error && (
        <Typography color="error" sx={{ mb: 2 }}>
          {error}
        </Typography>
      )}

      <List>
        <ListItem>
          <ListItemText
            primary="Wallet Address"
            secondary={formatHash(balance.walletId)}
          />
        </ListItem>
        <Divider />
        <ListItem>
          <ListItemText
            primary="HBAR Balance"
            secondary={`${balance.hbarBalance} ℏ`}
          />
        </ListItem>
        <Divider />
        <ListItem>
          <ListItemText
            primary="Research Tokens (GHRT)"
            secondary={balance.tokens ? Object.values(balance.tokens)[0] : '0'}
          />
        </ListItem>
      </List>

      <Divider sx={{ my: 2 }} />

      <Typography variant="subtitle2" gutterBottom>
        Quick Transfer to Research Pool
      </Typography>
      <Box display="flex" gap={1} sx={{ mt: 2 }}>
        {[10, 50, 100].map((amount) => (
          <Button
            key={amount}
            variant="outlined"
            onClick={() => handleTransfer(amount)}
            disabled={loading}
          >
            {loading ? <CircularProgress size={24} /> : `Donate ${amount} GHRT`}
          </Button>
        ))}
      </Box>

      <Typography variant="body2" sx={{ mt: 2, fontStyle: 'italic' }}>
        Contribute tokens to support genomic research. You earn tokens when researchers access your anonymized data.
      </Typography>
    </Paper>
  );
};

export default TokenBalance;