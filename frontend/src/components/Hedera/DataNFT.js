import React, { useState, useEffect } from 'react';
import {
  Paper,
  Typography,
  Box,
  Button,
  TextField,
  CircularProgress,
  Alert,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { formatHash } from '../../utils/format';

const DataNFT = ({ genomicDataId }) => {
  const [nftStatus, setNftStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [price, setPrice] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    const fetchNFTStatus = async () => {
      try {
        const response = await axios.get(`/api/hedera/nft-status/${genomicDataId}`);
        setNftStatus(response.data);
      } catch (err) {
        console.error('Error fetching NFT status:', err);
      }
    };

    fetchNFTStatus();
  }, [genomicDataId]);

  const mintNFT = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.post('/api/hedera/mint-nft', {
        genomicDataId,
        metadata: {
          description: 'Genomic Data NFT',
          attributes: {
            type: 'genomic',
            patientId: user.patientId
          }
        }
      });
      setNftStatus(response.data);
    } catch (err) {
      console.error('Error minting NFT:', err);
      setError('Failed to mint NFT. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const listForSale = async () => {
    if (!price || isNaN(price)) {
      setError('Please enter a valid price');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await axios.post('/api/hedera/list-nft', {
        genomicDataId,
        price: parseFloat(price)
      });
      setNftStatus(response.data);
      setOpenDialog(false);
    } catch (err) {
      console.error('Error listing NFT:', err);
      setError('Failed to list NFT. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
      <Typography variant="h6" gutterBottom>
        Genomic Data Ownership
      </Typography>
      
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      
      {nftStatus ? (
        <Box>
          <Typography gutterBottom>
            <strong>Token ID:</strong> {formatHash(nftStatus.tokenId)}
          </Typography>
          <Typography gutterBottom>
            <strong>Serial Number:</strong> {nftStatus.serialNumber}
          </Typography>
          
          <Box sx={{ mt: 2 }}>
            {nftStatus.isListed ? (
              <>
                <Chip
                  label="Listed for Sale"
                  color="success"
                  variant="outlined"
                  sx={{ mr: 2 }}
                />
                <Typography component="span">
                  <strong>Price:</strong> {nftStatus.price} ℏ
                </Typography>
              </>
            ) : (
              <>
                <Chip
                  label="Not Listed"
                  color="default"
                  variant="outlined"
                  sx={{ mr: 2 }}
                />
                <Button
                  variant="outlined"
                  onClick={() => setOpenDialog(true)}
                  disabled={loading}
                >
                  List for Sale
                </Button>
              </>
            )}
          </Box>
        </Box>
      ) : (
        <Box textAlign="center">
          <Typography paragraph sx={{ mb: 3 }}>
            Mint your genomic data as an NFT to establish ownership and enable secure sharing with researchers.
          </Typography>
          <Button 
            variant="contained" 
            onClick={mintNFT}
            disabled={loading}
            size="large"
          >
            {loading ? <CircularProgress size={24} /> : 'Mint Genomic Data NFT'}
          </Button>
        </Box>
      )}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)}>
        <DialogTitle>List NFT for Sale</DialogTitle>
        <DialogContent>
          <Typography paragraph>
            Set a price in HBAR for your genomic data NFT. Researchers can purchase access to your anonymized data.
          </Typography>
          <TextField
            label="Price in HBAR"
            type="number"
            fullWidth
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
          <Button 
            onClick={listForSale}
            disabled={loading}
            variant="contained"
          >
            {loading ? <CircularProgress size={24} /> : 'List NFT'}
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};

export default DataNFT;