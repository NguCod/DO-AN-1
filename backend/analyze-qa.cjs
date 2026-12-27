const fs = require('fs');
const results = JSON.parse(fs.readFileSync('qa-results.json', 'utf-8'));

const outOfScope = results.filter(r => r.intent === 'out_of_scope');
console.log('Out of scope products:', outOfScope.map(r => ({id: r.productId, name: r.productName})));

const report = {
  total: results.length,
  totalIntentCorrect: results.filter(r => r.needsProducts).length,
  totalRagFound: results.filter(r => r.ragFound).length,
  averageSimilarity: results.reduce((sum, r) => sum + r.similarity, 0) / results.length,
  failedRetrieval: results.filter(r => !r.ragFound)
};

fs.writeFileSync('qa-summary.json', JSON.stringify(report, null, 2));
console.log('Summary created.');
