require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const { initHedera } = require('./config/hedera');
const { connectDatabase } = require('./config/database');
const { RTIService } = require('./services/rtiService');
const { SemanticKernel } = require('./utils/semanticKernel');

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Database Connection
connectDatabase().then(() => console.log('Database connected'))
  .catch(err => console.error('Database connection error:', err));

// Hedera Initialization
initHedera().then(() => console.log('Hedera services initialized'))
  .catch(err => console.error('Hedera initialization error:', err));

// Initialize Semantic Kernel
const semanticKernel = new SemanticKernel();
app.set('semanticKernel', semanticKernel);

// Routes
app.use('/api', require('./routes/api'));
app.use('/hedera', require('./routes/hedera'));

// Health Check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    hedera: app.get('hederaInitialized') ? 'initialized' : 'not initialized'
  });
});

// Error Handling Middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal Server Error' });
});

// Initialize RTI Service
const server = app.listen(process.env.PORT || 5000, () => {
  console.log(`Server running on port ${process.env.PORT || 5000}`);
  new RTIService(server);
});

module.exports = app;