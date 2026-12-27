const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testFixes() {
  const all = await prisma.product.findMany();
  
  // 1. Cheapest silver query test
  const silverMatches = all.filter(p => p.category !== 'cau' && (p.color || '').toLowerCase().includes('bạc'));
  silverMatches.sort((a, b) => (a.priceVnd || 0) - (b.priceVnd || 0));
  console.log('Cheapest silver racket:', silverMatches[0] ? `${silverMatches[0].name} (${silverMatches[0].priceVnd}đ)` : 'None');

  // 2. Review query test for Astrox 01 Clear
  const astrox01 = all.find(p => p.name.includes('Astrox 01 Clear'));
  if (astrox01) {
    console.log('\nAstrox 01 Clear evaluate field:', astrox01.evaluate);
  }

  await prisma.$disconnect();
}
testFixes().catch(console.error);
