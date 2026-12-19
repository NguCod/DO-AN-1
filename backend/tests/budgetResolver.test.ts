
import assert from 'node:assert/strict'
import { resolveBudget } from '../src/utils/budgetResolver'

let passed = 0
let failed = 0

function test(name: string, callback: () => void) {
  try {
    callback()
    console.log(`PASS: ${name}`)
    passed++
  } catch (error) {
    console.error(`FAIL: ${name}`)
    console.error(error)
    failed++
  }
}

// 1. Current message budget
test('Lấy ngân sách từ tin nhắn hiện tại', () => {
  const result = resolveBudget('Tôi muốn mua vợt tầm 2 triệu')
  assert.equal(result?.amountVnd, 2_000_000)
  assert.equal(result?.mode, 'flexible')
})

// 2. Preserve historical budget
test('Giữ ngân sách cũ khi khách hỏi tiếp', () => {
  const result = resolveBudget(
    'Tôi thích Yonex',
    [{ role: 'user', content: 'Tìm vợt tầm 2 triệu' }]
  )
  assert.equal(result?.amountVnd, 2_000_000)
  assert.equal(result?.mode, 'flexible')
})

// 3. Current budget overrides historical budget
test('Ngân sách mới ghi đè ngân sách cũ', () => {
  const result = resolveBudget(
    'Tôi tăng ngân sách lên 3 triệu',
    [{ role: 'user', content: 'Tìm vợt tầm 2 triệu' }]
  )
  assert.equal(result?.amountVnd, 3_000_000)
  assert.equal(result?.mode, 'hard')
})

// 4. Most recent historical budget wins
test('Lấy ngân sách gần nhất trong lịch sử', () => {
  const result = resolveBudget(
    'Có mẫu nào nhẹ không?',
    [
      { role: 'user', content: 'Ngân sách 2 triệu' },
      { role: 'assistant', content: 'Có vợt giá 2,5 triệu' },
      { role: 'user', content: 'Tôi đổi sang tầm 3 triệu' },
    ]
  )
  assert.equal(result?.amountVnd, 3_000_000)
  assert.equal(result?.mode, 'flexible')
})

// 5. Ignore assistant messages
test('Không lấy giá AI đề xuất làm ngân sách khách hàng', () => {
  const result = resolveBudget(
    'Tôi thích mẫu này',
    [
      { role: 'assistant', content: 'Mẫu này giá 2 triệu' },
    ]
  )
  assert.equal(result, null)
})

// 6. Explicit API budget has highest priority
test('Ngân sách API được ưu tiên cao nhất', () => {
  const result = resolveBudget(
    'Tôi muốn vợt tầm 2 triệu',
    [{ role: 'user', content: 'Ngân sách 1 triệu' }],
    4_000_000
  )
  assert.equal(result?.amountVnd, 4_000_000)
  assert.equal(result?.mode, 'hard')
})
// 7. Current message removes the budget constraint
test('Khách yêu cầu không giới hạn ngân sách', () => {
  const result = resolveBudget(
    'Không giới hạn ngân sách',
    [{ role: 'user', content: 'Ngân sách 2 triệu' }]
  )
  assert.equal(result, null)
})

// 8. Historical message removes the previous budget
test('Yêu cầu bỏ giới hạn trong lịch sử xóa ngân sách cũ', () => {
  const result = resolveBudget(
    'Có mẫu vợt nào tốt không?',
    [
      { role: 'user', content: 'Ngân sách 2 triệu' },
      { role: 'user', content: 'Bỏ giới hạn ngân sách' },
    ]
  )
  assert.equal(result, null)
})

// 9. Explicit API budget still has highest priority
test('Ngân sách API vẫn được ưu tiên khi khách yêu cầu bỏ giới hạn', () => {
  const result = resolveBudget(
    'Không giới hạn ngân sách',
    [],
    4_000_000
  )
  assert.equal(result?.amountVnd, 4_000_000)
  assert.equal(result?.mode, 'hard')
})

console.log(`\nKết quả: ${passed} PASS, ${failed} FAIL`)
if (failed > 0) process.exitCode = 1
