const { Client, TopicCreateTransaction, TopicMessageSubmitTransaction, TopicMessageQuery } = require("@hashgraph/sdk");
const { getHederaClient } = require('../config/hedera');
const GenomicData = require('../models/GenomicData');
const Patient = require('../models/Patient');

class HCSService {
  constructor() {
    this.client = getHederaClient();
    this.topicId = null;
    this.initializeTopic();
  }

  async initializeTopic() {
    try {
      // Check if topic exists in env
      if (process.env.HCS_TOPIC_ID) {
        this.topicId = process.env.HCS_TOPIC_ID;
        return;
      }

      // Create new topic if none exists
      const tx = await new TopicCreateTransaction()
        .setTopicMemo("GenoHos Genomic Data Updates")
        .execute(this.client);
      
      const receipt = await tx.getReceipt(this.client);
      this.topicId = receipt.topicId;
      
      console.log(`HCS Topic created: ${this.topicId}`);
      process.env.HCS_TOPIC_ID = this.topicId.toString();
    } catch (error) {
      console.error('Error initializing HCS topic:', error);
      throw error;
    }
  }

  async publishGenomicUpdate(genomicDataId, eventType) {
    try {
      const genomicData = await GenomicData.findById(genomicDataId)
        .populate('patientId');
      
      if (!genomicData) {
        throw new Error('Genomic data not found');
      }

      const message = JSON.stringify({
        eventType,
        patientId: genomicData.patientId._id,
        genomicDataId: genomicData._id,
        timestamp: new Date().toISOString(),
        significantFindings: genomicData.getPathogenicVariants().length
      });

      const tx = await new TopicMessageSubmitTransaction()
        .setTopicId(this.topicId)
        .setMessage(message)
        .execute(this.client);
      
      await tx.getReceipt(this.client);
      
      console.log(`Published HCS message for ${eventType}`);
    } catch (error) {
      console.error('Error publishing to HCS:', error);
      throw error;
    }
  }

  async subscribeToUpdates(callback) {
    try {
      if (!this.topicId) {
        await this.initializeTopic();
      }

      new TopicMessageQuery()
        .setTopicId(this.topicId)
        .subscribe(this.client, null, (message) => {
          try {
            const parsed = JSON.parse(message.contents.toString());
            callback(parsed);
          } catch (error) {
            console.error('Error processing HCS message:', error);
          }
        });
      
      console.log(`Subscribed to HCS topic ${this.topicId}`);
    } catch (error) {
      console.error('Error subscribing to HCS:', error);
      throw error;
    }
  }

  async getRecentMessages(limit = 10) {
    try {
      if (!this.topicId) {
        await this.initializeTopic();
      }

      const messages = [];
      const startTime = Date.now() - (24 * 60 * 60 * 1000); // Last 24 hours

      new TopicMessageQuery()
        .setTopicId(this.topicId)
        .setStartTime(new Date(startTime))
        .subscribe(this.client, null, (message) => {
          messages.push(JSON.parse(message.contents.toString()));
          if (messages.length >= limit) return;
        });

      return messages.slice(0, limit);
    } catch (error) {
      console.error('Error fetching HCS messages:', error);
      throw error;
    }
  }
}

module.exports = new HCSService();