const express = require('express');
const router = express.Router();
const {
  uploadGenomicData,
  getGenomicAnalysis,
  getTreatmentRecommendations,
  queryGenomicKnowledge,
  identifyNovelVariants
} = require('../controllers/genomicController');
const {
  createPatient,
  getPatient,
  getPatientGenomicData,
  updatePatientClinicalData,
  searchPatients
} = require('../controllers/patientController');
const {
  analyzeGenomicPatterns,
  predictDiseaseProgression,
  generateResearchHypotheses
} = require('../controllers/aiController');
const upload = require('../middleware/upload');
const auth = require('../middleware/auth');

// Patient Routes
router.post('/patients', auth, createPatient);
router.get('/patients/:patientId', auth, getPatient);
router.get('/patients/:patientId/genomic-data', auth, getPatientGenomicData);
router.put('/patients/:patientId/clinical-data', auth, updatePatientClinicalData);
router.get('/patients', auth, searchPatients);

// Genomic Data Routes
router.post('/genomic-data', auth, upload.single('file'), uploadGenomicData);
router.get('/genomic-data/:genomicDataId', auth, getGenomicAnalysis);
router.post('/genomic-data/:genomicDataId/treatment-recommendations', auth, getTreatmentRecommendations);
router.post('/genomic-data/:genomicDataId/novel-variants', auth, identifyNovelVariants);
router.post('/genomic-data/query', auth, queryGenomicKnowledge);

// AI Analysis Routes
router.post('/analysis/patterns', auth, analyzeGenomicPatterns);
router.get('/analysis/progression/:patientId', auth, predictDiseaseProgression);
router.get('/analysis/hypotheses/:genomicDataId', auth, generateResearchHypotheses);

module.exports = router;