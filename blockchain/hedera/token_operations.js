const {
    TokenCreateTransaction,
    TokenAssociateTransaction,
    TokenMintTransaction,
    TokenBurnTransaction,
    TransferTransaction,
    AccountBalanceQuery,
    PrivateKey,
    Hbar
} = require("@hashgraph/sdk");
require('dotenv').config();

class TokenService {
    constructor() {
        this.client = Client.forName(process.env.HEDERA_NETWORK);
        this.client.setOperator(
            process.env.HEDERA_OPERATOR_ID,
            process.env.HEDERA_OPERATOR_KEY
        );
        this.tokenId = process.env.HTS_TOKEN_ID || null;
    }

    async createToken() {
        try {
            const tx = await new TokenCreateTransaction()
                .setTokenName("GenoHos Research Token")
                .setTokenSymbol("GHRT")
                .setDecimals(0)
                .setInitialSupply(1000000)
                .setTreasuryAccountId(process.env.HEDERA_OPERATOR_ID)
                .setAdminKey(this.client.operatorPublicKey)
                .setSupplyKey(this.client.operatorPublicKey)
                .freezeWith(this.client);
            
            const txResponse = await tx.execute(this.client);
            const receipt = await txResponse.getReceipt(this.client);
            
            this.tokenId = receipt.tokenId;
            console.log(`Created new token: ${this.tokenId}`);
            return this.tokenId;
        } catch (error) {
            console.error("Error creating token:", error);
            throw error;
        }
    }

    async associateTokenWithAccount(accountId, privateKey) {
        try {
            if (!this.tokenId) {
                await this.createToken();
            }

            const tx = await new TokenAssociateTransaction()
                .setAccountId(accountId)
                .setTokenIds([this.tokenId])
                .freezeWith(this.client);
            
            const signedTx = await tx.sign(PrivateKey.fromString(privateKey));
            const txResponse = await signedTx.execute(this.client);
            const receipt = await txResponse.getReceipt(this.client);
            
            console.log(`Associated token ${this.tokenId} with account ${accountId}`);
            return receipt.status;
        } catch (error) {
            console.error("Error associating token:", error);
            throw error;
        }
    }

    async mintTokens(amount) {
        try {
            if (!this.tokenId) {
                await this.createToken();
            }

            const tx = await new TokenMintTransaction()
                .setTokenId(this.tokenId)
                .setAmount(amount)
                .execute(this.client);
            
            const receipt = await tx.getReceipt(this.client);
            console.log(`Minted ${amount} tokens`);
            return receipt.status;
        } catch (error) {
            console.error("Error minting tokens:", error);
            throw error;
        }
    }

    async transferTokens(fromAccount, toAccount, amount, privateKey) {
        try {
            if (!this.tokenId) {
                await this.createToken();
            }

            const tx = await new TransferTransaction()
                .addTokenTransfer(this.tokenId, fromAccount, -amount)
                .addTokenTransfer(this.tokenId, toAccount, amount)
                .freezeWith(this.client);
            
            const signedTx = await tx.sign(PrivateKey.fromString(privateKey));
            const txResponse = await signedTx.execute(this.client);
            const receipt = await txResponse.getReceipt(this.client);
            
            console.log(`Transferred ${amount} tokens from ${fromAccount} to ${toAccount}`);
            return receipt.status;
        } catch (error) {
            console.error("Error transferring tokens:", error);
            throw error;
        }
    }

    async getTokenBalance(accountId) {
        try {
            if (!this.tokenId) {
                await this.createToken();
            }

            const balance = await new AccountBalanceQuery()
                .setAccountId(accountId)
                .execute(this.client);
            
            return balance.tokens._map.get(this.tokenId.toString()) || 0;
        } catch (error) {
            console.error("Error getting token balance:", error);
            throw error;
        }
    }

    async createNFT(metadata) {
        try {
            const tx = await new TokenCreateTransaction()
                .setTokenName("Genomic Data NFT")
                .setTokenSymbol("GDNFT")
                .setTokenType("NON_FUNGIBLE_UNIQUE")
                .setDecimals(0)
                .setInitialSupply(0)
                .setTreasuryAccountId(process.env.HEDERA_OPERATOR_ID)
                .setAdminKey(this.client.operatorPublicKey)
                .setSupplyKey(this.client.operatorPublicKey)
                .freezeWith(this.client);
            
            const txResponse = await tx.execute(this.client);
            const receipt = await txResponse.getReceipt(this.client);
            const tokenId = receipt.tokenId;
            
            // Mint NFT with metadata
            const mintTx = await new TokenMintTransaction()
                .setTokenId(tokenId)
                .setMetadata([Buffer.from(JSON.stringify(metadata))])
                .execute(this.client);
            
            const mintReceipt = await mintTx.getReceipt(this.client);
            
            return {
                tokenId: tokenId.toString(),
                serialNumber: mintReceipt.serials[0].toNumber()
            };
        } catch (error) {
            console.error("Error creating NFT:", error);
            throw error;
        }
    }
}

module.exports = new TokenService();