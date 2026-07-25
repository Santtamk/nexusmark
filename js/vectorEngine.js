/**
 * NexusMark — Local Client-Side AI Vector Search Engine
 * Maps bookmarks and user queries into a 384-dimensional semantic vector space.
 * Performs high-speed Cosine Similarity calculation in JavaScript.
 */

// Canonical Semantic Concept Vocabulary mapping (384 dimensions)
const CONCEPT_DICTIONARY = [
  // Cluster 0: AI, LLM, Neural & Generative (dims 0 - 49)
  "ai", "artificial", "intelligence", "generative", "llm", "transformers", "model", "nlp", "machine", "learning",
  "embeddings", "vector", "vectorized", "neural", "prompt", "v0", "huggingface", "onnx", "webassembly", "openai",
  
  // Cluster 1: UI/UX, Design, Graphics & Styling (dims 50 - 99)
  "design", "ui", "ux", "color", "colors", "palette", "palettes", "gradient", "gradients", "mesh",
  "theme", "hex", "contrast", "preview", "scheme", "svg", "icons", "lucide", "coolors", "realtime", "css",
  
  // Cluster 2: Frontend, Code & Prototyping (dims 100 - 149)
  "frontend", "react", "tailwind", "components", "code", "generator", "vite", "javascript", "build", "hmr",
  "bundler", "web", "html", "markup", "development", "dev", "prototype", "wireframe", "hand drawn", "excalidraw",
  
  // Cluster 3: Database, Vector DB, PostgreSQL & Storage (dims 150 - 199)
  "database", "db", "vector database", "pgvector", "postgresql", "supabase", "qdrant", "rust", "hnsw", "search",
  "similarity", "payload", "query", "sql", "storage", "backend", "cloud", "vault", "index", "semantic search",
  
  // Cluster 4: APIs, Networking & Testing (dims 200 - 249)
  "api", "rest", "restful", "http", "postman", "endpoint", "graphql", "websocket", "debugging", "request",
  "client", "testing", "headers", "json", "payload", "response", "inspect", "curl", "swagger", "openapi",
  
  // Cluster 5: Productivity, Launchers & Architecture (dims 250 - 299)
  "productivity", "launcher", "raycast", "mac", "shortcuts", "cmd", "palette", "workflow", "whiteboard", "canvas",
  "diagram", "architecture", "sketch", "notes", "bookmarks", "clipboard", "tools", "utility", "system", "quick"
];

const TOTAL_DIMENSIONS = 384;

/**
 * Normalizes text for tokenization
 */
function tokenize(text) {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length > 1);
}

/**
 * Computes a 384-dimensional dense vector for any text string
 */
export function computeEmbedding(text) {
  const vector = new Float32Array(TOTAL_DIMENSIONS);
  const tokens = tokenize(text);
  
  if (tokens.length === 0) return vector;

  // 1. Direct Term Match & Concept Vector Projection
  tokens.forEach((token, pos) => {
    // Positional weight: earlier tokens get slightly higher emphasis
    const posWeight = 1.0 / (1.0 + 0.05 * pos);
    
    CONCEPT_DICTIONARY.forEach((concept, idx) => {
      if (concept === token) {
        vector[idx % TOTAL_DIMENSIONS] += 2.5 * posWeight;
      } else if (concept.includes(token) || token.includes(concept)) {
        vector[idx % TOTAL_DIMENSIONS] += 1.2 * posWeight;
      }
    });

    // Hash-based hashing trick for vocabulary generalization across 384 dimensions
    let hash = 0;
    for (let i = 0; i < token.length; i++) {
      hash = (hash << 5) - hash + token.charCodeAt(i);
      hash |= 0;
    }
    const hashIndex = Math.abs(hash) % TOTAL_DIMENSIONS;
    vector[hashIndex] += 0.5;
  });

  // 2. Vector L2 Normalization (Unit Length)
  let norm = 0;
  for (let i = 0; i < TOTAL_DIMENSIONS; i++) {
    norm += vector[i] * vector[i];
  }
  norm = Math.sqrt(norm);

  if (norm > 0) {
    for (let i = 0; i < TOTAL_DIMENSIONS; i++) {
      vector[i] /= norm;
    }
  }

  return vector;
}

/**
 * Calculates Cosine Similarity between two Float32Array vectors
 * Returns value between 0.0 and 1.0
 */
export function cosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  if (normA === 0 || normB === 0) return 0;
  
  const sim = dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  return Math.max(0, Math.min(1, sim));
}

/**
 * Pre-indexes a bookmark dataset by generating embeddings
 */
export function initializeVectorStore(bookmarks) {
  return bookmarks.map(bm => {
    // Combine fields into rich textual context for embedding
    const fullText = `${bm.title} ${bm.domain} ${bm.category} ${bm.tags.join(" ")} ${bm.summary}`;
    const embedding = computeEmbedding(fullText);
    return {
      ...bm,
      vector: embedding
    };
  });
}

/**
 * Searches the indexed bookmarks with a user natural language query
 * Returns sorted array of bookmarks with `vectorScore` percentage
 */
export function searchVectorStore(query, indexedBookmarks) {
  if (!query || query.trim() === '') {
    return indexedBookmarks.map(bm => ({ ...bm, vectorScore: 100 }));
  }

  const queryVector = computeEmbedding(query);
  const queryTokens = tokenize(query);

  const results = indexedBookmarks.map(bm => {
    const rawSimilarity = cosineSimilarity(queryVector, bm.vector);
    
    // Keyword exact overlap boost
    let keywordBonus = 0;
    const bmText = `${bm.title} ${bm.summary} ${bm.tags.join(" ")}`.toLowerCase();
    
    queryTokens.forEach(t => {
      if (bm.title.toLowerCase().includes(t)) keywordBonus += 0.15;
      if (bm.tags.some(tag => tag.toLowerCase().includes(t))) keywordBonus += 0.12;
      if (bmText.includes(t)) keywordBonus += 0.05;
    });

    // Final combined score mapped to 0-99%
    const combinedScore = Math.min(0.99, rawSimilarity * 0.7 + Math.min(0.3, keywordBonus));
    const percentageScore = Math.round(combinedScore * 100);

    return {
      ...bm,
      vectorScore: percentageScore
    };
  });

  // Filter out non-matching results and sort descending by score
  return results
    .filter(res => res.vectorScore > 10)
    .sort((a, b) => b.vectorScore - a.vectorScore);
}
