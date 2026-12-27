// Test script to verify conversational color-cheapest queries and evaluation matching
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function runQA() {
  const all = await prisma.product.findMany();

  // Test 1: "vợt màu bạc rẻ nhất"
  const silverRackets = all.filter(p => p.category !== 'cau' && (p.color || '').toLowerCase().includes('bạc'));
  silverRackets.sort((a, b) => (a.priceVnd || 0) - (b.priceVnd || 0));
  console.log('Cheapest silver racket:', silverRackets[0] ? `${silverRackets[0].name} - ${silverRackets[0].priceVnd}đ` : 'None');

  // Test 2: Review matching for Astrox 01 Clear
  const target = all.find(p => p.name.toLowerCase().includes('astrox 01 clear'));
  console.log('Astrox 01 Clear review data present:', Boolean(target && target.evaluate));
  if (target) {
    console.log('Review snippet:', target.evaluate.substring(0, 100));
  }

  await prisma.$disconnect();
}
runQA().catch(console.error);
