const { classifyIntent } = require('./src/ai/intentRouter');
const testCases = [
  "review về tectonic 9 đi",
  "có cầu nào rẻ nhất thì đưa đây",
  "tôi hỏi cầu mà",
  "tìm vợt tầm 5 triệu"
];
for (const tc of testCases) {
  console.log(`Query: "${tc}" => Intent:`, classifyIntent(tc));
}
