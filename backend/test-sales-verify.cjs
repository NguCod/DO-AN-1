const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function test() {
  const topSales = await prisma.product.findMany({
    orderBy: { salesCount: 'desc' },
    take: 5,
    include: { brand: true },
  });
  console.log('Top 5 best-selling products in DB:');
  topSales.forEach(p => console.log(`- ${p.name} (${p.brand.name}): salesCount=${p.salesCount?.toLocaleString('vi-VN')}, price=${p.price}`));

  const shuttle = await prisma.product.findFirst({ where: { category: 'cau' } });
  console.log('Sample shuttlecock salesCount:', shuttle?.name, shuttle?.salesCount);
}

test().catch(console.error).finally(() => prisma.$disconnect());
