const {
    Client,
    FileCreateTransaction,
    FileAppendTransaction,
    FileContentsQuery,
    Hbar,
    PrivateKey
} = require("@hashgraph/sdk");
require('dotenv').config();

class FileService {
    constructor() {
        this.client = Client.forName(process.env.HEDERA_NETWORK);
        this.client.setOperator(
            process.env.HEDERA_OPERATOR_ID,
            process.env.HEDERA_OPERATOR_KEY
        );
        this.fileId = process.env.HFS_FILE_ID || null;
    }

    async createFile(initialContents = "GenoHos Genomic Data Storage") {
        try {
            const tx = await new FileCreateTransaction()
                .setContents(initialContents)
                .setMaxTransactionFee(new Hbar(2))
                .execute(this.client);
            
            const receipt = await tx.getReceipt(this.client);
            this.fileId = receipt.fileId;
            console.log(`Created new file: ${this.fileId}`);
            return this.fileId;
        } catch (error) {
            console.error("Error creating file:", error);
            throw error;
        }
    }

    async appendToFile(contents) {
        try {
            if (!this.fileId) {
                await this.createFile();
            }

            const tx = await new FileAppendTransaction()
                .setFileId(this.fileId)
                .setContents(contents)
                .execute(this.client);
            
            const receipt = await tx.getReceipt(this.client);
            console.log(`Appended contents to file ${this.fileId}`);
            return receipt.status;
        } catch (error) {
            console.error("Error appending to file:", error);
            throw error;
        }
    }

    async readFile() {
        try {
            if (!this.fileId) {
                throw new Error("No file ID available");
            }

            const contents = await new FileContentsQuery()
                .setFileId(this.fileId)
                .execute(this.client);
            
            return contents.toString();
        } catch (error) {
            console.error("Error reading file:", error);
            throw error;
        }
    }

    async uploadGenomicData(data) {
        try {
            if (!this.fileId) {
                await this.createFile();
            }

            const jsonData = JSON.stringify(data);
            const chunkSize = 2048; // Hedera's max chunk size
            
            for (let i = 0; i < jsonData.length; i += chunkSize) {
                const chunk = jsonData.slice(i, i + chunkSize);
                await this.appendToFile(chunk);
            }
            
            console.log(`Uploaded genomic data to file ${this.fileId}`);
            return this.fileId;
        } catch (error) {
            console.error("Error uploading genomic data:", error);
            throw error;
        }
    }

    async downloadGenomicData() {
        try {
            if (!this.fileId) {
                throw new Error("No file ID available");
            }

            const contents = await this.readFile();
            return JSON.parse(contents);
        } catch (error) {
            console.error("Error downloading genomic data:", error);
            throw error;
        }
    }
}

module.exports = new FileService();