const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
prisma.user.findMany({ where: { role: 'admin' } }).then(users => {
  console.log('Admin users:', JSON.stringify(users, null, 2));
  prisma.$disconnect();
});