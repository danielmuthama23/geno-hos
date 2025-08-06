const mongoose = require('mongoose');
const { Schema } = mongoose;

const evidenceSchema = new Schema({
  level: {
    type: String,
    enum: ['A', 'B', 'C', 'D'],
    required: true
  },
  description: String,
  references: [String]
});

const adverseEffectSchema = new Schema({
  term: { type: String, required: true },
  frequency: {
    type: String,
    enum: ['Very common', 'Common', 'Uncommon', 'Rare', 'Very rare'],
    required: true
  },
  severity: {
    type: String,
    enum: ['Mild', 'Moderate', 'Severe', 'Life-threatening'],
    required: true
  }
});

const biomarkerSchema = new Schema({
  gene: { type: String, required: true },
  variant: String,
  effect: {
    type: String,
    enum: ['Predictive', 'Prognostic', 'Pharmacodynamic'],
    required: true
  },
  direction: {
    type: String,
    enum: ['Sensitivity', 'Resistance'],
    required: true
  }
});

const treatmentSchema = new Schema({
  name: { type: String, required: true, unique: true },
  type: {
    type: String,
    enum: [
      'Chemotherapy',
      'Targeted Therapy',
      'Immunotherapy',
      'Hormone Therapy',
      'Radiation',
      'Surgery',
      'Combination'
    ],
    required: true
  },
  mechanismOfAction: { type: String, required: true },
  indications: [{
    condition: { type: String, required: true },
    approvalStatus: {
      type: String,
      enum: ['FDA-approved', 'EMA-approved', 'Off-label', 'Clinical trial'],
      required: true
    },
    lineOfTherapy: String
  }],
  biomarkers: [biomarkerSchema],
  standardDosing: String,
  adverseEffects: [adverseEffectSchema],
  drugInteractions: [{
    drug: { type: String, required: true },
    effect: { type: String, required: true },
    management: String
  }],
  evidence: evidenceSchema,
  cost: {
    averageMonthly: Number,
    currency: String
  },
  genomicAlterations: [{
    gene: { type: String, required: true },
    alterationType: {
      type: String,
      enum: ['Mutation', 'Amplification', 'Deletion', 'Fusion', 'Expression']
    },
    clinicalTrialPhase: Number
  }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Indexes for treatment queries
treatmentSchema.index({ name: 1 });
treatmentSchema.index({ type: 1 });
treatmentSchema.index({ 'indications.condition': 1 });
treatmentSchema.index({ 'biomarkers.gene': 1 });
treatmentSchema.index({ 'genomicAlterations.gene': 1 });

// Pre-save hook to update timestamp
treatmentSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Method to get FDA-approved indications
treatmentSchema.methods.getApprovedIndications = function() {
  return this.indications.filter(ind => 
    ind.approvalStatus === 'FDA-approved' || 
    ind.approvalStatus === 'EMA-approved'
  );
};

// Method to get biomarkers for sensitivity
treatmentSchema.methods.getSensitivityBiomarkers = function() {
  return this.biomarkers.filter(bio => bio.direction === 'Sensitivity');
};

// Method to get biomarkers for resistance
treatmentSchema.methods.getResistanceBiomarkers = function() {
  return this.biomarkers.filter(bio => bio.direction === 'Resistance');
};

// Static method to find treatments by gene
treatmentSchema.statics.findByGene = function(gene) {
  return this.find({
    $or: [
      { 'biomarkers.gene': gene },
      { 'genomicAlterations.gene': gene }
    ]
  });
};

module.exports = mongoose.model('Treatment', treatmentSchema);