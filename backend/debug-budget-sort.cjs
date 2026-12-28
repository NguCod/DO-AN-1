const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function debugBudgetSort() {
  const all = await prisma.product.findMany({ include: { brand: true } });
  
  // Query: "toi muon tim mua vot tam 6tr mau bac hoac den"
  // Target amount: 6.000.000 VND
  const target = 6000000;
  
  // Filter by color: bạc or đen
  const colorFiltered = all.filter(p => {
    const c = (p.color || '').toLowerCase();
    return c.includes('bạc') || c.includes('đen') || c.includes('silver') || c.includes('black');
  });

  console.log(`Total color matched (Bạc/Đen): ${colorFiltered.length}`);

  // Sort by closest to target 6M
  colorFiltered.sort((a, b) => Math.abs(a.priceVnd - target) - Math.abs(b.priceVnd - target));

  console.log('\nTop 5 closest to 6M (Bạc/Đen):');
  colorFiltered.slice(0, 5).forEach(p => console.log(`- ${p.name}: ${p.priceVnd.toLocaleString('vi-VN')}đ [Color: ${p.color}] (Diff: Math.abs(${p.priceVnd} - ${target}) = ${Math.abs(p.priceVnd - target).toLocaleString('vi-VN')}đ)`));

  await prisma.$disconnect();
}
debugBudgetSort().catch(console.error);
