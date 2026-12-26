
import { Prisma, PrismaClient } from '@prisma/client'
import { embedQuery, EMBEDDING_DIMENSIONS } from './embeddingService'

const prisma = new PrismaClient()

type VectorSearchRow = {
  product_id: number
  content: string
  similarity: number
}

/**
 * Tìm sản phẩm phù hợp bằng tìm kiếm vector (pgvector).
 */
export async function retrieveProductsByVector(
  query: string,
  limit: number = 8,
  minSimilarity: number = 0.3
) {
  if (!query?.trim()) {
    return []
  }

  try {
    // Giới hạn số lượng sản phẩm cần tìm.
    const safeLimit = Math.max(1, Math.min(Math.floor(limit), 20))

    // Bước 1: Chuyển câu hỏi thành vector 768 chiều.
    const embedding = await embedQuery(query)

    if (embedding.length !== EMBEDDING_DIMENSIONS) {
      return []
    }

    const vectorLiteral = `[${embedding.join(',')}]`

    // Bước 2: Tìm các sản phẩm gần nghĩa nhất.
    const rows = await prisma.$queryRaw<VectorSearchRow[]>(Prisma.sql`
      SELECT
        "product_id",
        "content",
        (1 - ("embedding" <=> ${vectorLiteral}::vector))::float8 AS similarity
      FROM "ProductEmbedding"
      WHERE (1 - ("embedding" <=> ${vectorLiteral}::vector)) >= ${minSimilarity}
      ORDER BY "embedding" <=> ${vectorLiteral}::vector
      LIMIT ${safeLimit}
    `)

    if (rows.length === 0) {
      return []
    }

    // Bước 3: Lấy thông tin sản phẩm từ bảng Product.
    const productIds = [...new Set(rows.map(row => row.product_id))]

    const products = await prisma.product.findMany({
      where: {
        id: { in: productIds }
      },
      include: {
        brand: true
      }
    })

    // Bước 4: Giữ nguyên thứ tự tìm kiếm vector.
    const productMap = new Map(
      products.map(product => [product.id, product])
    )

    return rows
      .map(row => {
        const product = productMap.get(row.product_id)

        if (!product) {
          return null
        }

        return {
          product,
          content: row.content,
          similarity: row.similarity
        }
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
  } catch (err) {
    // Fallback gracefully if pgvector table or extension is not present
    return []
  }
}
