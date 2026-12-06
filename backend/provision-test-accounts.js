const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function provisionTestAccounts() {
  console.log('Provisioning dedicated test accounts...');

  const adminEmail = 'admin.test@acebadminton.local';
  const adminPass = 'AceAdmin@2026!';
  const adminHashed = await bcrypt.hash(adminPass, 10);

  const customerEmail = 'customer.test@acebadminton.local';
  const customerPass = 'AceCustomer@2026!';
  const customerHashed = await bcrypt.hash(customerPass, 10);

  // 1. Admin Test Account
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (existingAdmin) {
    await prisma.user.update({
      where: { email: adminEmail },
      data: {
        password: adminHashed,
        role: 'admin',
        name: 'Test Administrator',
      },
    });
    console.log(`[UPDATED] Admin test account: ${adminEmail} (role: admin)`);
  } else {
    await prisma.user.create({
      data: {
        email: adminEmail,
        name: 'Test Administrator',
        password: adminHashed,
        role: 'admin',
      },
    });
    console.log(`[CREATED] Admin test account: ${adminEmail} (role: admin)`);
  }

  // 2. Customer Test Account
  const existingCustomer = await prisma.user.findUnique({ where: { email: customerEmail } });
  if (existingCustomer) {
    await prisma.user.update({
      where: { email: customerEmail },
      data: {
        password: customerHashed,
        role: 'customer',
        name: 'Test Customer',
      },
    });
    console.log(`[UPDATED] Customer test account: ${customerEmail} (role: customer)`);
  } else {
    await prisma.user.create({
      data: {
        email: customerEmail,
        name: 'Test Customer',
        password: customerHashed,
        role: 'customer',
      },
    });
    console.log(`[CREATED] Customer test account: ${customerEmail} (role: customer)`);
  }
}

provisionTestAccounts()
  .then(() => {
    console.log('Test accounts provisioning complete.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Error provisioning test accounts:', err);
    process.exit(1);
  });
