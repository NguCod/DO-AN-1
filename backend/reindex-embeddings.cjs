const { PrismaClient } = require('@prisma/client');
const { embedQuery } = require('./src/ai/embeddingService');
const prisma = new PrismaClient();

async function reindexAll() {
  const products = await prisma.product.findMany();
  console.log(`Bắt đầu re-index ${products.length} sản phẩm...`);

  // Xóa cũ
  await prisma.$executeRaw`DELETE FROM "ProductEmbedding"`;

  for (const product of products) {
    const content = `${product.name} ${product.series} ${product.brand} ${product.playstyle}`;
    const embedding = await embedQuery(content);
    
    await prisma.$executeRaw`
      INSERT INTO "ProductEmbedding" (product_id, content, embedding)
      VALUES (${product.id}, ${content}, ${embedding}::vector)
    `;
  }
  
  console.log('Re-index hoàn tất!');
  await prisma.$disconnect();
}
reindexAll().catch(console.error);
