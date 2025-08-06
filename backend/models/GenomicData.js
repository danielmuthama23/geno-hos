const mongoose = require('mongoose');
const { Schema } = mongoose;

const variantSchema = new Schema({
  chromosome: { type: String, required: true },
  position: { type: Number, required: true },
  reference: { type: String, required: true },
  alternate: { type: String, required: true },
  gene: { type: String, required: true },
  transcript: { type: String, required: true },
  proteinChange: String,
  variantType: { 
    type: String,
    enum: ['SNV', 'INDEL', 'CNV', 'Fusion', 'Other'],
    required: true
  },
  qualityScore: { type: Number, min: 0, max: 100 },
  depth: { type: Number, min: 0 },
  alleleFrequency: { type: Number, min: 0, max: 1 },
  clinicalSignificance: {
    type: String,
    enum: [
      'Pathogenic', 
      'Likely pathogenic', 
      'Uncertain significance', 
      'Likely benign', 
      'Benign',
      'Conflicting interpretations'
    ],
    required: true
  },
  cosmicId: String,
  clinvarId: String,
  gnomadFrequency: { type: Number, min: 0, max: 1 },
  predictedImpact: String,
  therapeuticImplications: [String]
});

const cnvSchema = new Schema({
  chromosome: { type: String, required: true },
  start: { type: Number, required: true },
  end: { type: Number, required: true },
  type: { 
    type: String, 
    enum: ['Gain', 'Loss', 'Amplification', 'LOH'],
    required: true 
  },
  copyNumber: { type: Number, required: true },
  genes: [String],
  clinicalSignificance: String
});

const fusionSchema = new Schema({
  gene1: { type: String, required: true },
  gene2: { type: String, required: true },
  breakpoint1: { type: String, required: true },
  breakpoint2: { type: String, required: true },
  transcript: String,
  predictedEffect: String,
  knownInCancer: Boolean
});

const pathwayActivationSchema = new Schema({
  pathway: { type: String, required: true },
  activationScore: { type: Number, min: 0, max: 1, required: true },
  involvedGenes: [String],
  drugsTargetingPathway: [String]
});

const drugResponseSchema = new Schema({
  drug: { type: String, required: true },
  predictedResponse: { 
    type: String, 
    enum: ['Sensitive', 'Resistant', 'Intermediate', 'Unknown'],
    required: true
  },
  confidence: { type: Number, min: 0, max: 1, required: true },
  biomarkers: [String],
  evidenceLevel: {
    type: String,
    enum: ['Preclinical', 'Clinical trial', 'FDA-approved', 'Case report']
  }
});

const diseaseRiskSchema = new Schema({
  condition: { type: String, required: true },
  riskScore: { type: Number, min: 0, max: 1, required: true },
  contributingVariants: [String],
  recommendedSurveillance: String
});

const genomicDataSchema = new Schema({
  patientId: { 
    type: Schema.Types.ObjectId, 
    ref: 'Patient', 
    required: true 
  },
  sequencingDate: { type: Date, required: true },
  sequencingPlatform: { type: String, required: true },
  rawDataPath: { type: String, required: true },
  processedData: {
    variants: [variantSchema],
    cnvs: [cnvSchema],
    fusions: [fusionSchema]
  },
  molecularPhenotype: {
    pathwayActivations: [pathwayActivationSchema],
    drugResponses: [drugResponseSchema],
    diseaseRisks: [diseaseRiskSchema]
  },
  hcsMessageId: String,
  hfsFileId: String,
  nftTokenId: String,
  nftSerialNumber: Number,
  nftPrice: Number,
  nftListed: Boolean,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Indexes for optimized queries
genomicDataSchema.index({ patientId: 1 });
genomicDataSchema.index({ 'processedData.variants.gene': 1 });
genomicDataSchema.index({ 'processedData.variants.clinicalSignificance': 1 });
genomicDataSchema.index({ 'molecularPhenotype.drugResponses.drug': 1 });
genomicDataSchema.index({ 'molecularPhenotype.pathwayActivations.pathway': 1 });

// Pre-save hook to update timestamp
genomicDataSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Method to get pathogenic variants
genomicDataSchema.methods.getPathogenicVariants = function() {
  return this.processedData.variants.filter(v => 
    v.clinicalSignificance === 'Pathogenic' || 
    v.clinicalSignificance === 'Likely pathogenic'
  );
};

// Method to get actionable findings
genomicDataSchema.methods.getActionableFindings = function() {
  return {
    targetedTherapies: this.molecularPhenotype.drugResponses
      .filter(d => d.predictedResponse === 'Sensitive' && d.confidence > 0.7),
    highRiskPathways: this.molecularPhenotype.pathwayActivations
      .filter(p => p.activationScore > 0.8),
    significantRisks: this.molecularPhenotype.diseaseRisks
      .filter(d => d.riskScore > 0.7)
  };
};

module.exports = mongoose.model('GenomicData', genomicDataSchema);