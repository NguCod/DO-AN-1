
const EMBEDDING_MODEL = 'gemini-embedding-001'
export const EMBEDDING_DIMENSIONS = 768

type EmbeddingTask = 'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY'

function getApiKeys(): string[] {
  const keysEnv = process.env.GEMINI_API_KEYS
  const singleKey = process.env.GEMINI_API_KEY

  if (keysEnv?.trim()) {
    return keysEnv.split(',').map(key => key.trim()).filter(Boolean)
  }

  if (singleKey?.trim()) {
    return [singleKey.trim()]
  }

  return []
}

/**
 * Generate an embedding vector for product data or user queries.
 */
export async function generateEmbedding(
  text: string,
  taskType: EmbeddingTask
): Promise<number[]> {
  if (!text || !text.trim()) {
    throw new Error('Embedding text cannot be empty')
  }

  const apiKeys = getApiKeys()

  if (apiKeys.length === 0) {
    throw new Error('Missing GEMINI_API_KEY or GEMINI_API_KEYS')
  }

  // Dynamic import để tương thích với @google/genai (ES Module)
  const { GoogleGenAI } = await import('@google/genai')

  let lastError: unknown

  for (const apiKey of apiKeys) {
    try {
      const ai = new GoogleGenAI({ apiKey })

      const response = await ai.models.embedContent({
        model: EMBEDDING_MODEL,
        contents: text,
        config: {
          taskType,
          outputDimensionality: EMBEDDING_DIMENSIONS,
        },
      })

      const values = response.embeddings?.[0]?.values

      if (!values || values.length !== EMBEDDING_DIMENSIONS) {
        throw new Error('Gemini returned an invalid embedding vector')
      }

      return values
    } catch (error) {
      lastError = error
    }
  }

  throw new Error(
    `Failed to generate embedding: ${
      lastError instanceof Error ? lastError.message : 'Unknown error'
    }`
  )
}

/**
 * Generate an embedding for a product description.
 */
export function embedProduct(text: string): Promise<number[]> {
  return generateEmbedding(text, 'RETRIEVAL_DOCUMENT')
}

/**
 * Generate an embedding for a customer's question.
 */
export function embedQuery(text: string): Promise<number[]> {
  return generateEmbedding(text, 'RETRIEVAL_QUERY')
}
