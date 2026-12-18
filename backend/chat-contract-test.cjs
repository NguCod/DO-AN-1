/**
 * Chat contract self-test (run AFTER `npm run build` in backend/).
 * Usage: node chat-contract-test.cjs
 *
 * Covers (simulated, no live Gemini/DB):
 *  1. Gemini recommends 1 product        -> 1 validated product
 *  2. Gemini recommends many products     -> up to 6, invalid ids dropped
 *  3. recommendedIds empty                -> text-only answer, no cards
 *  4. Gemini empty response               -> parser returns null (text-only path)
 *  5. Gemini error / fallback             -> rule engine returns non-empty message + products
 *  6. Fenced ```json responses            -> parsed correctly
 *  7. Malformed JSON                      -> parser returns null (no fake cards)
 */
const assert = require('node:assert')
const { extractRecommendation, generateRuleBasedResponse } = require('./dist/src/ai/llmService.js')

const dbProducts = [
  { id: 7, name: 'Vợt A', price: '2,5 triệu', priceVnd: 2500000, imageUrl: 'https://x/a.png', brand: { name: 'Yonex' }, weight: '4U', stiffness: 'Cứng', balance: 'Nặng đầu', playstyle: 'Smash' },
  { id: 8, name: 'Vợt B', price: '3 triệu', priceVnd: 3000000, imageUrl: '', brand: { name: 'Victor' }, weight: '5U', stiffness: 'Trung bình', balance: 'Dạng cầu', playstyle: 'Defence' },
]
const valid = new Set([7, 8])

let passed = 0
const ok = (name, fn) => {
  fn()
  passed++
  console.log(`PASS ${name}`)
}

// 1. One product
ok('1. one product -> 1 card', () => {
  const r = extractRecommendation('{"message":"Chọn Vợt A nhé","recommendedIds":[7]}', valid)
  assert.ok(r && r.ids.length === 1 && r.ids[0] === 7, JSON.stringify(r))
  assert.ok(r.message.length > 0)
})

// 2. Many products, invalid ids dropped, capped at 6
ok('2. many products -> capped 6, invalid dropped', () => {
  const many = new Set([1, 2, 3, 4, 5, 6, 9, 10])
  const r = extractRecommendation(
    JSON.stringify({ message: 'm', recommendedIds: [1, 2, 3, 4, 5, 6, 9, 10, 999, 'x', null] }),
    many
  )
  assert.ok(r && r.ids.length === 6, JSON.stringify(r)) // 999, 'x', null dropped; cap 6
  assert.ok(!r.ids.includes(999) && !r.ids.includes(10))
})

// 3. Empty recommendedIds -> text-only
ok('3. empty recommendedIds -> text only', () => {
  const r = extractRecommendation('{"message":"Chưa có mẫu phù hợp","recommendedIds":[]}', valid)
  assert.ok(r && r.ids.length === 0 && r.message.length > 0)
})

// 4. Gemini empty response -> null (caller falls back, never sends empty)
ok('4. empty/whitespace response -> null', () => {
  assert.strictEqual(extractRecommendation('', valid), null)
  assert.strictEqual(extractRecommendation('   ', valid), null)
  assert.strictEqual(extractRecommendation(null, valid), null)
})

// 5. Fallback rule engine: non-empty message + grounded products
ok('5. rule-based fallback (smash query) -> message + products', () => {
  const r = generateRuleBasedResponse('vợt tấn công smash', dbProducts)
  assert.ok(r.message.length > 0)
  assert.ok(Array.isArray(r.products) && r.products.length > 0)
  assert.ok(r.products.every(p => typeof p.id === 'number' && p.name && p.price !== undefined))
})
ok('5b. rule-based fallback (generic query) -> message + top3 products', () => {
  const r = generateRuleBasedResponse('chào bạn', dbProducts)
  assert.ok(r.message.length > 0 && r.products.length === 2)
})

// 6. Fenced JSON
ok('6. ```json fenced response -> parsed', () => {
  const r = extractRecommendation('```json\n{"message":"ok","recommendedIds":[8]}\n```', valid)
  assert.ok(r && r.ids.length === 1 && r.ids[0] === 8)
})

// 7. Malformed JSON -> null (text-only, no fake cards)
ok('7. malformed JSON -> null', () => {
  assert.strictEqual(extractRecommendation('Đây là tư vấn không phải JSON', valid), null)
  assert.strictEqual(extractRecommendation('{"message":"x","recommendedIds":', valid), null)
  assert.strictEqual(extractRecommendation('{"recommendedIds":[7]}', valid), null) // missing message
})

console.log(`\n${passed}/8 checks passed`)
