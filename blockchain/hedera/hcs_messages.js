const { Client, TopicCreateTransaction, TopicMessageSubmitTransaction, TopicMessageQuery, PrivateKey } = require("@hashgraph/sdk");
require('dotenv').config();

class HCSMessageService {
    constructor() {
        this.client = Client.forName(process.env.HEDERA_NETWORK);
        this.client.setOperator(
            process.env.HEDERA_OPERATOR_ID,
            process.env.HEDERA_OPERATOR_KEY
        );
        this.topicId = process.env.HCS_TOPIC_ID || null;
    }

    async createTopic() {
        try {
            const tx = await new TopicCreateTransaction()
                .setTopicMemo("GenoHos Genomic Data Updates")
                .execute(this.client);
            
            const receipt = await tx.getReceipt(this.client);
            this.topicId = receipt.topicId;
            console.log(`Created new HCS topic: ${this.topicId}`);
            return this.topicId;
        } catch (error) {
            console.error("Error creating HCS topic:", error);
            throw error;
        }
    }

    async submitMessage(message) {
        try {
            if (!this.topicId) {
                await this.createTopic();
            }

            const tx = await new TopicMessageSubmitTransaction()
                .setTopicId(this.topicId)
                .setMessage(JSON.stringify(message))
                .execute(this.client);
            
            const receipt = await tx.getReceipt(this.client);
            console.log(`Message submitted to HCS with status ${receipt.status}`);
            return receipt;
        } catch (error) {
            console.error("Error submitting HCS message:", error);
            throw error;
        }
    }

    async subscribeToMessages(callback) {
        try {
            if (!this.topicId) {
                await this.createTopic();
            }

            new TopicMessageQuery()
                .setTopicId(this.topicId)
                .subscribe(
                    this.client,
                    (error, message) => {
                        if (error) {
                            console.error("Error in HCS subscription:", error);
                            return;
                        }
                        try {
                            const parsedMessage = JSON.parse(message.contents.toString());
                            callback(parsedMessage);
                        } catch (parseError) {
                            console.error("Error parsing HCS message:", parseError);
                        }
                    }
                );
            
            console.log(`Subscribed to HCS topic ${this.topicId}`);
        } catch (error) {
            console.error("Error subscribing to HCS:", error);
            throw error;
        }
    }

    async getRecentMessages(limit = 10) {
        try {
            if (!this.topicId) {
                await this.createTopic();
            }

            const messages = [];
            const startTime = Date.now() - (24 * 60 * 60 * 1000); // Last 24 hours

            new TopicMessageQuery()
                .setTopicId(this.topicId)
                .setStartTime(new Date(startTime))
                .subscribe(
                    this.client,
                    (error, message) => {
                        if (error) {
                            console.error("Error fetching HCS messages:", error);
                            return;
                        }
                        messages.push({
                            contents: JSON.parse(message.contents.toString()),
                            consensusTimestamp: message.consensusTimestamp
                        });
                        if (messages.length >= limit) return;
                    }
                );

            return messages.slice(0, limit);
        } catch (error) {
            console.error("Error getting HCS messages:", error);
            throw error;
        }
    }
}

module.exports = new HCSMessageService();