
import {
  filterProductsByBudget,
} from '../src/utils/productBudgetFilter'

import {
  BudgetConstraint,
} from '../src/utils/budgetParser'

interface TestProduct {
  id: number
  name: string
  price: string
}

const products: TestProduct[] = [
  { id: 1, name: 'Vợt A', price: '1 triệu' },
  { id: 2, name: 'Vợt B', price: '1,8-2,5 triệu' },
  { id: 3, name: 'Vợt C', price: '2,1-2,5 triệu' },
  { id: 4, name: 'Vợt D', price: '3 triệu' },
  { id: 5, name: 'Vợt E', price: 'Giá liên hệ' },
]

let passed = 0
let failed = 0

function test(name: string, callback: () => void) {
  try {
    callback()
    console.log(`PASS: ${name}`)
    passed++
  } catch (error) {
    console.error(`FAIL: ${name}`, error)
    failed++
  }
}

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(message)
  }
}

const hardBudget: BudgetConstraint = {
  mode: 'hard',
  amountVnd: 2_000_000,
  minBudgetVnd: 0,
  maxBudgetVnd: 2_000_000,
}

const flexibleBudget: BudgetConstraint = {
  mode: 'flexible',
  amountVnd: 2_000_000,
  minBudgetVnd: 1_800_000,
  maxBudgetVnd: 2_600_000,
}

test('Ngân sách cứng: lọc đúng sản phẩm', () => {
  const result = filterProductsByBudget(products, hardBudget)

  assert(
    result.products.map(p => p.id).join(',') === '1,2',
    'Chỉ Vợt A và Vợt B được chọn'
  )
})

test('Ngân sách cứng: cảnh báo khoảng giá vượt ngân sách', () => {
  const result = filterProductsByBudget(products, hardBudget)

  assert(
    result.productsWithPriceWarning.map(p => p.id).join(',') === '2',
    'Chỉ Vợt B cần cảnh báo'
  )
})

test('Ngân sách linh hoạt: chấp nhận sản phẩm trong giới hạn', () => {
  const result = filterProductsByBudget(products, flexibleBudget)

  assert(
    result.products.map(p => p.id).join(',') === '1,2,3',
    'Vợt A, B, C phải được chọn'
  )
})

test('Ngân sách linh hoạt: cảnh báo giá vượt mức tham khảo', () => {
  const result = filterProductsByBudget(products, flexibleBudget)

  assert(
    result.productsWithPriceWarning.map(p => p.id).join(',') === '2,3',
    'Vợt B và C cần cảnh báo'
  )
})

test('Sản phẩm không có giá hợp lệ bị loại', () => {
  const result = filterProductsByBudget(products, hardBudget)

  assert(
    !result.products.some(p => p.id === 5),
    'Vợt E phải bị loại'
  )
})

test('Danh sách sản phẩm rỗng', () => {
  const result = filterProductsByBudget([], hardBudget)

  assert(
    result.products.length === 0 &&
    result.productsWithPriceWarning.length === 0,
    'Kết quả phải rỗng'
  )
})

test('Sản phẩm được sắp xếp theo giá thấp nhất tăng dần', () => {
  const result = filterProductsByBudget(
    [
      { id: 1, name: 'Vợt A', price: '1,5 triệu' },
      { id: 2, name: 'Vợt B', price: '500 nghìn' },
      { id: 3, name: 'Vợt C', price: '1 triệu' },
    ],
    hardBudget
  )

  assert(
    result.products.map(p => p.id).join(',') === '2,3,1',
    'Thứ tự phải là Vợt B, C, A'
  )
})

console.log('\n===== TEST SUMMARY =====')
console.log(`PASS: ${passed}`)
console.log(`FAIL: ${failed}`)
console.log(`TOTAL: ${passed + failed}`)

if (failed > 0) {
  process.exitCode = 1
}
