import assert from 'node:assert/strict'
import { generateRuleBasedResponse } from '../src/ai/llmService'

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

const products = [
  {
    id: 1,
    name: 'Vợt A',
    brand: { name: 'Yonex' },
    price: '2 triệu',
    priceVnd: 2000000,
    imageUrl: 'a.jpg',
    balance: 'Nặng đầu',
    playstyle: 'Smash',
    stiffness: 'Cứng',
    weight: '3U',
  },
  {
    id: 2,
    name: 'Vợt B',
    brand: { name: 'Victor' },
    price: '1,5 triệu',
    priceVnd: 1500000,
    imageUrl: 'b.jpg',
    balance: 'Cân bằng',
    playstyle: 'Toàn diện',
    stiffness: 'Trung bình',
    weight: '4U',
  },
  {
    id: 3,
    name: 'Vợt C',
    brand: { name: 'Lining' },
    price: '1 triệu',
    priceVnd: 1000000,
    imageUrl: 'c.jpg',
    balance: 'Nhẹ đầu',
    playstyle: 'Phòng thủ',
    stiffness: 'Trung bình',
    weight: '4U',
  },
  {
    id: 4,
    name: 'Vợt D',
    brand: { name: 'Kawasaki' },
    price: '900 nghìn',
    priceVnd: 900000,
    imageUrl: 'd.jpg',
    balance: 'Nặng đầu',
    playstyle: 'Smash',
    stiffness: 'Cứng',
    weight: '3U',
  },
]

test('Nhận diện yêu cầu tấn công', () => {
  const result = generateRuleBasedResponse('Tôi thích đánh tấn công', products)
  assert.match(result.message, /tấn công/i)
  assert.ok(result.products.length <= 3)
})

test('Nhận diện yêu cầu smash', () => {
  const result = generateRuleBasedResponse('Tôi thích smash', products)
  assert.ok(result.products.length > 0)
  assert.ok(result.products.every(p => p.id === 1 || p.id === 4))
})

test('Nhận diện yêu cầu người mới', () => {
  const result = generateRuleBasedResponse('Tôi là người mới', products)
  assert.match(result.message, /người mới/i)
  assert.ok(result.products.length > 0)
})

test('Nhận diện yêu cầu phòng thủ', () => {
  const result = generateRuleBasedResponse('Tôi thích phòng thủ', products)
  assert.ok(result.products.length > 0)
  assert.ok(result.products.every(p => p.id === 2 || p.id === 3))
})

test('Nhận diện yêu cầu về giá', () => {
  const result = generateRuleBasedResponse('Tôi muốn hỏi về giá', products)
  assert.match(result.message, /phổ biến/i)
  assert.equal(result.products.length, 3)
})

test('Giới hạn tối đa 3 sản phẩm', () => {
  const result = generateRuleBasedResponse('Xin tư vấn vợt', products)
  assert.equal(result.products.length, 3)
})

test('Danh sách sản phẩm rỗng', () => {
  const result = generateRuleBasedResponse('Tôi muốn tìm vợt giá rẻ', [])
  assert.equal(result.products.length, 0)
  assert.match(result.message, /Chưa có sản phẩm phù hợp/)
})

test('Thiếu thương hiệu, giá và ảnh vẫn chuyển đổi được', () => {
  const result = generateRuleBasedResponse('Xin tư vấn vợt', [
    {
      id: 5,
      name: 'Vợt E',
      brand: null,
      price: null,
      priceVnd: null,
      imageUrl: null,
    },
  ])

  assert.deepStrictEqual(result.products[0], {
    id: 5,
    name: 'Vợt E',
    brand: 'Chưa rõ hãng',
    price: '',
    priceVnd: null,
    imageUrl: '',
  })
})

test('Cảnh báo khi sản phẩm được đề xuất có giá vượt ngân sách tham khảo', () => {
  const result = generateRuleBasedResponse(
    'Tôi thích smash',
    products,
    [products[0]]
  )

  assert.match(result.message, /Lưu ý về giá/i)
  assert.match(result.message, /Vợt A/)
})

test('Không cảnh báo khi sản phẩm được đề xuất không vượt ngân sách', () => {
  const result = generateRuleBasedResponse(
    'Tôi thích phòng thủ',
    products,
    [products[0]]
  )

  assert.doesNotMatch(result.message, /Lưu ý về giá/i)
})

console.log('\n===== TEST SUMMARY =====')
console.log(`PASS: ${passed}`)
console.log(`FAIL: ${failed}`)
console.log(`TOTAL: ${passed + failed}`)

if (failed > 0) {
  process.exitCode = 1
}
