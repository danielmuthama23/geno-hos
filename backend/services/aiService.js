const { Configuration, OpenAIApi } = require('openai');
const GenomicData = require('../models/GenomicData');
const Patient = require('../models/Patient');
const Variant = require('../models/Variant');
const { getHederaClient, getHCSTopicId } = require('../config/hedera');
const { TopicMessageSubmitTransaction } = require("@hashgraph/sdk");
const { generateEmbeddings } = require('../utils/semanticKernel');

const configuration = new Configuration({
  apiKey: process.env.OPENAI_API_KEY,
});
const openai = new OpenAIApi(configuration);

class AIService {
  constructor() {
    this.analysisCache = new Map();
  }

  async analyzeGenomicData(genomicDataId) {
    try {
      // Check cache first
      if (this.analysisCache.has(genomicDataId)) {
        return this.analysisCache.get(genomicDataId);
      }

      const genomicData = await GenomicData.findById(genomicDataId)
        .populate('patientId');
      
      if (!genomicData) {
        throw new Error('Genomic data not found');
      }

      // Step 1: Generate molecular phenotype
      const phenotype = await this.predictMolecularPhenotype(genomicData.processedData);
      
      // Step 2: Predict treatment responses
      const treatmentResponses = await this.predictTreatmentResponses(
        phenotype, 
        genomicData.patientId
      );

      // Step 3: Identify clinically significant variants
      const significantVariants = await this.annotateSignificantVariants(
        genomicData.processedData.variants
      );

      // Update genomic data with AI analysis
      genomicData.molecularPhenotype = {
        ...phenotype,
        drugResponses: treatmentResponses
      };
      genomicData.processedData.variants = significantVariants;
      await genomicData.save();

      // Generate embeddings for semantic search
      const embeddings = await generateEmbeddings(
        JSON.stringify(genomicData.processedData)
      );

      // Publish update to HCS
      await this.publishAnalysisUpdate(genomicData);

      // Cache results
      const result = { genomicData, embeddings };
      this.analysisCache.set(genomicDataId, result);

      return result;
    } catch (error) {
      console.error('Error in AI analysis:', error);
      throw error;
    }
  }

  async predictMolecularPhenotype(variantData) {
    try {
      const prompt = `Analyze the following genomic data and predict molecular phenotype:
      
      Variants:
      ${JSON.stringify(variantData.variants.slice(0, 10))}
      
      CNVs:
      ${JSON.stringify(variantData.cnvs.slice(0, 5))}
      
      Fusions:
      ${JSON.stringify(variantData.fusions.slice(0, 3))}
      
      Provide analysis with:
      1. Pathway activations (score 0-1)
      2. Disease risks (score 0-1)
      3. Biological processes affected
      
      Return JSON format:
      {
        pathwayActivations: [{pathway: string, score: number, genes: string[]}],
        diseaseRisks: [{condition: string, score: number, variants: string[]}],
        biologicalProcesses: string[]
      }`;

      const response = await openai.createChatCompletion({
        model: "gpt-4",
        messages: [
          { role: "system", content: "You are a molecular pathologist." },
          { role: "user", content: prompt }
        ],
        temperature: 0.2,
        response_format: { type: "json_object" }
      });

      return JSON.parse(response.data.choices[0].message.content);
    } catch (error) {
      console.error('Error predicting phenotype:', error);
      throw error;
    }
  }

  async predictTreatmentResponses(phenotype, patient) {
    try {
      const prompt = `Predict treatment responses based on:
      
      Patient:
      - Age: ${patient.age}
      - Sex: ${patient.sex}
      - Diagnosis: ${patient.primaryDiagnosis}
      
      Molecular Phenotype:
      ${JSON.stringify(phenotype)}
      
      Return JSON array:
      [{
        drug: string,
        target: string,
        predictedResponse: "Sensitive"|"Resistant"|"Intermediate",
        confidence: number (0-1),
        evidence: string[]
      }]`;

      const response = await openai.createChatCompletion({
        model: "gpt-4",
        messages: [
          { role: "system", content: "You are an oncologist." },
          { role: "user", content: prompt }
        ],
        temperature: 0.1,
        response_format: { type: "json_object" }
      });

      return JSON.parse(response.data.choices[0].message.content).results;
    } catch (error) {
      console.error('Error predicting treatments:', error);
      throw error;
    }
  }

  async annotateSignificantVariants(variants) {
    try {
      const significantVariants = variants.filter(v => 
        ['Pathogenic', 'Likely pathogenic'].includes(v.clinicalSignificance)
      );

      const prompt = `Annotate these variants with therapeutic implications:
      
      Variants:
      ${JSON.stringify(significantVariants.slice(0, 20))}
      
      Return JSON array matching input structure plus:
      - predictedImpact: string
      - therapeuticImplications: string[]`;

      const response = await openai.createChatCompletion({
        model: "gpt-4",
        messages: [
          { role: "system", content: "You are a clinical geneticist." },
          { role: "user", content: prompt }
        ],
        temperature: 0.1,
        response_format: { type: "json_object" }
      });

      return JSON.parse(response.data.choices[0].message.content).variants;
    } catch (error) {
      console.error('Error annotating variants:', error);
      return variants; // Return original if error
    }
  }

  async generateClinicalReport(genomicDataId, clinicalContext) {
    try {
      const genomicData = await GenomicData.findById(genomicDataId)
        .populate('patientId');
      
      if (!genomicData) {
        throw new Error('Genomic data not found');
      }

      const prompt = `Generate clinical report with:
      
      Patient: ${genomicData.patientId.firstName} ${genomicData.patientId.lastName}
      Diagnosis: ${genomicData.patientId.primaryDiagnosis}
      Context: ${clinicalContext}
      
      Genomic Findings:
      ${JSON.stringify(genomicData.getActionableFindings())}
      
      Structure report with:
      1. Summary
      2. Significant Findings
      3. Treatment Recommendations
      4. Monitoring Suggestions
      5. Research Opportunities`;

      const response = await openai.createChatCompletion({
        model: "gpt-4",
        messages: [
          { role: "system", content: "You are a molecular tumor board." },
          { role: "user", content: prompt }
        ],
        temperature: 0.1
      });

      return response.data.choices[0].message.content;
    } catch (error) {
      console.error('Error generating report:', error);
      throw error;
    }
  }

  async publishAnalysisUpdate(genomicData) {
    try {
      const client = getHederaClient();
      const topicId = getHCSTopicId();
      
      const message = JSON.stringify({
        eventType: 'GENOMIC_ANALYSIS_COMPLETE',
        patientId: genomicData.patientId._id,
        genomicDataId: genomicData._id,
        timestamp: new Date().toISOString(),
        significantFindings: genomicData.getPathogenicVariants().length
      });

      const submitTx = await new TopicMessageSubmitTransaction()
        .setTopicId(topicId)
        .setMessage(message)
        .execute(client);
      
      await submitTx.getReceipt(client);
    } catch (error) {
      console.error('Error publishing to HCS:', error);
    }
  }
}

module.exports = new AIService();