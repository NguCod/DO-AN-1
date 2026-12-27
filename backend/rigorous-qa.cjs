const { PrismaClient } = require('@prisma/client');
const { classifyIntent } = require('./src/ai/intentRouter');
const { filterProductsByBudget } = require('./src/utils/productBudgetFilter');
const { parseBudget } = require('./src/utils/budgetParser');
const prisma = new PrismaClient();

async function rigorousTest() {
  const allProducts = await prisma.product.findMany({ include: { brand: true } });
  
  const testQueries = [
    "tầm giá từ 2tr2 đến 4tr6",
    "khoảng 3tr5-7tr",
    "dưới 6 triệu",
    "tầm 6 triệu",
    "trên 8 triệu",
    "có màu vàng hoặc đen không",
    "tôi thích màu trắng",
    "tôi muốn mua 1 vợt tầm 3 triệu và 1 ống cầu rẻ nhất",
    "sản phẩm nào là vợt rẻ nhất",
    "cầu rẻ nhất",
    "đánh giá của khách hàng về Astrox 100ZZ Kurenai như nào"
  ];

  console.log(`=== RIGOROUS CHATBOT QA TEST (${allProducts.length} products in DB) ===\n`);

  for (const q of testQueries) {
    console.log(`\n-----------------------------------------`);
    console.log(`QUERY: "${q}"`);
    const intent = classifyIntent(q);
    console.log(`Intent:`, intent);

    const budget = parseBudget(q);
    if (budget) {
      console.log(`Parsed Budget:`, budget);
      const filtered = filterProductsByBudget(allProducts, budget);
      console.log(`Matched products count: ${filtered.products.length}`);
      if (filtered.products.length > 0) {
        console.log(`Sample matches:`, filtered.products.slice(0, 3).map(p => `${p.name} (${p.price})`));
      } else {
        console.log(`WARNING: Budget filter returned 0 products! Check if DB has products in this range.`);
      }
    } else {
      console.log(`No direct budget constraint parsed.`);
    }

    // Check color queries
    if (q.includes('màu')) {
      const colorKeyword = q.includes('vàng') ? 'vàng' : q.includes('đen') ? 'đen' : q.includes('trắng') ? 'trắng' : '';
      if (colorKeyword) {
        const matches = allProducts.filter(p => (p.color || '').toLowerCase().includes(colorKeyword));
        console.log(`Products matching color '${colorKeyword}': ${matches.length}`);
        if (matches.length > 0) {
          console.log(`Sample:`, matches.slice(0, 3).map(p => `${p.name} [Color: ${p.color}]`));
        }
      }
    }

    // Check extremes (cheapest racket / cheapest shuttlecock)
    if (q.includes('vợt rẻ nhất')) {
      const rackets = allProducts.filter(p => p.category !== 'cau');
      rackets.sort((a, b) => (a.priceVnd || 0) - (b.priceVnd || 0));
      console.log(`Cheapest racket in DB:`, rackets[0] ? `${rackets[0].name} - ${rackets[0].price}` : 'None');
    }
    if (q.includes('cầu rẻ nhất')) {
      const shuttlecocks = allProducts.filter(p => p.category === 'cau');
      shuttlecocks.sort((a, b) => (a.priceVnd || 0) - (b.priceVnd || 0));
      console.log(`Cheapest shuttlecock in DB:`, shuttlecocks[0] ? `${shuttlecocks[0].name} - ${shuttlecocks[0].price}` : 'None');
    }
  }

  await prisma.$disconnect();
}

rigorousTest().catch(console.error);
