const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function populateMissingData() {
  const products = await prisma.product.findMany({ where: { OR: [{ color: null }, { rating: null }] } });
  console.log(`Found ${products.length} products with missing color/rating`);

  for (const product of products) {
    let color = product.color;
    let rating = product.rating;

    if (!color) {
      // Simple heuristic based on name/series
      const name = product.name.toLowerCase();
      if (name.includes('trắng') || name.includes('white')) color = 'Trắng';
      else if (name.includes('đen') || name.includes('black')) color = 'Đen';
      else if (name.includes('xanh') || name.includes('blue') || name.includes('xanh duong')) color = 'Xanh';
      else if (name.includes('đỏ') || name.includes('red')) color = 'Đỏ';
      else color = 'Khác';
    }

    if (!rating) {
      // Assign pseudo-rating based on series popularity
      const series = product.series.toLowerCase();
      if (series.includes('astrox') || series.includes('thruster')) rating = 4.8;
      else if (series.includes('nanoflare') || series.includes('axforce')) rating = 4.7;
      else rating = 4.5;
    }

    await prisma.product.update({
      where: { id: product.id },
      data: { color, rating }
    });
  }
  console.log('Finished updating missing data');
  await prisma.$disconnect();
}
populateMissingData().catch(console.error);
