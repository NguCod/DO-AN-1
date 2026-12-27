const { PrismaClient } = require('@prisma/client');
const { classifyIntent } = require('./src/ai/intentRouter');
const { resolveBudget } = require('./src/utils/budgetResolver');
const { filterProductsByBudget } = require('./src/utils/productBudgetFilter');
const prisma = new PrismaClient();

async function testUserScenario() {
  const message = "toi muon tim mua vot tam 6tr mau bac hoac den";
  console.log(`Query: "${message}"`);

  const budget = resolveBudget(message, []);
  console.log('Parsed Budget:', budget);

  let allProducts = await prisma.product.findMany({ include: { brand: true } });

  // Color filtering logic matching llmService.ts
  const normMessage = message.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const filteredByColor = allProducts.filter(p => {
    const pColor = (p.color || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if ((normMessage.includes('bac') || normMessage.includes('silver')) && (pColor.includes('bac') || pColor.includes('silver'))) return true;
    if ((normMessage.includes('den') || normMessage.includes('black')) && (pColor.includes('den') || pColor.includes('black'))) return true;
    return false;
  });

  console.log(`Matched color products: ${filteredByColor.length}`);

  const filterResult = filterProductsByBudget(filteredByColor, budget);
  const products = filterResult.products.slice(0, 5);

  console.log('\nTop 5 recommended products (closest to 6M with color Bạc/Đen):');
  products.forEach(p => console.log(`- [ID ${p.id}] ${p.name}: ${p.priceVnd.toLocaleString('vi-VN')}đ [Color: ${p.color}]`));

  await prisma.$disconnect();
}

testUserScenario().catch(console.error);
