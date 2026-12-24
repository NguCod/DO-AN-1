import assert from 'node:assert/strict'
import {
  classifyGeminiError,
  runGeminiFailover,
  toChatProduct,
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

async function testAsync(name: string, callback: () => Promise<void>) {
  try {
    await callback()
    console.log(`PASS: ${name}`)
    passed++
  } catch (error) {
    console.error(`FAIL: ${name}`)
    console.error(error)
    failed++
  }
}

async function main() {
  // ===== CHAT PRODUCT MAPPING =====

  test('toChatProduct truyền đúng khoảng giá sản phẩm', () => {
    const product = toChatProduct({
      id: 139,
      name: 'HC 1200',
      brand: { name: 'Lining' },
      price: '500 nghìn - 900 nghìn',
      priceVnd: 900000,
      minPriceVnd: 500000,
      maxPriceVnd: 900000,
      imageUrl: '/hc1200.png',
    })

    assert.equal(product.minPriceVnd, 500000)
    assert.equal(product.maxPriceVnd, 900000)
    assert.equal(product.priceVnd, 900000)
  })

  test('toChatProduct trả null khi không có dữ liệu khoảng giá', () => {
    const product = toChatProduct({
      id: 140,
      name: 'Test racket',
      brand: { name: 'Lining' },
      price: '500 nghìn',
      priceVnd: 500000,
      imageUrl: '/test.png',
    })

    assert.equal(product.minPriceVnd, null)
    assert.equal(product.maxPriceVnd, null)
  })
  // ===== CLASSIFY GEMINI ERROR =====

  test('HTTP 503 là server_error và được thử lại', () => {
    assert.deepStrictEqual(
      classifyGeminiError({ status: 503 }),
      { errorType: 'server_error', isRetryable: true }
    )
  })

  test('HTTP 500 là server_error và được thử lại', () => {
    assert.deepStrictEqual(
      classifyGeminiError({ status: 500 }),
      { errorType: 'server_error', isRetryable: true }
    )
  })

  test('HTTP 429 là rate_limit và được thử lại', () => {
    assert.deepStrictEqual(
      classifyGeminiError({ status: 429 }),
      { errorType: 'rate_limit', isRetryable: true }
    )
  })

  test('HTTP 403 là forbidden và không thử lại', () => {
    assert.deepStrictEqual(
      classifyGeminiError({ status: 403 }),
      { errorType: 'forbidden', isRetryable: false }
    )
  })

  test('HTTP 404 là model_not_found', () => {
    assert.deepStrictEqual(
      classifyGeminiError({ status: 404 }),
      { errorType: 'model_not_found', isRetryable: false }
    )
  })

  test('HTTP 400 là bad_request', () => {
    assert.deepStrictEqual(
      classifyGeminiError({ status: 400 }),
      { errorType: 'bad_request', isRetryable: false }
    )
  })

  test('Timeout được thử lại', () => {
    assert.deepStrictEqual(
      classifyGeminiError(new Error('Request timed out')),
      { errorType: 'timeout', isRetryable: true }
    )
  })

  test('ECONNREFUSED là network_error', () => {
    assert.deepStrictEqual(
      classifyGeminiError({ code: 'ECONNREFUSED' }),
      { errorType: 'network_error', isRetryable: false }
    )
  })

  test('Lỗi không xác định không được thử lại', () => {
    assert.deepStrictEqual(
      classifyGeminiError(new Error('Unknown problem')),
      { errorType: 'unknown', isRetryable: false }
    )
  })

  // ===== GEMINI FAILOVER =====

  await testAsync('Thành công ngay ở model đầu tiên', async () => {
    const calls: string[] = []

    const result = await runGeminiFailover(
      ['model-a', 'model-b'],
      2,
      async (model, keyIndex) => {
        calls.push(`${model}-${keyIndex}`)
        return { kind: 'success', text: 'Xin chào' }
      },
      { sleep: async () => {} }
    )

    assert.equal(result.response, 'Xin chào')
    assert.equal(result.attempts, 1)
    assert.deepStrictEqual(calls, ['model-a-0'])
  })

  await testAsync('503 ở key đầu chuyển sang key tiếp theo', async () => {
    const calls: string[] = []

    const result = await runGeminiFailover(
      ['model-a'],
      2,
      async (model, keyIndex) => {
        calls.push(`${model}-${keyIndex}`)

        if (keyIndex === 0) {
          return { kind: 'error', error: { status: 503 } }
        }

        return { kind: 'success', text: 'Thành công' }
      },
      { backoffMs: 0, sleep: async () => {} }
    )

    assert.equal(result.response, 'Thành công')
    assert.equal(result.attempts, 2)
    assert.deepStrictEqual(calls, ['model-a-0', 'model-a-1'])
  })

  await testAsync('Hết key của model đầu thì chuyển model tiếp theo', async () => {
    const calls: string[] = []

    const result = await runGeminiFailover(
      ['model-a', 'model-b'],
      2,
      async (model, keyIndex) => {
        calls.push(`${model}-${keyIndex}`)

        if (model === 'model-a') {
          return { kind: 'error', error: { status: 503 } }
        }

        return { kind: 'success', text: 'Model B thành công' }
      },
      { backoffMs: 0, sleep: async () => {} }
    )

    assert.equal(result.response, 'Model B thành công')
    assert.equal(result.attempts, 3)
    assert.deepStrictEqual(calls, [
      'model-a-0',
      'model-a-1',
      'model-b-0',
    ])
  })

  await testAsync('404 bỏ qua model hiện tại', async () => {
    const calls: string[] = []

    const result = await runGeminiFailover(
      ['model-a', 'model-b'],
      2,
      async (model, keyIndex) => {
        calls.push(`${model}-${keyIndex}`)

        if (model === 'model-a') {
          return { kind: 'error', error: { status: 404 } }
        }

        return { kind: 'success', text: 'Model B hoạt động' }
      },
      { sleep: async () => {} }
    )

    assert.equal(result.response, 'Model B hoạt động')
    assert.equal(result.attempts, 2)
    assert.deepStrictEqual(calls, ['model-a-0', 'model-b-0'])
  })

  await testAsync('400 dừng toàn bộ failover', async () => {
    const calls: string[] = []

    const result = await runGeminiFailover(
      ['model-a', 'model-b'],
      2,
      async (model, keyIndex) => {
        calls.push(`${model}-${keyIndex}`)
        return { kind: 'error', error: { status: 400 } }
      },
      { sleep: async () => {} }
    )

    assert.equal(result.response, null)
    assert.equal(result.lastErrorType, 'bad_request')
    assert.equal(result.attempts, 1)
    assert.deepStrictEqual(calls, ['model-a-0'])
  })

  console.log('\n===== TEST SUMMARY =====')
  console.log(`PASS: ${passed}`)
  console.log(`FAIL: ${failed}`)
  console.log(`TOTAL: ${passed + failed}`)

  if (failed > 0) {
    process.exitCode = 1
  }
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
