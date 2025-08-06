const mongoose = require('mongoose');
const { GenomicData } = require('../models/GenomicData');
const { Patient } = require('../models/Patient');

async function connectDatabase() {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      connectTimeoutMS: 10000,
      socketTimeoutMS: 45000
    });
    console.log('Database connected successfully');
    
    // Create indexes if they don't exist
    await GenomicData.createIndexes();
    await Patient.createIndexes();
    
  } catch (error) {
    console.error('Database connection error:', error);
    throw error;
  }
}

async function closeDatabase() {
  try {
    await mongoose.connection.close();
    console.log('Database connection closed');
  } catch (error) {
    console.error('Error closing database connection:', error);
    throw error;
  }
}

async function clearDatabase() {
  try {
    await mongoose.connection.dropDatabase();
    console.log('Database cleared');
  } catch (error) {
    console.error('Error clearing database:', error);
    throw error;
  }
}

module.exports = {
  connectDatabase,
  closeDatabase,
  clearDatabase
};