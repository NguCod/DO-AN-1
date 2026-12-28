const { PrismaClient } = require('@prisma/client');
const { handleChatMessage } = require('./src/ai/llmService');
const prisma = new PrismaClient();

async function testCheapestQueries() {
  console.log('=== TEST CHEAPEST QUERIES ===\n');

  // Test 1: "vợt nào là rẻ nhất"
  const res1 = await handleChatMessage('vợt nào là rẻ nhất', []);
  console.log('Query: "vợt nào là rẻ nhất"');
  console.log('Message:', res1.message);
  console.log('Products:', res1.products.map(p => `${p.name} (${p.price})`));

  // Test 2: "cầu nào là rẻ nhất"
  const res2 = await handleChatMessage('cầu nào là rẻ nhất', []);
  console.log('\nQuery: "cầu nào là rẻ nhất"');
  console.log('Message:', res2.message);
  console.log('Products:', res2.products.map(p => `${p.name} (${p.price})`));

  await prisma.$disconnect();
}

testCheapestQueries().catch(console.error);
