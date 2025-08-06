const mongoose = require('mongoose');
const { Schema } = mongoose;

const variantSchema = new Schema({
  genomicDataId: { 
    type: Schema.Types.ObjectId, 
    ref: 'GenomicData', 
    required: true 
  },
  patientId: { 
    type: Schema.Types.ObjectId, 
    ref: 'Patient', 
    required: true 
  },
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
  therapeuticImplications: [String],
  populationFrequency: {
    european: Number,
    african: Number,
    east_asian: Number,
    south_asian: Number,
    american: Number
  },
  functionalPredictions: {
    sift: String,
    polyphen: String,
    revel: Number,
    cadd: Number
  },
  literatureEvidence: [{
    pmid: String,
    description: String,
    relevance: String
  }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Indexes for variant queries
variantSchema.index({ gene: 1 });
variantSchema.index({ clinicalSignificance: 1 });
variantSchema.index({ patientId: 1 });
variantSchema.index({ genomicDataId: 1 });
variantSchema.index({ chromosome: 1, position: 1 });
variantSchema.index({ proteinChange: 1 });

// Pre-save hook to update timestamp
variantSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Method to check if variant is actionable
variantSchema.methods.isActionable = function() {
  return (
    (this.clinicalSignificance === 'Pathogenic' || 
     this.clinicalSignificance === 'Likely pathogenic') &&
    this.therapeuticImplications &&
    this.therapeuticImplications.length > 0
  );
};

// Method to get ACMG classification (simplified)
variantSchema.methods.getACMGCriteria = function() {
  const criteria = [];
  
  if (this.clinicalSignificance === 'Pathogenic') {
    criteria.push('PVS1', 'PS1', 'PM1', 'PP1');
  } else if (this.clinicalSignificance === 'Likely pathogenic') {
    criteria.push('PM1', 'PP1', 'PP2');
  }
  
  if (this.gnomadFrequency < 0.001) {
    criteria.push('PM2');
  }
  
  return criteria;
};

module.exports = mongoose.model('Variant', variantSchema);