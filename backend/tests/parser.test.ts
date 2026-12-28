import assert from 'node:assert/strict'
import { parsePriceRange, parsePriceToVND } from '../src/utils/priceParser'
import { parseBudget } from '../src/utils/budgetParser'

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

// ===== PRICE PARSER =====

test('Giá đơn 3 triệu', () => {
  assert.deepStrictEqual(parsePriceRange('3 triệu'), {
    minPriceVnd: 3_000_000,
    maxPriceVnd: 3_000_000,
  })
})

test('Khoảng giá 3-3,5 triệu', () => {
  assert.deepStrictEqual(parsePriceRange('3-3,5 triệu'), {
    minPriceVnd: 3_000_000,
    maxPriceVnd: 3_500_000,
  })
})

test('Khoảng giá khác đơn vị', () => {
  assert.deepStrictEqual(parsePriceRange('900 nghìn–1,5 triệu'), {
    minPriceVnd: 900_000,
    maxPriceVnd: 1_500_000,
  })
})

test('Khoảng giá 700-1 triệu', () => {
  assert.deepStrictEqual(parsePriceRange('700-1 triệu'), {
    minPriceVnd: 700_000,
    maxPriceVnd: 1_000_000,
  })
})

test('parsePriceToVND lấy giá cao nhất', () => {
  assert.equal(parsePriceToVND('3-3,5 triệu'), 3_500_000)
})

test('Giá không hợp lệ trả về null', () => {
  assert.equal(parsePriceRange('không rõ giá'), null)
})

test('Khoảng giá đảo ngược trả về null', () => {
  assert.equal(parsePriceRange('5-3 triệu'), null)
})

// ===== BUDGET PARSER =====
test('Khoảng ngân sách 1,5-2,5 triệu', () => {
  assert.deepStrictEqual(parseBudget('tìm vợt trong khoảng 1,5-2,5 triệu'), {
    mode: 'range',
    amountVnd: 2_500_000,
    minBudgetVnd: 1_500_000,
    maxBudgetVnd: 2_500_000,
  })
})

test('Khoảng ngân sách từ 1,5 đến 2,5 triệu', () => {
  assert.deepStrictEqual(parseBudget('từ 1,5 đến 2,5 triệu'), {
    mode: 'range',
    amountVnd: 2_500_000,
    minBudgetVnd: 1_500_000,
    maxBudgetVnd: 2_500_000,
  })
})

test('Khoảng ngân sách khác đơn vị', () => {
  assert.deepStrictEqual(parseBudget('từ 900 nghìn - 1,5 triệu'), {
    mode: 'range',
    amountVnd: 1_500_000,
    minBudgetVnd: 900_000,
    maxBudgetVnd: 1_500_000,
  })
})

test('X đến Y không có từ hoặc khoảng vẫn là ngân sách cứng', () => {
  assert.deepStrictEqual(parseBudget('ngân sách 1,5 đến 2,5 triệu'), {
    mode: 'hard',
    amountVnd: 2_500_000,
    minBudgetVnd: 0,
    maxBudgetVnd: 2_500_000,
  })
})
test('Ngân sách 2 triệu là ngân sách cứng', () => {
  assert.deepStrictEqual(parseBudget('ngân sách 2 triệu'), {
    mode: 'hard',
    amountVnd: 2_000_000,
    minBudgetVnd: 0,
    maxBudgetVnd: 2_000_000,
  })
})

test('Tầm 2 triệu là ngân sách linh hoạt', () => {
  assert.deepStrictEqual(parseBudget('tầm 2 triệu'), {
    mode: 'flexible',
    amountVnd: 2_000_000,
    minBudgetVnd: 1_800_000,
    maxBudgetVnd: 2_600_000,
  })
})

test('Nhận diện số tiền 2.000.000đ', () => {
  assert.equal(parseBudget('ngân sách 2.000.000đ')?.amountVnd, 2_000_000)
})

test('Nhận diện số tiền 2,5 triệu', () => {
  assert.equal(parseBudget('ngân sách 2,5 triệu')?.amountVnd, 2_500_000)
})

test('Bỏ qua trọng lượng 3U', () => {
  assert.equal(parseBudget('Tôi thích vợt 3U, ngân sách 2 triệu')?.amountVnd, 2_000_000)
})

test('Bỏ qua số năm chơi', () => {
  assert.equal(parseBudget('Tôi chơi 2 năm, muốn vợt tầm 1,5 triệu')?.amountVnd, 1_500_000)
})

test('Nhận diện số tiền không có đơn vị khi đủ chữ số', () => {
  assert.equal(parseBudget('ngân sách 2000000')?.amountVnd, 2_000_000)
})

test('Không nhận diện số 2 đơn lẻ là ngân sách', () => {
  assert.equal(parseBudget('ngân sách 2'), null)
})

// ===== SUMMARY =====

console.log('\n===== TEST SUMMARY =====')
console.log(`PASS: ${passed}`)
console.log(`FAIL: ${failed}`)
console.log(`TOTAL: ${passed + failed}`)

if (failed > 0) {
  process.exitCode = 1
}
