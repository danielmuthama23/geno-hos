const { Client, TokenCreateTransaction, TokenAssociateTransaction, TokenMintTransaction, TransferTransaction, AccountBalanceQuery, PrivateKey } = require("@hashgraph/sdk");
const Patient = require('../models/Patient');
const GenomicData = require('../models/GenomicData');
const { getHederaClient } = require('../config/hedera');

exports.mintDataNFT = async (req, res) => {
  try {
    const { genomicDataId, metadata } = req.body;
    
    const genomicData = await GenomicData.findById(genomicDataId);
    if (!genomicData) {
      return res.status(404).json({ error: 'Genomic data not found' });
    }

    const client = getHederaClient();
    
    // Create NFT token
    const nftCreateTx = await new TokenCreateTransaction()
      .setTokenName("Genomic Data NFT")
      .setTokenSymbol("GDNFT")
      .setTokenType("NON_FUNGIBLE_UNIQUE")
      .setDecimals(0)
      .setInitialSupply(0)
      .setTreasuryAccountId(client.operatorAccountId)
      .setAdminKey(client.operatorPublicKey)
      .setSupplyKey(client.operatorPublicKey)
      .freezeWith(client);

    const nftCreateSign = await nftCreateTx.sign(client.operatorPrivateKey);
    const nftCreateSubmit = await nftCreateSign.execute(client);
    const nftCreateRx = await nftCreateSubmit.getReceipt(client);
    
    const tokenId = nftCreateRx.tokenId;

    // Mint NFT with metadata
    const mintTx = await new TokenMintTransaction()
      .setTokenId(tokenId)
      .setMetadata([Buffer.from(JSON.stringify(metadata))])
      .execute(client);

    const mintRx = await mintTx.getReceipt(client);
    
    // Associate NFT with patient's wallet
    const patient = await Patient.findById(genomicData.patientId);
    const privateKey = PrivateKey.fromString(patient.walletPrivateKey);
    
    const associateTx = await new TokenAssociateTransaction()
      .setAccountId(patient.walletId)
      .setTokenIds([tokenId])
      .freezeWith(client)
      .sign(privateKey);

    const associateSubmit = await associateTx.execute(client);
    await associateSubmit.getReceipt(client);

    // Transfer NFT to patient
    const transferTx = await new TransferTransaction()
      .addNftTransfer(tokenId, mintRx.serials[0].toNumber(), client.operatorAccountId, patient.walletId)
      .execute(client);

    await transferTx.getReceipt(client);

    // Update genomic data with NFT info
    genomicData.nftTokenId = tokenId.toString();
    genomicData.nftSerialNumber = mintRx.serials[0].toNumber();
    await genomicData.save();

    res.json({
      message: 'Genomic data NFT minted and transferred successfully',
      tokenId: tokenId.toString(),
      serialNumber: mintRx.serials[0].toNumber(),
      patientWallet: patient.walletId
    });
  } catch (error) {
    console.error('Error minting data NFT:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.listNFTForSale = async (req, res) => {
  try {
    const { genomicDataId, price } = req.body;
    
    const genomicData = await GenomicData.findById(genomicDataId);
    if (!genomicData || !genomicData.nftTokenId) {
      return res.status(404).json({ error: 'Genomic data NFT not found' });
    }

    // In a real implementation, this would create a smart contract offer
    // This is a simplified version that just records the listing in the database
    genomicData.nftPrice = price;
    genomicData.nftListed = true;
    await genomicData.save();

    res.json({
      message: 'NFT listed for sale successfully',
      tokenId: genomicData.nftTokenId,
      serialNumber: genomicData.nftSerialNumber,
      price
    });
  } catch (error) {
    console.error('Error listing NFT for sale:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getTokenBalance = async (req, res) => {
  try {
    const { patientId } = req.params;
    
    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    const client = getHederaClient();
    const balanceQuery = await new AccountBalanceQuery()
      .setAccountId(patient.walletId)
      .execute(client);

    res.json({
      walletId: patient.walletId,
      hbarBalance: balanceQuery.hbars.toString(),
      tokens: balanceQuery.tokens._map
    });
  } catch (error) {
    console.error('Error fetching token balance:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.transferResearchTokens = async (req, res) => {
  try {
    const { fromPatientId, toPatientId, amount } = req.body;
    
    const fromPatient = await Patient.findById(fromPatientId);
    const toPatient = await Patient.findById(toPatientId);
    
    if (!fromPatient || !toPatient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    const client = getHederaClient();
    const tokenId = process.env.HTS_TOKEN_ID;
    const fromPrivateKey = PrivateKey.fromString(fromPatient.walletPrivateKey);

    // Create and sign transfer transaction
    const transferTx = await new TransferTransaction()
      .addTokenTransfer(tokenId, fromPatient.walletId, -amount)
      .addTokenTransfer(tokenId, toPatient.walletId, amount)
      .freezeWith(client)
      .sign(fromPrivateKey);

    const transferSubmit = await transferTx.execute(client);
    const transferRx = await transferSubmit.getReceipt(client);

    res.json({
      message: 'Tokens transferred successfully',
      transactionStatus: transferRx.status.toString(),
      fromNewBalance: (await new AccountBalanceQuery()
        .setAccountId(fromPatient.walletId)
        .execute(client)).tokens._map.get(tokenId.toString()),
      toNewBalance: (await new AccountBalanceQuery()
        .setAccountId(toPatient.walletId)
        .execute(client)).tokens._map.get(tokenId.toString())
    });
  } catch (error) {
    console.error('Error transferring research tokens:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};