const { 
  TokenCreateTransaction, 
  TokenAssociateTransaction,
  TokenMintTransaction,
  TokenBurnTransaction,
  TransferTransaction,
  AccountBalanceQuery
} = require("@hashgraph/sdk");
const { getHederaClient } = require('../config/hedera');
const Patient = require('../models/Patient');

class HTSService {
  constructor() {
    this.client = getHederaClient();
    this.tokenId = process.env.HTS_TOKEN_ID || null;
  }

  async initializeToken() {
    try {
      if (this.tokenId) return;

      const tx = await new TokenCreateTransaction()
        .setTokenName("GenoHos Research Token")
        .setTokenSymbol("GHRT")
        .setDecimals(0)
        .setInitialSupply(1000000)
        .setTreasuryAccountId(this.client.operatorAccountId)
        .setAdminKey(this.client.operatorPublicKey)
        .setSupplyKey(this.client.operatorPublicKey)
        .freezeWith(this.client);
      
      const txResponse = await tx.execute(this.client);
      const receipt = await txResponse.getReceipt(this.client);
      
      this.tokenId = receipt.tokenId;
      process.env.HTS_TOKEN_ID = this.tokenId.toString();
      
      console.log(`Created HTS token: ${this.tokenId}`);
    } catch (error) {
      console.error('Error initializing token:', error);
      throw error;
    }
  }

  async associateTokenWithPatient(patientId) {
    try {
      await this.initializeToken();
      
      const patient = await Patient.findById(patientId);
      if (!patient || !patient.walletId) {
        throw new Error('Patient wallet not found');
      }

      const privateKey = PrivateKey.fromString(patient.walletPrivateKey);
      
      const tx = await new TokenAssociateTransaction()
        .setAccountId(patient.walletId)
        .setTokenIds([this.tokenId])
        .freezeWith(this.client)
        .sign(privateKey);
      
      const txResponse = await tx.execute(this.client);
      await txResponse.getReceipt(this.client);
      
      console.log(`Associated token ${this.tokenId} with ${patient.walletId}`);
    } catch (error) {
      console.error('Error associating token:', error);
      throw error;
    }
  }

  async mintTokens(amount) {
    try {
      await this.initializeToken();
      
      const tx = await new TokenMintTransaction()
        .setTokenId(this.tokenId)
        .setAmount(amount)
        .execute(this.client);
      
      await tx.getReceipt(this.client);
      
      console.log(`Minted ${amount} tokens`);
    } catch (error) {
      console.error('Error minting tokens:', error);
      throw error;
    }
  }

  async transferTokens(senderId, recipientId, amount, privateKey) {
    try {
      await this.initializeToken();
      
      const tx = await new TransferTransaction()
        .addTokenTransfer(this.tokenId, senderId, -amount)
        .addTokenTransfer(this.tokenId, recipientId, amount)
        .freezeWith(this.client)
        .sign(privateKey);
      
      const txResponse = await tx.execute(this.client);
      const receipt = await txResponse.getReceipt(this.client);
      
      console.log(`Transferred ${amount} tokens from ${senderId} to ${recipientId}`);
      return receipt;
    } catch (error) {
      console.error('Error transferring tokens:', error);
      throw error;
    }
  }

  async getTokenBalance(accountId) {
    try {
      await this.initializeToken();
      
      const balance = await new AccountBalanceQuery()
        .setAccountId(accountId)
        .execute(this.client);
      
      return balance.tokens._map.get(this.tokenId.toString()) || 0;
    } catch (error) {
      console.error('Error getting balance:', error);
      throw error;
    }
  }

  async rewardDataContribution(patientId, amount) {
    try {
      await this.initializeToken();
      
      const patient = await Patient.findById(patientId);
      if (!patient || !patient.walletId) {
        throw new Error('Patient wallet not found');
      }

      // Ensure patient is associated with token
      await this.associateTokenWithPatient(patientId);
      
      // Transfer from treasury to patient
      await this.transferTokens(
        this.client.operatorAccountId,
        patient.walletId,
        amount,
        this.client.operatorPrivateKey
      );
      
      console.log(`Rewarded ${amount} tokens to ${patientId}`);
    } catch (error) {
      console.error('Error rewarding contribution:', error);
      throw error;
    }
  }
}

module.exports = new HTSService();