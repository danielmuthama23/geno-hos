const { Client, FileCreateTransaction, FileAppendTransaction, FileContentsQuery, Hbar, PrivateKey, TopicCreateTransaction, TopicMessageSubmitTransaction, TopicMessageQuery, TokenCreateTransaction, TokenAssociateTransaction, TokenMintTransaction, TransferTransaction } = require("@hashgraph/sdk");

let client;
let hcsTopicId;
let htsTokenId;
let hfsFileId;

async function initHedera() {
  try {
    // Create Hedera client
    client = Client.forName(process.env.HEDERA_NETWORK);
    client.setOperator(
      process.env.HEDERA_OPERATOR_ID,
      process.env.HEDERA_OPERATOR_KEY
    );

    // Create HCS topic for genomic data updates
    const topicCreateTx = await new TopicCreateTransaction()
      .execute(client);
    const topicCreateRx = await topicCreateTx.getReceipt(client);
    hcsTopicId = topicCreateRx.topicId;
    console.log(`HCS Topic created: ${hcsTopicId}`);

    // Create HTS token for data sharing incentives
    const tokenCreateTx = await new TokenCreateTransaction()
      .setTokenName("GenoHos Research Token")
      .setTokenSymbol("GHRT")
      .setDecimals(0)
      .setInitialSupply(1000000)
      .setTreasuryAccountId(process.env.HEDERA_OPERATOR_ID)
      .execute(client);
    const tokenCreateRx = await tokenCreateTx.getReceipt(client);
    htsTokenId = tokenCreateRx.tokenId;
    console.log(`HTS Token created: ${htsTokenId}`);

    // Create HFS file for storing genomic reference data
    const fileCreateTx = await new FileCreateTransaction()
      .setContents("Genomic reference data initialization")
      .setMaxTransactionFee(new Hbar(2))
      .execute(client);
    const fileCreateRx = await fileCreateTx.getReceipt(client);
    hfsFileId = fileCreateRx.fileId;
    console.log(`HFS File created: ${hfsFileId}`);

  } catch (error) {
    console.error("Error initializing Hedera:", error);
    throw error;
  }
}

function getHederaClient() {
  if (!client) throw new Error("Hedera client not initialized");
  return client;
}

function getHCSTopicId() {
  if (!hcsTopicId) throw new Error("HCS topic not initialized");
  return hcsTopicId;
}

function getHTSTokenId() {
  if (!htsTokenId) throw new Error("HTS token not initialized");
  return htsTokenId;
}

function getHFSFileId() {
  if (!hfsFileId) throw new Error("HFS file not initialized");
  return hfsFileId;
}

module.exports = {
  initHedera,
  getHederaClient,
  getHCSTopicId,
  getHTSTokenId,
  getHFSFileId
};