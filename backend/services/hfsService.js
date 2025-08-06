const { 
  FileCreateTransaction, 
  FileAppendTransaction,
  FileContentsQuery,
  Hbar
} = require("@hashgraph/sdk");
const { getHederaClient } = require('../config/hedera');
const fs = require('fs');
const path = require('path');

class HFSService {
  constructor() {
    this.client = getHederaClient();
    this.fileId = process.env.HFS_FILE_ID || null;
  }

  async initializeFile() {
    try {
      if (this.fileId) return;

      const tx = await new FileCreateTransaction()
        .setContents("GenoHos Genomic Data Storage")
        .setMaxTransactionFee(new Hbar(2))
        .execute(this.client);
      
      const receipt = await tx.getReceipt(this.client);
      this.fileId = receipt.fileId;
      process.env.HFS_FILE_ID = this.fileId.toString();
      
      console.log(`Created HFS file: ${this.fileId}`);
    } catch (error) {
      console.error('Error initializing file:', error);
      throw error;
    }
  }

  async uploadGenomicData(filePath) {
    try {
      await this.initializeFile();
      
      if (!fs.existsSync(filePath)) {
        throw new Error('File not found');
      }

      const fileData = fs.readFileSync(filePath);
      const chunkSize = 2048; // Hedera's max chunk size
      
      for (let i = 0; i < fileData.length; i += chunkSize) {
        const chunk = fileData.slice(i, i + chunkSize);
        
        const tx = await new FileAppendTransaction()
          .setFileId(this.fileId)
          .setContents(chunk)
          .execute(this.client);
        
        await tx.getReceipt(this.client);
      }
      
      console.log(`Uploaded ${filePath} to HFS`);
      return this.fileId.toString();
    } catch (error) {
      console.error('Error uploading to HFS:', error);
      throw error;
    }
  }

  async downloadGenomicData(fileId, destinationPath) {
    try {
      const tx = await new FileContentsQuery()
        .setFileId(fileId)
        .execute(this.client);
      
      fs.writeFileSync(destinationPath, tx.toString());
      
      console.log(`Downloaded ${fileId} to ${destinationPath}`);
      return destinationPath;
    } catch (error) {
      console.error('Error downloading from HFS:', error);
      throw error;
    }
  }

  async storeAnalysisResults(genomicDataId) {
    try {
      await this.initializeFile();
      
      const genomicData = await GenomicData.findById(genomicDataId);
      if (!genomicData) {
        throw new Error('Genomic data not found');
      }

      const tempPath = path.join('/tmp', `${genomicDataId}.json`);
      fs.writeFileSync(tempPath, JSON.stringify(genomicData.processedData));
      
      const fileId = await this.uploadGenomicData(tempPath);
      fs.unlinkSync(tempPath);
      
      genomicData.hfsFileId = fileId;
      await genomicData.save();
      
      return fileId;
    } catch (error) {
      console.error('Error storing analysis:', error);
      throw error;
    }
  }

  async retrieveAnalysisResults(genomicDataId) {
    try {
      const genomicData = await GenomicData.findById(genomicDataId);
      if (!genomicData || !genomicData.hfsFileId) {
        throw new Error('Genomic data or HFS reference not found');
      }

      const tempPath = path.join('/tmp', `${genomicDataId}_retrieved.json`);
      await this.downloadGenomicData(genomicData.hfsFileId, tempPath);
      
      const data = JSON.parse(fs.readFileSync(tempPath));
      fs.unlinkSync(tempPath);
      
      return data;
    } catch (error) {
      console.error('Error retrieving analysis:', error);
      throw error;
    }
  }
}

module.exports = new HFSService();