const { Configuration, OpenAIApi } = require('openai');
const GenomicData = require('../models/GenomicData');
const Patient = require('../models/Patient');
const { getHCSTopicId, getHederaClient } = require('../config/hedera');
const { TopicMessageSubmitTransaction } = require("@hashgraph/sdk");

const configuration = new Configuration({
  apiKey: process.env.OPENAI_API_KEY,
});
const openai = new OpenAIApi(configuration);

exports.analyzeGenomicPatterns = async (req, res) => {
  try {
    const { genes, clinicalOutcome } = req.body;
    
    // Find patients with these genes and outcomes
    const patients = await Patient.find({
      'outcomes.description': { $regex: clinicalOutcome, $options: 'i' }
    }).populate({
      path: 'genomicData',
      match: { 
        'processedData.variants.gene': { $in: genes }
      }
    });

    // Prepare data for AI analysis
    const analysisData = patients.map(patient => ({
      patientId: patient._id,
      age: patient.age,
      sex: patient.sex,
      outcomes: patient.outcomes,
      variants: patient.genomicData.flatMap(data => 
        data.processedData.variants.filter(v => genes.includes(v.gene))
    }));

    const prompt = `Analyze the following genomic and clinical data to identify patterns between ${genes.join(', ')} variants and ${clinicalOutcome}:

    Data:
    ${JSON.stringify(analysisData.slice(0, 10))}
    
    Provide a detailed analysis with:
    1. Variant frequency in affected patients
    2. Potential mechanistic links
    3. Clinical implications
    4. Suggested further investigations
    
    Format your response with clear markdown sections.`;

    const response = await openai.createChatCompletion({
      model: "gpt-4",
      messages: [
        { role: "system", content: "You are a genomic researcher analyzing patterns between genetic variants and clinical outcomes." },
        { role: "user", content: prompt }
      ],
      temperature: 0.3,
    });

    // Publish findings to HCS
    const client = getHederaClient();
    const topicId = getHCSTopicId();
    
    const message = JSON.stringify({
      eventType: 'PATTERN_ANALYSIS_COMPLETE',
      genes,
      clinicalOutcome,
      timestamp: new Date().toISOString()
    });

    const submitTx = await new TopicMessageSubmitTransaction()
      .setTopicId(topicId)
      .setMessage(message)
      .execute(client);
    
    await submitTx.getReceipt(client);

    res.json({
      analysis: response.data.choices[0].message.content,
      patientCount: patients.length
    });
  } catch (error) {
    console.error('Error in genomic pattern analysis:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.predictDiseaseProgression = async (req, res) => {
  try {
    const { patientId } = req.params;
    const { genomicDataId } = req.query;
    
    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    const genomicData = await GenomicData.findById(genomicDataId);
    if (!genomicData) {
      return res.status(404).json({ error: 'Genomic data not found' });
    }

    const prompt = `Predict disease progression for a patient with the following characteristics:

    Patient Profile:
    - Age: ${patient.age}
    - Sex: ${patient.sex}
    - Primary Diagnosis: ${patient.primaryDiagnosis}
    - Treatment History: ${patient.treatmentHistory.map(t => t.name).join(', ')}
    - Current Status: ${patient.outcomes.slice(-1)[0]?.description || 'Unknown'}
    
    Genomic Profile:
    Significant Variants:
    ${genomicData.processedData.variants
      .filter(v => v.clinicalSignificance === 'Pathogenic' || v.clinicalSignificance === 'Likely pathogenic')
      .map(v => `${v.gene}:${v.proteinChange}`)
      .join(', ')}
    
    Molecular Phenotype:
    ${JSON.stringify(genomicData.molecularPhenotype)}
    
    Provide a comprehensive prediction including:
    1. Likely progression timeline
    2. Potential metastatic patterns
    3. Suggested monitoring strategy
    4. Early intervention opportunities
    
    Format your response with clear markdown sections.`;

    const response = await openai.createChatCompletion({
      model: "gpt-4",
      messages: [
        { role: "system", content: "You are an oncologist specializing in precision medicine and disease progression prediction." },
        { role: "user", content: prompt }
      ],
      temperature: 0.2,
    });

    res.json({
      prediction: response.data.choices[0].message.content
    });
  } catch (error) {
    console.error('Error predicting disease progression:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.generateResearchHypotheses = async (req, res) => {
  try {
    const { genomicDataId } = req.params;
    
    const genomicData = await GenomicData.findById(genomicDataId);
    if (!genomicData) {
      return res.status(404).json({ error: 'Genomic data not found' });
    }

    const prompt = `Based on the following genomic data, generate 5 novel research hypotheses:

    Genomic Data:
    ${JSON.stringify({
      variants: genomicData.processedData.variants.filter(v => 
        v.clinicalSignificance === 'Pathogenic' || 
        v.clinicalSignificance === 'Likely pathogenic' ||
        v.clinicalSignificance === 'Uncertain significance'),
      cnvs: genomicData.processedData.cnvs,
      fusions: genomicData.processedData.fusions,
      molecularPhenotype: genomicData.molecularPhenotype
    }, null, 2)}
    
    For each hypothesis, provide:
    1. Clear statement
    2. Biological rationale
    3. Potential clinical implications
    4. Suggested experimental approach
    
    Format as a numbered list with markdown.`;

    const response = await openai.createChatCompletion({
      model: "gpt-4",
      messages: [
        { role: "system", content: "You are a principal investigator generating novel research hypotheses from genomic data." },
        { role: "user", content: prompt }
      ],
      temperature: 0.5,
    });

    res.json({
      hypotheses: response.data.choices[0].message.content
    });
  } catch (error) {
    console.error('Error generating research hypotheses:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};