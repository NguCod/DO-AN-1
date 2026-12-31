
import assert from 'node:assert/strict'
import { classifyIntent } from '../src/ai/intentRouter'

let passed = 0
let failed = 0

function test(
  name: string,
  message: string,
  expectedIntent: string,
  expectedNeedsProducts: boolean,
  history: { role: 'user' | 'assistant'; content: string }[] = []
) {
  try {
    const result = classifyIntent(message, { history })

    assert.equal(result.intent, expectedIntent)
    assert.equal(result.needsProducts, expectedNeedsProducts)

    console.log(`PASS: ${name}`)
    passed++
  } catch (error) {
    console.error(`FAIL: ${name}`)
    console.error(error)
    failed++
  }
}

// ===== SMALL TALK =====

test('Chào hỏi', 'Xin chào', 'small_talk', false)
test('Cảm ơn', 'Cảm ơn bạn nhé', 'small_talk', false)

// ===== BADMINTON KNOWLEDGE =====

test(
  'Luật cầu lông',
  'Luật chơi cầu lông như thế nào?',
  'badminton_knowledge',
  false
)

// ===== TECHNIQUE =====

test(
  'Kỹ thuật smash',
  'Làm sao để smash mạnh hơn?',
  'technique',
  false
)

test(
  'Cải thiện phản xạ',
  'Cách cải thiện phản xạ khi đánh cầu?',
  'technique',
  false
)

// ===== EQUIPMENT KNOWLEDGE =====

test(
  'Giải thích 3U và 4U',
  '3U và 4U khác nhau thế nào?',
  'equipment_knowledge',
  false
)

test(
  'Điểm cân bằng',
  'Điểm cân bằng của vợt là gì?',
  'equipment_knowledge',
  false
)

// ===== PRODUCT LOOKUP =====

test(
  'Tra cứu giá vợt',
  'Vợt Yonex Astrox 99 giá bao nhiêu?',
  'product_lookup',
  true
)

// ===== PRODUCT RECOMMENDATION =====

test(
  'Tư vấn vợt',
  'Tư vấn giúp mình chọn vợt',
  'product_recommendation',
  true
)

// ===== PRODUCT COMPARISON =====

test(
  'So sánh vợt',
  'So sánh Astrox 99 và Nanoflare 1000',
  'product_comparison',
  true
)

// ===== BUDGET SEARCH =====

test(
  'Tìm vợt dưới 2 triệu',
  'Tìm vợt dưới 2 triệu',
  'budget_search',
  true
)
test(
  'Ngân sách 2 tr',
  'Tôi có 2 tr',
  'budget_search',
  true
)

test(
  'Ngân sách 2tr',
  'Tôi có 2tr',
  'budget_search',
  true
)

test(
  'Ngân sách 2 triệu',
  'Tôi có 2 triệu',
  'budget_search',
  true
)

// ===== OUT OF SCOPE =====

test(
  'Câu hỏi ngoài phạm vi',
  'Cách nấu phở bò?',
  'out_of_scope',
  false
)

// ===== CONTEXTUAL FOLLOW-UP =====

try {
  const result = classifyIntent('Còn cây kia thì sao?', {
    history: [
      {
        role: 'assistant',
        content: 'Mình vừa giới thiệu một cây vợt Yonex.',
      },
    ],
  })

  assert.equal(result.intent, 'product_lookup')
  assert.equal(result.needsProducts, true)

  console.log('PASS: Theo ngữ cảnh sản phẩm')
  passed++
} catch (error) {
  console.error('FAIL: Theo ngữ cảnh sản phẩm')
  console.error(error)
  failed++
}
test(
  'Trả lời chưa khi được hỏi thương hiệu',
  'chưa',
  'product_preference',
  false,
  [
    {
      role: 'assistant',
      content: 'Bạn có thương hiệu vợt nào yêu thích không?',
    },
  ]
)

test(
  'Nêu tên dòng vợt + hỏi độ hợp trình độ',
  'thruster f có hợp với người mới không',
  'product_lookup',
  true
)

test(
  'Sở thích không nêu tên sản phẩm',
  'em thích lối chơi smash',
  'product_preference',
  false
)

test(
  'Trả lời 2tr khi được hỏi ngân sách',
  '2tr',
  'budget_search',
  true,
  [
    {
      role: 'assistant',
      content: 'Ngân sách của bạn khoảng bao nhiêu tiền?',
    },
  ]
)
// ===== TEST SUMMARY =====

console.log('\n===== INTENT ROUTER TEST SUMMARY =====')
console.log(`PASS: ${passed}`)
console.log(`FAIL: ${failed}`)
console.log(`TOTAL: ${passed + failed}`)

if (failed > 0) {
  process.exitCode = 1
}
