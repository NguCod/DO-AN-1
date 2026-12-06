const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash('admin123', 10);
  console.log('New hash:', hashedPassword);
  
  // Upsert admin user
  const admin = await prisma.user.upsert({
    where: { email: 'admin@acebadminton.vn' },
    update: { 
      password: hashedPassword,
      role: 'admin',
      name: 'Admin'
    },
    create: {
      email: 'admin@acebadminton.vn',
      name: 'Admin',
      password: hashedPassword,
      role: 'admin'
    }
  });
  
  console.log('Admin user created/updated:', admin.email, admin.id, admin.role);
  await prisma.$disconnect();
}

main().catch(e => { console.error(e); process.exit(1); });