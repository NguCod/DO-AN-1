const { PrismaClient } = require('@prisma/client');
const { handleChatMessage } = require('./src/ai/llmService');
const prisma = new PrismaClient();

async function testPronounMultiTurn() {
  console.log('=== MULTI-TURN PRONOUN CONTEXT TEST ===\n');

  // Turn 1: User asks about reviews for Axforce 80 Light
  const history1 = [
    { role: 'user', content: 'đánh giá của người mua về axforce 80 light như thế nào' },
    { role: 'assistant', content: 'Cửa hàng hiện có sản phẩm Axforce 80 Light với nhận xét 5/5 sao: Thiết kế đẹp, cầm chắc tay, phù hợp tập luyện.' }
  ];

  // Turn 2: User asks "thế sản phẩm này được mấy sao"
  console.log('Simulating Turn 2: "thế sản phẩm này được mấy sao"');
  const res = await handleChatMessage('thế sản phẩm này được mấy sao', history1);
  console.log('\nChatbot Response:');
  console.log(res.message);
  console.log('\nReturned Products:');
  res.products.forEach(p => console.log(`- [ID ${p.id}] ${p.name}`));

  await prisma.$disconnect();
}

testPronounMultiTurn().catch(console.error);
