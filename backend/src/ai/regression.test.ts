import { PrismaClient } from '@prisma/client';
import { handleChatMessage } from './llmService';

const prisma = new PrismaClient();

async function runRegressionTests() {
  console.log('--- Starting Regression Tests ---');
  
  const testCases = [
    { query: 'Vợt cầu lông tầm 6 triệu', budget: 6000000, desc: 'Around 6M budget' },
    { query: 'Vợt tối đa 3 triệu', budget: 3000000, desc: 'Max 3M budget' },
    { query: 'Vợt rẻ nhất', budget: 0, desc: 'Cheapest' },
    { query: 'Vợt tấn công', budget: 0, desc: 'Style: Attack' }
  ];

  for (const tc of testCases) {
    console.log(`\nTesting: ${tc.desc} ("${tc.query}")`);
    try {
      const result = await handleChatMessage(tc.query, [], { budget: tc.budget });
      console.log('Chatbot response:', result.message);
      console.log('Products recommended:', result.products.length);
      result.products.forEach(p => {
        console.log(` - ${p.name}: ${p.price}`);
      });
    } catch (e) {
      console.error('Test failed:', e);
    }
  }
}

runRegressionTests().finally(() => prisma.$disconnect());
