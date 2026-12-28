const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const products = await prisma.product.findMany();
  console.log(`Found ${products.length} products. Generating sales counts...`);

  // Rules:
  // - Range: 12,470 to 2,655,736
  // - Inversely proportional to price: cheaper -> more sales; expensive -> fewer sales
  // - Peak (bán chạy nhất) in 1,000,000 to 2,500,000 range
  
  // Find min and max price across all products to normalize
  const prices = products.map(p => p.priceVnd || 1000000);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);

  for (const p of products) {
    const price = p.priceVnd || 1000000;
    // Invert price ratio: 0 (most expensive) to 1 (cheapest)
    const priceRatio = 1 - (price - minPrice) / (maxPrice - minPrice || 1);
    
    // Base sales count inverse to price: from 25,000 up to 2,200,000
    let sales = Math.round(25000 + priceRatio * 2175000);

    // Boost products in the 1M - 2.5M sweet spot to peak (bán chạy nhất)
    if (price >= 1000000 && price <= 2500000) {
      sales = Math.round(sales * 1.15 + 350000);
    }

    // Add deterministic pseudo-random variance based on product ID so products have distinct counts
    const seed = (p.id * 9301 + 49297) % 233280;
    const variance = (seed / 233280) * 200000 - 100000;
    sales = Math.round(sales + variance);

    // Clamp to [12470, 2655736]
    sales = Math.max(12470, Math.min(2655736, sales));

    await prisma.product.update({
      where: { id: p.id },
      data: { salesCount: sales },
    });
    console.log(`[ID ${p.id}] ${p.name} (${p.price}): salesCount = ${sales.toLocaleString('vi-VN')}`);
  }

  console.log('Successfully updated all products with salesCount!');
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
