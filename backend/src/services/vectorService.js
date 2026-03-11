const { GoogleGenerativeAI } = require('@google/generative-ai');
const { Pinecone } = require('@pinecone-database/pinecone');

class VectorService {
  constructor() {
    this.genAI = process.env.GEMINI_API_KEY ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) : null;
    this.pinecone = process.env.PINECONE_API_KEY ? new Pinecone({ apiKey: process.env.PINECONE_API_KEY }) : null;
    this.indexName = process.env.PINECONE_INDEX || 'creditintel';
  }

  isConfigured() {
    return this.genAI !== null && this.pinecone !== null;
  }

  /**
   * Gets embedding vector for a text chunk using Gemini's text-embedding-004 model
   */
  async _getEmbedding(text) {
    const model = this.genAI.getGenerativeModel({ model: 'text-embedding-004' });
    const result = await model.embedContent(text);
    return result.embedding.values;
  }

  /**
   * Chunks text, gets embeddings, and upserts to Pinecone
   */
  async processAndStoreDocument(text, companyId, companyName) {
    if (!this.isConfigured()) {
      console.log('Vector DB not configured, skipping document indexing.');
      return false;
    }

    try {
      console.log(`Starting vectorization for company: ${companyName}`);
      
      // Simple chunking (roughly 1000 characters per chunk)
      const chunks = text.match(/.{1,1000}(\s|$)/g) || [text];
      
      const index = this.pinecone.index(this.indexName);
      const vectors = [];

      // Process in batches to avoid rate limits
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        if (!chunk.trim()) continue;

        const embedding = await this._getEmbedding(chunk);

        vectors.push({
          id: `${companyId}-chunk-${i}`,
          values: embedding,
          metadata: {
            companyId,
            companyName,
            text: chunk
          }
        });
      }

      if (vectors.length > 0) {
        // Upsert in batches of 100
        for (let i = 0; i < vectors.length; i += 100) {
          const batch = vectors.slice(i, i + 100);
          await index.upsert(batch);
        }
        console.log(`Successfully stored ${vectors.length} vectors in Pinecone for ${companyName}`);
      }

      return true;
    } catch (err) {
      console.error('Error storing document in Pinecone:', err.message);
      return false;
    }
  }

  /**
   * Queries Pinecone for context related to a question
   */
  async queryContext(question, companyId) {
    if (!this.isConfigured()) return '';

    try {
      const queryEmbedding = await this._getEmbedding(question);
      const index = this.pinecone.index(this.indexName);

      const queryResponse = await index.query({
        vector: queryEmbedding,
        topK: 3,
        filter: { companyId: { $eq: companyId } },
        includeMetadata: true
      });

      if (!queryResponse.matches || queryResponse.matches.length === 0) return '';

      // Combine the retrieved text chunks
      return queryResponse.matches.map(m => m.metadata.text).join('\n---\n');
    } catch (err) {
      console.error('Error querying Pinecone:', err.message);
      return '';
    }
  }
}

module.exports = new VectorService();
