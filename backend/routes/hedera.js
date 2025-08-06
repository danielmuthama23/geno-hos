const express = require('express');
const router = express.Router();
const {
  mintDataNFT,
  listNFTForSale,
  getTokenBalance,
  transferResearchTokens
} = require('../controllers/hederaController');
const auth = require('../middleware/auth');

// NFT Routes
router.post('/nft/mint', auth, mintDataNFT);
router.post('/nft/list', auth, listNFTForSale);

// Token Routes
router.get('/tokens/balance/:patientId', auth, getTokenBalance);
router.post('/tokens/transfer', auth, transferResearchTokens);

module.exports = router;