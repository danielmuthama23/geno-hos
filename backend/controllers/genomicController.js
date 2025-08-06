const GenomicData = require('../models/GenomicData');
const Patient = require('../models/Patient');
const aiService = require('../services/aiService');
const ragService = require('../services/ragService');
const { getHederaClient, getHTSTokenId, getHFSFileId } = require('../config/hedera');
const { TokenMintTransaction, TransferTransaction, FileAppendTransaction } = require("@hashgraph/sdk");
const fs = require('fs');
const path = require('path');

exports.uploadGenomicData = async (req, res) => {
  try {
    const { patientId, sequencingPlatform, metadata } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Verify patient exists
    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    // Store file temporarily
    const filePath = path.join(__dirname, '../../uploads', file.originalname);
    fs.writeFileSync(filePath, file.buffer);

    // Upload to HFS
    const client = getHederaClient();
    const fileId = getHFSFileId();
    
    const appendTx = await new FileAppendTransaction()
      .setFileId(fileId)
      .setContents(file.buffer)
      .execute(client);
    
    const appendRx = await appendTx.getReceipt(client);
    console.log(`File appended with status ${appendRx.status}`);

    // Create genomic data record
    const genomicData = new GenomicData({
      patientId,
      sequencingDate: new Date(),
      sequencingPlatform,
      rawDataPath: filePath,
      hfsFileId: fileId.toString()
    });

    await genomicData.save();

    // Mint tokens for data contribution
    const tokenId = getHTSTokenId();
    const mintTx = await new TokenMintTransaction()
      .setTokenId(tokenId)
      .setAmount(100)
      .execute(client);
    
    await mintTx.getReceipt(client);

    const transferTx = await new TransferTransaction()
      .addTokenTransfer(tokenId, client.operatorAccountId, -100)
      .addTokenTransfer(tokenId, patient.walletId, 100)
      .execute(client);
    
    await transferTx.getReceipt(client);

    // Initiate AI analysis
    aiService.analyzeGenomicData(genomicData._id)
      .then(async (result) => {
        // Index in RAG system after analysis
        await ragService.indexGenomicData(genomicData._id);
        console.log(`Genomic data ${genomicData._id} analysis complete and indexed`);
      })
      .catch(err => console.error('Error in analysis pipeline:', err));

    res.status(201).json({
      message: 'Genomic data uploaded and analysis initiated',
      genomicDataId: genomicData._id,
      hfsFileId: fileId.toString(),
      tokensAwarded: 100
    });

  } catch (error) {
    console.error('Error uploading genomic data:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getGenomicAnalysis = async (req, res) => {
  try {
    const { genomicDataId } = req.params;
    
    const genomicData = await GenomicData.findById(genomicDataId)
      .populate('patientId');
    
    if (!genomicData) {
      return res.status(404).json({ error: 'Genomic data not found' });
    }

    res.json({
      genomicData,
      hasMolecularPhenotype: !!genomicData.molecularPhenotype
    });
  } catch (error) {
    console.error('Error fetching genomic analysis:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getTreatmentRecommendations = async (req, res) => {
  try {
    const { genomicDataId } = req.params;
    const { clinicalContext } = req.body;
    
    const recommendations = await aiService.generateTreatmentRecommendations(
      genomicDataId, 
      clinicalContext
    );
    
    res.json({ recommendations });
  } catch (error) {
    console.error('Error generating treatment recommendations:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.queryGenomicKnowledge = async (req, res) => {
  try {
    const { query, filters } = req.body;
    
    const results = await ragService.augmentedGeneration(query, filters);
    
    res.json(results);
  } catch (error) {
    console.error('Error querying genomic knowledge:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.identifyNovelVariants = async (req, res) => {
  try {
    const { genomicDataId } = req.params;
    
    const genomicData = await GenomicData.findById(genomicDataId);
    if (!genomicData) {
      return res.status(404).json({ error: 'Genomic data not found' });
    }

    // Filter variants that are not in ClinVar or have conflicting interpretations
    const novelVariants = genomicData.processedData.variants.filter(variant => {
      return !variant.clinvarId || 
             variant.clinicalSignificance === 'Uncertain significance' ||
             variant.clinicalSignificance === 'Conflicting interpretations';
    });

    // For each novel variant, check global databases (mock implementation)
    const annotatedNovelVariants = await Promise.all(novelVariants.map(async variant => {
      // In a real implementation, this would query external databases
      const predictedImpact = await aiService.predictVariantImpact(variant);
      return {
        ...variant,
        predictedImpact,
        flagged: predictedImpact.severity === 'High'
      };
    }));

    res.json({
      novelVariants: annotatedNovelVariants.filter(v => v.flagged),
      totalVariants: genomicData.processedData.variants.length,
      novelVariantPercentage: (annotatedNovelVariants.length / genomicData.processedData.variants.length * 100).toFixed(2)
    });
  } catch (error) {
    console.error('Error identifying novel variants:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};