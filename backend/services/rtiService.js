// backend/services/rtiService.js
class RTIService {
  constructor(server) {
    this.server = server;
    this.clients = new Map(); // Track connected clients
    this.init();
  }

  init() {
    const io = require('socket.io')(this.server, {
      cors: {
        origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
        methods: ['GET', 'POST']
      }
    });

    io.on('connection', (socket) => {
      const clientId = socket.id;
      this.clients.set(clientId, socket);
      console.log(`Client connected: ${clientId}`);

      // Genomic data update handler
      socket.on('genomicUpdate', (data) => {
        this.handleGenomicUpdate(socket, data);
      });

      // Analysis progress handler
      socket.on('analysisProgress', (progress) => {
        this.broadcastToResearchers('analysisProgress', progress);
      });

      // Authentication handler
      socket.on('authenticate', (token) => {
        this.authenticateClient(socket, token);
      });

      socket.on('disconnect', () => {
        this.clients.delete(clientId);
        console.log(`Client disconnected: ${clientId}`);
      });
    });

    this.io = io;
    console.log('RTI Service initialized');
  }

  handleGenomicUpdate(socket, data) {
    try {
      // Validate incoming genomic data
      if (!data.patientId || !data.variants) {
        throw new Error('Invalid genomic data format');
      }

      // Process update (in a real app, this would validate and sanitize data)
      const processedData = {
        patientId: data.patientId,
        timestamp: new Date().toISOString(),
        variantCount: data.variants.length,
        clinicalSignificance: this.calculateClinicalSignificance(data.variants)
      };

      // Broadcast to authorized researchers
      this.broadcastToResearchers('genomicUpdate', processedData);
      
      // Acknowledge receipt
      socket.emit('updateAcknowledged', { 
        status: 'success',
        message: 'Genomic data processed'
      });

    } catch (error) {
      console.error('Genomic update error:', error.message);
      socket.emit('updateError', { 
        status: 'error',
        message: error.message 
      });
    }
  }

  authenticateClient(socket, token) {
    // In a real implementation, verify JWT token
    const isValid = true; // Replace with actual auth logic
    
    if (isValid) {
      socket.join('researchers');
      socket.emit('authenticated', { 
        status: 'success',
        roles: ['researcher'] // Would come from actual auth
      });
    } else {
      socket.emit('authenticationFailed');
      socket.disconnect(true);
    }
  }

  broadcastToResearchers(event, data) {
    this.io.to('researchers').emit(event, data);
  }

  calculateClinicalSignificance(variants) {
    // Simple analysis - count pathogenic variants
    return {
      pathogenic: variants.filter(v => 
        v.clinicalSignificance?.toLowerCase().includes('pathogenic')
      ).length,
      total: variants.length
    };
  }

  // Utility method for system notifications
  notifyAdmins(message) {
    this.io.to('admins').emit('adminNotification', {
      timestamp: new Date().toISOString(),
      message
    });
  }
}

module.exports = { RTIService };