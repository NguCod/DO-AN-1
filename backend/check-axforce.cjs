const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkAxforce80Light() {
  const all = await prisma.product.findMany();
  const axforce80Light = all.find(p => p.name.toLowerCase().includes('axforce 80 light') || p.name.toLowerCase().includes('axforce 80'));
  console.log('Search for Axforce 80 Light:');
  if (axforce80Light) {
    console.log(`Found: [ID ${axforce80Light.id}] ${axforce80Light.name}`);
    console.log(`Rating: ${axforce80Light.rating}`);
    console.log(`Evaluate: "${axforce80Light.evaluate}"`);
  } else {
    console.log('Not found Axforce 80 Light in DB');
    console.log('All Axforce products in DB:');
    all.filter(p => p.name.toLowerCase().includes('axforce')).forEach(p => console.log(`- ${p.name}`));
  }
  await prisma.$disconnect();
}
checkAxforce80Light().catch(console.error);
