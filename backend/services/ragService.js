const { ChromaClient } = require('chromadb');
const GenomicData = require('../models/GenomicData');
const Patient = require('../models/Patient');
const { generateEmbeddings } = require('../utils/semanticKernel');

class RAGService {
  constructor() {
    this.client = new ChromaClient(process.env.CHROMA_DB_URL);
    this.collectionName = "genomic_knowledge";
    this.initializeCollection();
  }

  async initializeCollection() {
    try {
      this.collection = await this.client.getOrCreateCollection({
        name: this.collectionName,
        embeddingFunction: {
          generate: async (texts) => {
            return await generateEmbeddings(texts);
          }
        }
      });
    } catch (error) {
      console.error('Error initializing Chroma:', error);
      throw error;
    }
  }

  async indexGenomicData(genomicDataId) {
    try {
      const genomicData = await GenomicData.findById(genomicDataId)
        .populate('patientId');
      
      if (!genomicData) {
        throw new Error('Genomic data not found');
      }

      const document = this.createDocument(genomicData);
      const embeddings = await generateEmbeddings(document.content);

      await this.collection.add({
        ids: [genomicData._id.toString()],
        embeddings: [embeddings],
        documents: [document.content],
        metadatas: [document.metadata]
      });

      console.log(`Indexed genomic data ${genomicData._id}`);
    } catch (error) {
      console.error('Error indexing data:', error);
      throw error;
    }
  }

  createDocument(genomicData) {
    const significantVariants = genomicData.processedData.variants
      .filter(v => ['Pathogenic', 'Likely pathogenic'].includes(v.clinicalSignificance))
      .map(v => `${v.gene}:${v.proteinChange}`);

    const drugs = genomicData.molecularPhenotype.drugResponses
      .map(d => `${d.drug}: ${d.predictedResponse} (${(d.confidence * 100).toFixed(0)}%)`);

    return {
      content: `Patient: ${genomicData.patientId.firstName} ${genomicData.patientId.lastName}
Diagnosis: ${genomicData.patientId.primaryDiagnosis}
Significant Variants: ${significantVariants.join(', ')}
Drug Responses: ${drugs.join('\n')}
Pathways: ${genomicData.molecularPhenotype.pathwayActivations.map(p => p.pathway).join(', ')}`,
      metadata: {
        patientId: genomicData.patientId._id.toString(),
        diagnosis: genomicData.patientId.primaryDiagnosis,
        genes: [...new Set(genomicData.processedData.variants.map(v => v.gene))],
        drugs: genomicData.molecularPhenotype.drugResponses.map(d => d.drug),
        timestamp: genomicData.updatedAt.toISOString()
      }
    };
  }

  async queryGenomicKnowledge(query, filters = {}, topK = 5) {
    try {
      if (!this.collection) {
        await this.initializeCollection();
      }

      const queryEmbedding = await generateEmbeddings(query);
      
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
      console.error('Error querying knowledge:', error);
      throw error;
    }
  }

  async augmentedGeneration(query, clinicalContext) {
    try {
      // Step 1: Retrieve relevant documents
      const { documents, metadatas } = await this.queryGenomicKnowledge(query);
      
      // Step 2: Build context
      const context = documents.map((doc, i) => 
        `SOURCE ${i+1}:\n${doc}\nMETADATA: ${JSON.stringify(metadatas[i])}`
      ).join('\n\n');

      // Step 3: Generate response with context
      const prompt = `As a genomic medicine expert, answer this query:
      
      QUERY: ${query}
      
      CLINICAL CONTEXT: ${clinicalContext}
      
      RELEVANT KNOWLEDGE:
      ${context}
      
      Provide a comprehensive response with:
      1. Direct answer to query
      2. Relevant genomic evidence
      3. Clinical interpretation
      4. Citations to sources`;

      const response = await openai.createChatCompletion({
        model: "gpt-4",
        messages: [
          { role: "system", content: "You are a genomic medicine consultant." },
          { role: "user", content: prompt }
        ],
        temperature: 0.3
      });

      return {
        answer: response.data.choices[0].message.content,
        sources: metadatas.map(m => ({
          patientId: m.patientId,
          diagnosis: m.diagnosis,
          timestamp: m.timestamp
        }))
      };
    } catch (error) {
      console.error('Error in augmented generation:', error);
      throw error;
    }
  }
}

module.exports = new RAGService();