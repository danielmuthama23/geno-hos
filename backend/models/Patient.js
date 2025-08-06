const mongoose = require('mongoose');
const { Schema } = mongoose;

const treatmentHistorySchema = new Schema({
  name: { type: String, required: true },
  startDate: { type: Date, required: true },
  endDate: Date,
  response: { 
    type: String, 
    enum: ['Complete Response', 'Partial Response', 'Stable Disease', 'Progressive Disease'],
    required: true
  },
  adverseEvents: [String]
});

const outcomeSchema = new Schema({
  description: { type: String, required: true },
  date: { type: Date, default: Date.now },
  category: {
    type: String,
    enum: ['Diagnosis', 'Treatment', 'Follow-up', 'Recurrence', 'Remission'],
    required: true
  }
});

const comorbiditySchema = new Schema({
  condition: { type: String, required: true },
  severity: { type: String, enum: ['Mild', 'Moderate', 'Severe'], required: true },
  diagnosisDate: Date
});

const patientSchema = new Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  dateOfBirth: { type: Date, required: true },
  sex: { 
    type: String, 
    enum: ['Male', 'Female', 'Other', 'Unknown'],
    required: true 
  },
  ethnicity: String,
  primaryDiagnosis: { type: String, required: true },
  diagnosisDate: { type: Date, required: true },
  stageAtDiagnosis: {
    type: String,
    enum: ['I', 'II', 'III', 'IV', 'Unknown'],
    required: true
  },
  treatmentHistory: [treatmentHistorySchema],
  outcomes: [outcomeSchema],
  comorbidities: [comorbiditySchema],
  walletId: { type: String, unique: true },
  walletPrivateKey: { type: String, select: false }, // Sensitive - not returned by default
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Virtual for age
patientSchema.virtual('age').get(function() {
  const today = new Date();
  const birthDate = new Date(this.dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
});

// Indexes for faster querying
patientSchema.index({ firstName: 1, lastName: 1 });
patientSchema.index({ primaryDiagnosis: 1 });
patientSchema.index({ 'treatmentHistory.name': 1 });
patientSchema.index({ 'outcomes.category': 1 });

// Pre-save hook to update timestamp
patientSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Method to get current status
patientSchema.methods.getCurrentStatus = function() {
  if (this.outcomes.length === 0) return 'Unknown';
  return this.outcomes[this.outcomes.length - 1].description;
};

// Method to get active treatments
patientSchema.methods.getActiveTreatments = function() {
  const today = new Date();
  return this.treatmentHistory.filter(treatment => 
    (!treatment.endDate || new Date(treatment.endDate) >= today)
  );
};

module.exports = mongoose.model('Patient', patientSchema);