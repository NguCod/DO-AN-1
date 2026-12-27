const { PrismaClient } = require('@prisma/client');
const { classifyIntent } = require('./src/ai/intentRouter');
const { retrieveProductsByVector } = require('./src/ai/retrievalService');
const fs = require('fs');

const prisma = new PrismaClient();

async function runQA() {
  const allProducts = await prisma.product.findMany();
  const results = [];

  console.log(`Bắt đầu QA cho ${allProducts.length} sản phẩm...`);

  for (const product of allProducts) {
    const query = `Cho mình biết thông tin về ${product.name}`;
    const intent = classifyIntent(query);
    
    // Test RAG
    const ragResult = await retrieveProductsByVector(query, 5);
    const found = ragResult.some(r => r.product.id === product.id);

    results.push({
      productId: product.id,
      productName: product.name,
      intent: intent.intent,
      needsProducts: intent.needsProducts,
      ragFound: found,
      similarity: found ? ragResult.find(r => r.product.id === product.id).similarity : 0
    });
  }

  fs.writeFileSync('qa-results.json', JSON.stringify(results, null, 2));
  console.log('Đã hoàn thành. Kết quả lưu tại qa-results.json');
  await prisma.$disconnect();
}

runQA().catch(console.error);
