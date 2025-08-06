const Patient = require('../models/Patient');
const GenomicData = require('../models/GenomicData');
const { getHederaClient } = require('../config/hedera');
const { AccountCreateTransaction, PrivateKey, Hbar } = require("@hashgraph/sdk");

exports.createPatient = async (req, res) => {
  try {
    const { firstName, lastName, dateOfBirth, sex, primaryDiagnosis } = req.body;

    // Create Hedera account for patient
    const client = getHederaClient();
    const privateKey = PrivateKey.generate();
    const publicKey = privateKey.publicKey;

    const accountCreateTx = await new AccountCreateTransaction()
      .setKey(publicKey)
      .setInitialBalance(Hbar.fromTinybars(1000))
      .execute(client);
    
    const accountCreateRx = await accountCreateTx.getReceipt(client);
    const accountId = accountCreateRx.accountId;

    // Create patient record
    const patient = new Patient({
      firstName,
      lastName,
      dateOfBirth: new Date(dateOfBirth),
      sex,
      primaryDiagnosis,
      walletId: accountId.toString(),
      walletPrivateKey: privateKey.toString()
    });

    await patient.save();

    res.status(201).json({
      message: 'Patient created successfully',
      patient,
      hederaAccount: {
        accountId: accountId.toString(),
        publicKey: publicKey.toString(),
        privateKey: privateKey.toString() // Note: In production, this should be handled more securely
      }
    });
  } catch (error) {
    console.error('Error creating patient:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getPatient = async (req, res) => {
  try {
    const { patientId } = req.params;
    
    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    res.json(patient);
  } catch (error) {
    console.error('Error fetching patient:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getPatientGenomicData = async (req, res) => {
  try {
    const { patientId } = req.params;
    
    const genomicData = await GenomicData.find({ patientId })
      .sort({ sequencingDate: -1 });
    
    res.json(genomicData);
  } catch (error) {
    console.error('Error fetching patient genomic data:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.updatePatientClinicalData = async (req, res) => {
  try {
    const { patientId } = req.params;
    const { treatmentHistory, outcomes, comorbidities } = req.body;
    
    const patient = await Patient.findByIdAndUpdate(
      patientId,
      {
        $set: {
          treatmentHistory,
          outcomes,
          comorbidities,
          updatedAt: new Date()
        }
      },
      { new: true }
    );
    
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    res.json({
      message: 'Patient clinical data updated successfully',
      patient
    });
  } catch (error) {
    console.error('Error updating patient clinical data:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.searchPatients = async (req, res) => {
  try {
    const { query } = req.query;
    
    const patients = await Patient.find({
      $or: [
        { firstName: { $regex: query, $options: 'i' } },
        { lastName: { $regex: query, $options: 'i' } },
        { primaryDiagnosis: { $regex: query, $options: 'i' } }
      ]
    }).limit(20);
    
    res.json(patients);
  } catch (error) {
    console.error('Error searching patients:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};