const { OpenAIClient } = require('@azure/openai');
const { ChromaClient } = require('chromadb');
const GenomicData = require('../models/GenomicData');
const { AzureKeyCredential } = require('@azure/core-auth');  // Correct import path


class SemanticKernel {
  constructor() {
    this.openaiClient = new OpenAIClient(
      process.env.AZURE_OPENAI_ENDPOINT,
      new AzureKeyCredential(process.env.AZURE_OPENAI_KEY)
    );
    this.embeddingDeployment = process.env.AZURE_OPENAI_EMBEDDING_DEPLOYMENT;
    this.chromaClient = new ChromaClient(process.env.CHROMA_DB_URL);
    this.collection = null;
    this.initializeCollection();
  }

  async initializeCollection() {
    try {
      this.collection = await this.chromaClient.getOrCreateCollection({
        name: "genomic_knowledge",
        embeddingFunction: {
          generate: async (texts) => {
            return await this.generateEmbeddings(texts);
          }
        }
      });
    } catch (error) {
      console.error('Error initializing Chroma collection:', error);
      throw error;
    }
  }

  async generateEmbeddings(text) {
    try {
      if (Array.isArray(text)) {
        const embeddings = await this.openaiClient.getEmbeddings(
          this.embeddingDeployment,
          text
        );
        return embeddings.data.map(e => e.embedding);
      } else {
        const response = await this.openaiClient.getEmbeddings(
          this.embeddingDeployment,
          [text]
        );
        return response.data[0].embedding;
      }
    } catch (error) {
      console.error('Error generating embeddings:', error);
      throw error;
    }
  }

  async indexGenomicData(genomicData) {
    try {
      if (!this.collection) await this.initializeCollection();

      const document = this.createDocument(genomicData);
      const embedding = await this.generateEmbeddings(document.content);

      await this.collection.add({
        ids: [genomicData._id.toString()],
        embeddings: [embedding],
        documents: [document.content],
        metadatas: [document.metadata]
      });

      console.log(`Indexed genomic data ${genomicData._id}`);
    } catch (error) {
      console.error('Error indexing genomic data:', error);
      throw error;
    }
  }

  createDocument(genomicData) {
    const significantVariants = genomicData.processedData.variants
      .filter(v => ['Pathogenic', 'Likely pathogenic'].includes(v.clinicalSignificance))
      .map(v => `${v.gene}:${v.proteinChange}`);

    const drugs = genomicData.molecularPhenotype.drugResponses
      .map(d => `${d.drug}: ${d.predictedResponse} (${(d.confidence * 100).toFixed(0)}% confidence)`);

    return {
      content: `Genomic Profile:
      Significant Variants: ${significantVariants.join(', ')}
      Drug Responses: ${drugs.join('\n')}
      Pathway Activations: ${genomicData.molecularPhenotype.pathwayActivations.map(p => p.pathway).join(', ')}`,
      metadata: {
        patientId: genomicData.patientId.toString(),
        genes: [...new Set(genomicData.processedData.variants.map(v => v.gene))],
        drugs: genomicData.molecularPhenotype.drugResponses.map(d => d.drug),
        conditions: genomicData.molecularPhenotype.diseaseRisks.map(d => d.condition),
        timestamp: genomicData.updatedAt.toISOString()
      }
    };
  }

  async semanticSearch(query, filters = {}, topK = 5) {
    try {
      if (!this.collection) await this.initializeCollection();

      const queryEmbedding = await this.generateEmbeddings(query);
      
      const results = await this.collection.query({
        queryEmbeddings: [queryEmbedding],
        nResults: topK,
        where: filters
      });

      return {
        documents: results.documents[0],
        distances: results.distances[0],
        metadatas: results.metadatas[0]
      };
    } catch (error) {
      console.error('Error in semantic search:', error);
      throw error;
    }
  }

  async augmentedGeneration(query, context) {
    try {
      const { documents, metadatas } = await this.semanticSearch(query);
      
      const knowledge = documents.map((doc, i) => 
        `SOURCE ${i+1}:\n${doc}\nMETADATA: ${JSON.stringify(metadatas[i])}`
      ).join('\n\n');

      const prompt = `As a genomic medicine expert, answer this query with the provided context:
      
      QUERY: ${query}
      
      CLINICAL CONTEXT: ${context}
      
      RELEVANT KNOWLEDGE:
      ${knowledge}
      
      Provide a comprehensive response that:
      1. Directly answers the query
      2. Cites relevant genomic evidence
      3. Considers the clinical context
      4. Provides actionable recommendations`;

      const response = await this.openaiClient.getChatCompletions(
        process.env.AZURE_OPENAI_DEPLOYMENT,
        [
          { role: "system", content: "You are a genomic medicine specialist." },
          { role: "user", content: prompt }
        ],
        { temperature: 0.3 }
      );

      return {
        answer: response.choices[0].message.content,
        sources: metadatas.map(m => ({
          patientId: m.patientId,
          genes: m.genes,
          drugs: m.drugs,
          timestamp: m.timestamp
        }))
      };
    } catch (error) {
      console.error('Error in augmented generation:', error);
      throw error;
    }
  }
}

module.exports = { SemanticKernel };  