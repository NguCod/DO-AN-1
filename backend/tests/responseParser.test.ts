import assert from 'node:assert/strict'
import {
  inspectGeminiResponse,
  extractRecommendation,
} from '../src/ai/llmService'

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

// ===== INSPECT GEMINI RESPONSE =====

test('Phản hồi STOP hợp lệ', () => {
  assert.equal(
    inspectGeminiResponse({
      text: () => ' Xin chào ',
      candidates: [{ finishReason: 'STOP' }],
    }),
    'Xin chào'
  )
})

test('Phản hồi MAX_TOKENS vẫn được chấp nhận', () => {
  assert.equal(
    inspectGeminiResponse({
      text: 'Nội dung phản hồi',
      candidates: [{ finishReason: 'MAX_TOKENS' }],
    }),
    'Nội dung phản hồi'
  )
})

test('Nội dung rỗng trả về null', () => {
  assert.equal(inspectGeminiResponse({ text: '   ' }), null)
})

test('Không có nội dung trả về null', () => {
  assert.equal(inspectGeminiResponse({}), null)
})

test('Phản hồi bị chặn trả về null', () => {
  assert.equal(
    inspectGeminiResponse({
      text: 'Nội dung bị chặn',
      candidates: [{ finishReason: 'SAFETY' }],
    }),
    null
  )
})

test('Hàm text phát sinh lỗi trả về null', () => {
  assert.equal(
    inspectGeminiResponse({
      text: () => {
        throw new Error('Test error')
      },
    }),
    null
  )
})

// ===== EXTRACT RECOMMENDATION =====

const validIds = new Set([1, 2, 3, 4, 5])

test('Trích xuất JSON hợp lệ', () => {
  assert.deepStrictEqual(
    extractRecommendation(
      '{"message":"Tôi đề xuất sản phẩm A","recommendedIds":[1,2]}',
      validIds
    ),
    {
      message: 'Tôi đề xuất sản phẩm A',
      ids: [1, 2],
    }
  )
})

test('Trích xuất JSON trong Markdown code block', () => {
  assert.deepStrictEqual(
    extractRecommendation(
      '```json\n{"message":"Sản phẩm phù hợp","recommendedIds":[1]}\n```',
      validIds
    ),
    {
      message: 'Sản phẩm phù hợp',
      ids: [1],
    }
  )
})

test('Loại bỏ ID không tồn tại', () => {
  assert.deepStrictEqual(
    extractRecommendation(
      '{"message":"Gợi ý","recommendedIds":[1,999,2]}',
      validIds
    )?.ids,
    [1, 2]
  )
})

test('Giới hạn tối đa 6 ID', () => {
  const ids7 = new Set([1, 2, 3, 4, 5, 6, 7])
  assert.deepStrictEqual(
    extractRecommendation(
      '{"message":"Gợi ý","recommendedIds":[1,2,3,4,5,6,7]}',
      ids7
    )?.ids,
    [1, 2, 3, 4, 5, 6]
  )
})

test('ID trùng lặp hiện vẫn được giữ lại', () => {
  assert.deepStrictEqual(
    extractRecommendation(
      '{"message":"Gợi ý","recommendedIds":[1,1,2]}',
      validIds
    )?.ids,
    [1, 1, 2]
  )
})

test('JSON sai định dạng trả về null', () => {
  assert.equal(
    extractRecommendation('{"message": invalid}', validIds),
    null
  )
})

test('Thiếu message trả về null', () => {
  assert.equal(
    extractRecommendation('{"recommendedIds":[1,2]}', validIds),
    null
  )
})

test('Thiếu recommendedIds trả về null', () => {
  assert.equal(
    extractRecommendation('{"message":"Gợi ý"}', validIds),
    null
  )
})

test('Danh sách ID rỗng vẫn hợp lệ', () => {
  assert.deepStrictEqual(
    extractRecommendation(
      '{"message":"Chưa tìm thấy sản phẩm","recommendedIds":[]}',
      validIds
    ),
    {
      message: 'Chưa tìm thấy sản phẩm',
      ids: [],
    }
  )
})


console.log(`PASS: ${passed}`)
console.log(`FAIL: ${failed}`)
console.log(`TOTAL: ${passed + failed}`)

if (failed > 0) {
  process.exitCode = 1
}
