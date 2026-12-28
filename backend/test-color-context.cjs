const { PrismaClient } = require('@prisma/client');
const { handleChatMessage } = require('./src/ai/llmService');
const prisma = new PrismaClient();

async function testColorContext() {
  console.log('=== MULTI-TURN COLOR CONTEXT TEST ===\n');

  // Turn 1: User asks for racquets under 3M
  const history1 = [
    { role: 'user', content: 'Tìm vợt cầu lông dưới 3tr' },
    { role: 'assistant', content: 'Chào bạn, mình xin gợi ý một số mẫu vợt cầu lông có mức giá dưới 3.000.000đ: 1. DriveX 10 Metallic, 2. Arcsaber 7 Tour, 3. Astrox 88D Tour.' }
  ];

  // Turn 2: User asks "có màu trắng không"
  console.log('Simulating Turn 2: "có màu trắng không"');
  const res = await handleChatMessage('có màu trắng không', history1);
  console.log('\nChatbot Response:');
  console.log(res.message);
  
  const hasReviewInfo = res.message.includes('màu trắng') || res.message.includes('Trắng');
  console.log('\nResponse contains color info:', hasReviewInfo);

  await prisma.$disconnect();
}

testColorContext().catch(console.error);
