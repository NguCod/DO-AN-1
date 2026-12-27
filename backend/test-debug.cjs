const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkCheapestAndReview() {
  const all = await prisma.product.findMany();
  
  // Test cheapest query
  const rackets = all.filter(p => p.category !== 'cau');
  rackets.sort((a, b) => (a.priceVnd || 0) - (b.priceVnd || 0));
  console.log('Top 3 cheapest rackets in DB:');
  rackets.slice(0, 3).forEach(p => console.log(`- ${p.name}: ${p.priceVnd}đ [Color: ${p.color}]`));

  // Test cheapest silver color
  const silverRackets = rackets.filter(p => (p.color || '').toLowerCase().includes('bạc') || (p.color || '').toLowerCase().includes('silver'));
  console.log('\nTop cheapest silver/bạc rackets:');
  silverRackets.slice(0, 3).forEach(p => console.log(`- ${p.name}: ${p.priceVnd}đ [Color: ${p.color}]`));

  // Test review field for Astrox 01 Clear or Nanoflare 001 Clear
  const target = all.find(p => p.name.includes('Astrox 01 Clear') || p.name.includes('Nanoflare 001 Clear'));
  if (target) {
    console.log(`\nTarget product: ${target.name}`);
    console.log(`Evaluate field in DB:`, target.evaluate);
  } else {
    console.log('\nTarget product not found');
  }

  await prisma.$disconnect();
}
checkCheapestAndReview().catch(console.error);
