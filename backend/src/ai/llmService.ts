import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from '@google/generative-ai'
import { PrismaClient } from '@prisma/client'
import fs from 'fs'
import path from 'path'
import { resolveBudget } from '../utils/budgetResolver'
import { parsePriceToVND } from '../utils/priceParser'
import { filterProductsByBudget } from '../utils/productBudgetFilter'
import { classifyIntent } from './intentRouter'
import { retrieveProductsByVector } from './retrievalService'
const prisma = new PrismaClient()
/**
 * Normalize text for matching product names.
 * Supports uppercase/lowercase and Vietnamese text without accents.
 */
export function normalizeProductText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/**
 * Find products explicitly mentioned in the customer's message.
 * Only matches complete normalized product names.
 */

type ProductMatchResult<T> = {
  matchedProducts: T[]
  ambiguousProducts: T[]
}

function matchProductCandidates<T extends { name: string }>(
  message: string,
  allProducts: T[],
): ProductMatchResult<T> {
  const messageTokens = normalizeProductText(message)
    .split(' ')
    .filter(Boolean)

  const exactMatches: T[] = []
  const partialGroups = new Map<string, T[]>()

  for (const product of allProducts) {
    const nameTokens = normalizeProductText(product.name)
      .split(' ')
      .filter(Boolean)

    if (nameTokens.length === 0) continue

    let bestMatchCount = 0

    for (let start = 0; start < messageTokens.length; start++) {
      let count = 0

      while (
        count < nameTokens.length &&
        start + count < messageTokens.length &&
        messageTokens[start + count] === nameTokens[count]
      ) {
        count++
      }

      bestMatchCount = Math.max(bestMatchCount, count)
    }

    if (bestMatchCount === nameTokens.length) {
      exactMatches.push(product)
    } else if (bestMatchCount >= 2) {
      const prefix = nameTokens.slice(0, bestMatchCount).join(' ')
      const group = partialGroups.get(prefix) ?? []

      group.push(product)
      partialGroups.set(prefix, group)
    }
  }

  const matchedProducts = [
    ...exactMatches,
    ...Array.from(partialGroups.values())
      .filter(group => group.length === 1)
      .map(group => group[0]),
  ]

  const ambiguousProducts = Array.from(partialGroups.entries())
    .filter(([prefix, group]) =>
      group.length > 1 &&
      !exactMatches.some(product =>
        normalizeProductText(product.name).startsWith(`${prefix} `)
      )
    )
    .flatMap(([, group]) => group)

  return {
    matchedProducts,
    ambiguousProducts,
  }
}

export function findMentionedProducts<T extends { name: string }>(
  message: string,
  allProducts: T[],
): T[] {
  const result = matchProductCandidates(message, allProducts)

  if (result.matchedProducts.length > 0) {
    return result.matchedProducts
  }

  return result.ambiguousProducts.length === 1
    ? result.ambiguousProducts
    : []
}

export function findMentionedProductCandidates<T extends { name: string }>(
  message: string,
  allProducts: T[],
): ProductMatchResult<T> {
  return matchProductCandidates(message, allProducts)
}
// Initialize Gemini client with robust multi-key support (handles GEMINI_API_KEYS, GEMINI_API_KEY, and comma-separated GEMINI_API_KEY)
export function parseApiKeys(env: NodeJS.ProcessEnv = process.env): string[] {
  const keysEnv = env.GEMINI_API_KEYS
  const singleKey = env.GEMINI_API_KEY

  const targetEnvVar = (keysEnv && typeof keysEnv === 'string' && keysEnv.trim())
    ? keysEnv
    : (singleKey && typeof singleKey === 'string' && singleKey.trim()) ? singleKey : ''

  if (!targetEnvVar) {
    return []
  }

  return targetEnvVar
    .split(',')
    .map(k => (typeof k === 'string' ? k.trim().replace(/^["']|["']$/g, '') : ''))
    .filter(Boolean)
}

const apiKeys = parseApiKeys()

if (apiKeys.length === 0) {
  console.warn('[Chat Warning] GEMINI_API_KEYS and GEMINI_API_KEY are both empty. Gemini LLM features will fall back to rule-based responses.')
}

// Load system prompt from file (allows Tú to update prompt without code changes)
// In ts-node-dev, cwd = backend/, project root is one level up
const SYSTEM_PROMPT_PATH = path.join(process.cwd(), '..', 'prompts', 'system_prompt_v2.md')
let SYSTEM_PROMPT = `Bạn là Chuyên gia Tư vấn Cầu lông của Ace Badminton Shop.`
try {
  SYSTEM_PROMPT = fs.readFileSync(SYSTEM_PROMPT_PATH, 'utf-8')
} catch (e) {
  console.warn('Could not load system_prompt_v2.md, using fallback prompt:', e)
}

// Model config (reviewed 2026-12-18).
// History: .env.example previously used gemini-3.5-flash (before commit 67b3468).
// That model is now deprecated and auto-routes to gemini-3.6-flash, so we default to
// its live successors. gemini-4-hydrogen and gemini-1.5-flash are intentionally NOT used
// (4.x default removed; 1.5-flash shut down).
// Default order — fastest/most stable first for a low-latency product chatbot:
//   1) gemini-3.5-flash-lite — GA since 2026-07-21, Google: "fastest, most cost-effective
//      3.5 model for high-throughput execution" (low latency, high volume).
//   2) gemini-3.6-flash — GA since 2026-07-21, GA successor of the deprecated 3.5 Flash,
//      improved efficiency / less output verbosity (fits grounded RAG answers).
// Override with GEMINI_MODELS (comma-separated) or single-model GEMINI_MODEL.
// Only switch model on service-level errors (503/500/429, model_not_found), never on 400.
const DEFAULT_GEMINI_MODELS = 'gemini-3.5-flash-lite,gemini-3.6-flash'

export function resolveGeminiModels(): string[] {
  const raw = process.env.GEMINI_MODELS || process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODELS
  return raw.split(',').map((m) => m.trim()).filter(Boolean)
}

const GEMINI_MODELS = resolveGeminiModels()

// Timeout for a single Gemini generateContent call (ms)
const GEMINI_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS || '30000')

// Backoff delay before trying the next model on 503 (ms)
const GEMINI_BACKOFF_MS = Number(process.env.GEMINI_BACKOFF_MS || '1000')

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}
const sleepFn = sleep

// Outcome of attempting one (model, key) combination.
type AttemptResult =
  | { kind: 'success'; text: string }
  | { kind: 'empty' }
  | { kind: 'error'; error: any }

export interface FailoverOutcome {
  response: string | null
  lastErrorType: string
  lastError: any
  lastModel: string
  attempts: number
}

// Exported for unit testing the full failover loop without a real Gemini client.
// - Tries each model, and within each model each API key.
// - 503/500/429: backoff, then retry next key (same model); if all keys exhausted, next model.
// - empty/invalid response: retry next key (same model).
// - 404 model_not_found: skip this model, try next model (do NOT stop the whole chatbot).
// - 400 bad_request / 403 forbidden / other non-retryable: stop all retries and let caller fall back.
export async function runGeminiFailover(
  models: string[],
  keyCount: number,
  attemptKey: (model: string, keyIndex: number) => Promise<AttemptResult>,
  opts: { backoffMs?: number; sleep?: (ms: number) => Promise<void> } = {},
): Promise<FailoverOutcome> {
  const backoffMs = opts.backoffMs ?? 1000
  const sleep = opts.sleep ?? sleepFn
  let lastError: any = null
  let lastErrorType = 'unknown'
  let lastModel = ''
  let attempts = 0

  for (const model of models) {
    lastModel = model
    let stopAll = false
    for (let ki = 0; ki < keyCount; ki++) {
      attempts++
      let r: AttemptResult
      try {
        r = await attemptKey(model, ki)
      } catch (e: any) {
        r = { kind: 'error', error: e }
      }

      if (r.kind === 'success') {
        return { response: r.text, lastErrorType: 'success', lastError: null, lastModel: model, attempts }
      }

      if (r.kind === 'empty') {
        lastError = new Error('Empty or invalid response from Gemini')
        lastErrorType = 'empty_response'
        continue // try next key on this model
      }

      const { errorType, isRetryable } = classifyGeminiError(r.error)
      lastError = r.error
      lastErrorType = errorType

      if (errorType === 'server_error' || errorType === 'rate_limit') {
        await sleep(backoffMs)
      }

      if (!isRetryable) {
        if (errorType === 'model_not_found') {
          break // skip this model, try the next one
        }
        if (errorType === 'forbidden') {
          // If the API key is unauthorized/forbidden, trying other models with the same invalid key is useless,
          // but trying the next API key in the rotation might succeed if other keys are valid!
          continue
        }
        stopAll = true
        break // 400/403/unknown/network: nothing else will help
      }
      // retryable (timeout, rate_limit, server_error): continue to next key
    }
    if (stopAll) break
  }

  return { response: null, lastErrorType, lastError, lastModel, attempts }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | null = null
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Gemini request timed out after ${ms}ms`)), ms)
  })
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer)
  })
}

// Classify a Gemini/SDK error into a stable type + retryable flag.
// Pure function (no Prisma, no Gemini client) so it can be unit tested.
// Never logs or returns API key values — only error type and status code.
export function classifyGeminiError(e: any): { errorType: string; isRetryable: boolean } {
  // HTTP status codes only — never treat e?.code (e.g. ETIMEDOUT) as a status.
  const status = e?.response?.status || e?.status
  const message = (e?.message || String(e) || '').toLowerCase()
  const name = (e?.name || '').toLowerCase()
  const code = (e?.code || '').toLowerCase()

  // Timeout variants (case-insensitive), including Node ETIMEDOUT and DOM AbortError.
  if (
    message.includes('timeout') ||
    message.includes('timed out') ||
    message.includes('etimedout') ||
    code === 'etimedout' ||
    message.includes('aborterror') ||
    name === 'aborterror'
  ) {
    return { errorType: 'timeout', isRetryable: true }
  }

  // HTTP status codes take precedence — they are unambiguous.
  if (status === 429 || message.includes('quota') || message.includes('rate limit')) {
    return { errorType: 'rate_limit', isRetryable: true }
  }
  if (status === 403 || status === 401 || message.includes('unauthorized') || message.includes('api key not valid')) {
    return { errorType: 'forbidden', isRetryable: false }
  }
  if (status === 404) {
    return { errorType: 'model_not_found', isRetryable: false }
  }
  if (status === 400) {
    return { errorType: 'bad_request', isRetryable: false }
  }
  if (status === 503 || status === 500) {
    return { errorType: 'server_error', isRetryable: true }
  }

  // Network errors: no HTTP status, but has a known network error code/message.
  const networkCodes = ['econnrefused', 'econnreset', 'enetunreachable', 'enotfound', 'ehostunreach']
  if (!status && (networkCodes.includes(code) || message.includes('econnrefused') || message.includes('econnreset') || message.includes('enotfound'))) {
    return { errorType: 'network_error', isRetryable: false }
  }

  // No status and not a recognized network/timeout error → unknown.
  if (!status) {
    return { errorType: 'unknown', isRetryable: false }
  }

  // Has an unrecognized HTTP status → unknown.
  return { errorType: 'unknown', isRetryable: false }
}

// Inspect a Gemini response before trusting .text().
// Returns the text if the response is valid (has candidates with a real finishReason and non-empty text),
// otherwise returns null so the caller treats it as an empty/invalid response.
// Never logs API key values.
export function inspectGeminiResponse(response: any): string | null {
  try {
    const rawText = response?.text
    const text = typeof rawText === 'function' ? rawText() : String(rawText ?? '')
    if (!text || !text.trim()) return null

    const candidates = response?.candidates
    if (Array.isArray(candidates) && candidates.length > 0) {
      const finishReason = candidates[0]?.finishReason
      // Treat blocked or incomplete candidates as invalid.
      if (finishReason && finishReason !== 'STOP' && finishReason !== 'MAX_TOKENS') {
        return null
      }
    }
    return text.trim()
  } catch {
    return null
  }
}

interface ChatOptions {
  budget?: number // max budget in VND
}

// One grounded product card returned to the frontend (validated against the DB fetch above).
export interface ChatProduct {
  id: number
  name: string
  brand: string
  price: string
  priceVnd: number | null
  minPriceVnd: number | null
  maxPriceVnd: number | null
  imageUrl: string
}

export interface ChatResult {
  message: string
  products: ChatProduct[]
}

export function toChatProduct(p: any): ChatProduct {
  return {
    id: p.id,
    name: p.name,
    brand: p.brand?.name || 'Chưa rõ hãng',
    price: p.price || '',
    priceVnd: p.priceVnd ?? null,
    minPriceVnd: p.minPriceVnd ?? null,
    maxPriceVnd: p.maxPriceVnd ?? null,
    imageUrl: p.imageUrl || '',
  }
}

// Pure JSON extractor for the Gemini recommendation contract:
// {"message": "...", "recommendedIds": [id...]} (optionally fenced in ```json).
// Returns null when the text is not valid JSON with the required fields,
// so the caller falls back to the text-only answer. Only ids present in
// `validIds` survive (AI can never invent ids), capped at 3.
export function extractRecommendation(rawText: string, validIds: Set<number>): { message: string; ids: number[] } | null {
  if (!rawText || !rawText.trim()) return null
  const cleaned = rawText.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/, '')
  const match = cleaned.match(/\{[\s\S]*\}/)
  if (!match) return null
  try {
    const parsed = JSON.parse(match[0])
    if (typeof parsed.message !== 'string' || !parsed.message.trim() || !Array.isArray(parsed.recommendedIds)) return null
    return {
      message: parsed.message.trim(),
      ids: parsed.recommendedIds.filter((id: any) => typeof id === 'number' && validIds.has(id)).slice(0, 3),
    }
  } catch {
    return null
  }
}

export async function handleChatMessage(
  userMessage: string,
  history: { role: 'user' | 'assistant'; content: string }[] = [],
  options: ChatOptions = {}
): Promise<ChatResult> {
  // Classify the current question before deciding whether to query products.
  const intentResult = classifyIntent(userMessage, { history })
  const needsProducts = intentResult.needsProducts

  console.log(
    `[Chat] Intent: ${intentResult.intent}, ` +
    `needsProducts=${needsProducts}, confidence=${intentResult.confidence}`
  )

  // Only resolve budget for product-related requests.
  const budgetConstraint = needsProducts
    ? resolveBudget(userMessage, history, options.budget)
    : null

  const isComparisonTurn = intentResult.intent === 'product_comparison'

  let products: any[] = []
  let productsWithPriceWarning: any[] = []


  if (needsProducts && !isComparisonTurn) {
    const allProductsForSearch = await prisma.product.findMany({
      include: { brand: true },
    })

    // If it looks like a "cheaper than X" query, try to find X first
    let referencePrice: number | null = null
    const cheaperMatch = userMessage.match(/\b(re hon|thap hon|re hon so voi)\s+([a-z0-9\s]+)/i)
    if (cheaperMatch) {
       const refName = cheaperMatch[2].trim()
       const refProd = allProductsForSearch.find(p => normalizeProductText(p.name).includes(normalizeProductText(refName)))
       if (refProd) {
          referencePrice = refProd.priceVnd || parsePriceToVND(refProd.price)
          console.log(`[Chat] Found reference product for 'cheaper than': ${refProd.name} @ ${referencePrice}`)
       }
    }

    let allProducts = allProductsForSearch
    
    // Determine category from query if possible
    const normMsgNoAccent = userMessage.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase()
    const isShuttlecockQuery = /\b(qua cau|ong cau|trai cau|shuttlecock|cau)\b/i.test(normMsgNoAccent)
    const isRacketQuery = /\b(vot|racket)\b/i.test(normMsgNoAccent)
    
    // Filter by category if explicitly asked
    if (isShuttlecockQuery && !isRacketQuery) {
      allProducts = allProducts.filter(p => p.category === 'cau')
    } else if (isRacketQuery && !isShuttlecockQuery) {
      allProducts = allProducts.filter(p => p.category !== 'cau')
    }

    // Check if user specified color preferences
    const normUserMsg = userMessage.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    const colorTokens = ['bac', 'silver', 'den', 'black', 'trang', 'white', 'vang', 'yellow', 'do', 'red', 'xanh', 'blue', 'green', 'hong', 'pink', 'cam', 'orange', 'tim', 'purple']
    const hasColorWord = /\b(mau|mieu|color)\b/i.test(normUserMsg)
    const colorMatch = colorTokens.some(token => normUserMsg.split(' ').includes(token)) || (hasColorWord && colorTokens.some(token => normUserMsg.includes(token))) || normUserMsg.includes('bac') || normUserMsg.includes('den') || normUserMsg.includes('trang') || normUserMsg.includes('vang') || normUserMsg.includes('do') || normUserMsg.includes('xanh')

    if (colorMatch) {
      console.log(`[Chat] Applying color filter for message: ${normUserMsg}`)
      const filteredByColor = allProducts.filter(p => {
        const pColor = (p.color || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        
        const wantBlack = normUserMsg.includes('den') || normUserMsg.includes('black')
        const wantSilver = normUserMsg.includes('bac') || normUserMsg.includes('silver')
        const wantWhite = normUserMsg.includes('trang') || normUserMsg.includes('white')
        const wantYellow = normUserMsg.includes('vang') || normUserMsg.includes('yellow')
        const wantRed = normUserMsg.includes('do') || normUserMsg.includes('red')
        const wantBlue = normUserMsg.includes('xanh') || normUserMsg.includes('blue') || normUserMsg.includes('green')
        const wantPink = normUserMsg.includes('hong') || normUserMsg.includes('pink')

        if (wantBlack && (pColor.includes('den') || pColor.includes('black'))) return true
        if (wantSilver && (pColor.includes('bac') || pColor.includes('silver'))) return true
        if (wantWhite && (pColor.includes('trang') || pColor.includes('white'))) return true
        if (wantYellow && (pColor.includes('vang') || pColor.includes('yellow'))) return true
        if (wantRed && (pColor.includes('do') || pColor.includes('red'))) return true
        if (wantBlue && (pColor.includes('xanh') || pColor.includes('blue') || pColor.includes('green'))) return true
        if (wantPink && (pColor.includes('hong') || pColor.includes('pink'))) return true

        return false
      })
      console.log(`[Chat] Color filter result: ${filteredByColor.length} products`)
      if (filteredByColor.length > 0) {
        allProducts = filteredByColor
      } else {
         console.log(`[Chat] Color filter would return 0 products, NOT applying filter to avoid empty results.`)
      }
    }

    const effectiveBudget = budgetConstraint || { mode: 'minimum', amountVnd: 0, minBudgetVnd: 0, maxBudgetVnd: null }
    const filterResult = filterProductsByBudget(allProducts, effectiveBudget)
    const isCheapestQuery = /\b(re nhat|giam gia|cheapest|re)\b/i.test(userMessage.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd'))
    const isMostExpensiveQuery = /\b(dat nhat|cao nhat|expensive|premium)\b/i.test(userMessage.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd'))
    const isBestRatedQuery = /\b(ban chay|danh gia cao|tot nhat|best seller|popular)\b/i.test(userMessage.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd'))

    if (isCheapestQuery) {
      filterResult.products.sort((a, b) => (a.priceVnd || parsePriceToVND(a.price)) - (b.priceVnd || parsePriceToVND(b.price)))
    } else if (isMostExpensiveQuery) {
      filterResult.products.sort((a, b) => (b.priceVnd || parsePriceToVND(b.price)) - (a.priceVnd || parsePriceToVND(a.price)))
    } else if (isBestRatedQuery) {
      if (userMessage.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes('ban chay')) {
        filterResult.products.sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0))
      } else {
        filterResult.products.sort((a, b) => (b.rating || 0) - (a.rating || 0))
      }
    }
    products = filterResult.products.slice(0, 20)

    // SECOND PASS: If the LLM claims NO products found for a color, but we HAVE them in 'products',
    // we need to force the context to include them explicitly.
    console.log(`[Chat] Final products for LLM context: ${products.length}`)
    productsWithPriceWarning = filterResult.productsWithPriceWarning.filter(
      p => products.some(x => x.id === p.id)
    )

    if (budgetConstraint) {
      console.log(
        `[Chat] Budget filter: mode=${budgetConstraint.mode}, ` +
        `max=${budgetConstraint.maxBudgetVnd}, matched=${products.length}, ` +
        `warnings=${productsWithPriceWarning.length}`
      )

      // No product fits the stated budget: answer honestly instead of hallucinating.
      // Comparison turns are never narrowed — products under discussion must stay in context.
      if (products.length === 0) {
        return {
          message: `Hiện tại cửa hàng chưa tìm thấy sản phẩm phù hợp với ngân sách ${budgetConstraint.amountVnd.toLocaleString('vi-VN')} VND. Bạn có thể tăng ngân sách hoặc cho mình biết mức giá linh hoạt hơn nhé.`,
          products: [],
        }
      }
    }

      } else if (needsProducts && isComparisonTurn) {
    const allProducts = await prisma.product.findMany({
      include: { brand: true },
    })

   const originalComparisonMessage = [...history]
  .reverse()
  .find(
    h =>
      h.role === 'user' &&
      /\b(so sánh|khác nhau|tốt hơn|nên chọn cái nào)\b/i.test(h.content)
  )?.content ?? ''

const comparisonQuery = `${originalComparisonMessage} ${userMessage}`

const candidates = findMentionedProductCandidates(
  comparisonQuery,
  allProducts,
)

    products = [
      ...candidates.matchedProducts,
      ...candidates.ambiguousProducts,
    ].filter(
      (product, index, self) =>
        self.findIndex(p => p.id === product.id) === index
    )

    console.log(
      `[Chat] Comparison products matched: ${
        candidates.matchedProducts.map(p => `${p.name} (id=${p.id})`).join(', ') || 'none'
      }`
    )

    console.log(
      `[Chat] Ambiguous products: ${
        candidates.ambiguousProducts.map(p => `${p.name} (id=${p.id})`).join(', ') || 'none'
      }`
    )

    if (candidates.ambiguousProducts.length > 0) {
      const ambiguousNames = candidates.ambiguousProducts
        .map(p => `- ${p.name}`)
        .join('\n')

      return {
        message:
          `Mình đã tìm thấy ${candidates.matchedProducts.map(p => p.name).join(', ') || 'sản phẩm bạn nhắc đến'}. ` +
          `Tuy nhiên, tên sản phẩm còn lại có nhiều phiên bản:\n${ambiguousNames}\n\n` +
          'Bạn muốn mình so sánh với phiên bản nào?',
        products: products.map(toChatProduct),
      }
    }

    if (candidates.matchedProducts.length < 2) {
      return {
        message: candidates.matchedProducts.length === 0
          ? 'Mình chưa tìm thấy sản phẩm được nhắc đến trong dữ liệu cửa hàng. Bạn kiểm tra lại tên sản phẩm giúp mình nhé.'
          : `Mình tìm thấy ${candidates.matchedProducts[0].name}, nhưng chưa xác định được sản phẩm còn lại. Bạn cho mình biết tên mẫu vợt thứ hai nhé.`,
        products: products.map(toChatProduct),
      }
    }
    } else if (needsProducts) {
    // Standard product query or follow-up pronoun query (e.g. "thế sản phẩm này được mấy sao")
    const isPronounQuery = /\b(san pham nay|cay nay|con nay|no|cai nay|san pham tren|cay do|con do|co mau|mau gi)\b/i.test(userMessage.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))
    
    if (isPronounQuery && history.length > 0) {
      // Find the last assistant message that recommended products or mentioned product names
      const lastAssistantMsg = [...history].reverse().find(h => h.role === 'assistant')
      if (lastAssistantMsg) {
        // Extract all products from the shop to check against the assistant's previous message
        const allProds = await prisma.product.findMany({ include: { brand: true } })
        
        // Match the product name within the assistant's text
        const mentionedInLastMsg = allProds.filter(p => 
          lastAssistantMsg.content.includes(p.name) || 
          lastAssistantMsg.content.toLowerCase().includes(p.name.toLowerCase())
        )
        
        if (mentionedInLastMsg.length > 0) {
          products = mentionedInLastMsg
          console.log(`[Chat] Pronoun context resolution: resolved to ${products.map(p => p.name).join(', ')}`)
        }
      }
    }

    if (products.length === 0) {
      try {
        const retrievedProducts = await retrieveProductsByVector(userMessage, 8)

        products = retrievedProducts.map(item => item.product)

        console.log(`[Chat] RAG retrieval: found ${products.length} relevant products`)
      } catch (error) {
        console.error('[Chat] RAG retrieval failed, using database fallback:', error)
        products = []
      }
    }

    // Nếu RAG không tìm được sản phẩm, dùng truy vấn database thông thường.
    if (products.length === 0) {
      products = await prisma.product.findMany({
        take: 20,
        include: { brand: true },
      })

      console.log(`[Chat] Database fallback: ${products.length} products`)
    }
  } else {
    // Knowledge, technique and small-talk questions do not need product RAG.
    products = []
    productsWithPriceWarning = []
  }


  const productContext = products.map(p => {
    const reviewsStr = p.evaluate ? `[Nhận xét/Bình luận: "${p.evaluate}"]` : 'Chưa có bình luận viết bằng chữ';
    const ratingStr = p.rating ? `${p.rating}/5 sao` : 'Chưa có điểm rating riêng lẻ';
    const salesStr = p.salesCount ? `Đã bán: ${p.salesCount.toLocaleString('vi-VN')} sản phẩm` : 'Chưa có thống kê lượt bán';
    return `- [id ${p.id}] ${p.name} (${p.brand.name}): Giá ${p.price}, Trọng lượng ${p.weight || 'N/A'}, Độ cứng ${p.stiffness || 'N/A'}, Cân bằng ${p.balance || 'N/A'}, Màu sắc ${p.color || 'N/A'}, Đánh giá: ${ratingStr}, ${salesStr}, ${reviewsStr}, Lối chơi: ${p.playstyle || 'N/A'}`;
  }).join('\n')

  // Dynamic per-turn budget instruction (stays out of the static systemInstruction).
  const budgetInstruction = budgetConstraint && !isComparisonTurn
    ? [
        budgetConstraint.mode === 'hard'
          ? `NGÂN SÁCH CỨNG: tối đa ${budgetConstraint.amountVnd.toLocaleString('vi-VN')} VND — chỉ đề xuất sản phẩm có giá không vượt mức này.`
          : budgetConstraint.mode === 'flexible'
          ? `NGÂN SÁCH LINH HOẠT: khách tham khảo ${budgetConstraint.amountVnd.toLocaleString('vi-VN')} VND, chấp nhận khoảng ${budgetConstraint.minBudgetVnd.toLocaleString('vi-VN')}–${budgetConstraint.maxBudgetVnd?.toLocaleString('vi-VN')} VND.`
          : budgetConstraint.mode === 'minimum'
          ? `NGÂN SÁCH TỐI THIỂU: khách muốn giá từ ${budgetConstraint.amountVnd.toLocaleString('vi-VN')} VND trở lên (không có trần giá).`
          : `KHOẢNG NGÂN SÁCH: khách muốn giá từ ${budgetConstraint.minBudgetVnd.toLocaleString('vi-VN')} đến ${budgetConstraint.maxBudgetVnd?.toLocaleString('vi-VN')} VND.`,

        productsWithPriceWarning.length > 0
          ? `CÁC SẢN PHẨM CẦN CẢNH BÁO GIÁ: ${productsWithPriceWarning.map(p => `[id ${p.id}] ${p.name}: ${p.price}`).join('; ')}. Nếu đề xuất sản phẩm trong danh sách này, bắt buộc thông báo giá thực tế có thể vượt mức ngân sách tham khảo của khách.`
          : 'Không có sản phẩm nào trong danh sách hiện tại có khoảng giá vượt mức ngân sách tham khảo.',
      ].join('\n')
    : 'Khách chưa cung cấp ngân sách cụ thể. Không tự suy đoán ngân sách.'

  const jsonContractRule = needsProducts
    ? `QUY TẮC TƯ VẤN SẢN PHẨM (BẮT BUỘC):
1. Chỉ được đề xuất sản phẩm có [id ...] trong danh sách sản phẩm tham khảo phiên bản mới nhất.
2. Không tự bịa tên, giá, id hoặc thông số sản phẩm.
3. Không suy luận hiệu suất, trình độ hoặc mức độ phù hợp nếu dữ liệu không đủ căn cứ.
4. Tối đa 3 sản phẩm.
5. Luôn trả lời bằng JSON: {"message": "nội dung tư vấn tiếng Việt", "recommendedIds": [id1, id2, id3]}.
6. Nếu không có sản phẩm phù hợp, recommendedIds phải là [].`
    : `CHẾ ĐỘ TRẢ LỜI KIẾN THỨC:
1. Trả lời trực tiếp câu hỏi bằng văn bản tiếng Việt tự nhiên, thân thiện và dễ hiểu.
2. Không bắt buộc trả lời bằng JSON.
3. Không đề xuất hoặc liệt kê sản phẩm nếu khách không hỏi về sản phẩm.
4. Có thể giải thích luật cầu lông, kỹ thuật, cách tập luyện và kiến thức thông số thiết bị bằng kiến thức tổng quát chính xác.
5. Không bịa thông tin về sản phẩm cụ thể của cửa hàng.
6. Nếu câu hỏi chưa rõ, hãy hỏi lại ngắn gọn.`;

  const systemInstructionPrompt = `${SYSTEM_PROMPT}\n\n${jsonContractRule}`


  // Try each verified model, and within each model try each API key.
  // Model is only switched on service-level errors (503, model not found).
  // Bad request (400) stops everything — it means the prompt/model combo is wrong, not a key issue.

  // No API keys configured → skip Gemini entirely and use rule-based fallback.
  if (apiKeys.length === 0) {
    console.warn('[Chat] No Gemini API keys configured (checked GEMINI_API_KEYS and GEMINI_API_KEY), using rule-based fallback')
    const fb = generateRuleBasedResponse(userMessage, products, productsWithPriceWarning)
    return { message: fb.message, products: fb.products }
  }

  // Full failover loop (model x key), extracted so it can be unit tested with mocks.
  const outcome = await runGeminiFailover(
    GEMINI_MODELS,
    apiKeys.length,
    async (model, keyIndex) => {
      const genAI = new GoogleGenerativeAI(apiKeys[keyIndex])
      const geminiModel = genAI.getGenerativeModel({
        model,
        systemInstruction: systemInstructionPrompt,
        safetySettings: [
          { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
          { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
          { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
          { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2000,
        }
      })

      const chatHistory = history.map(h => ({
        role: h.role === 'user' ? 'user' : 'model',
        parts: [{ text: h.content }]
      }))

      const chat = geminiModel.startChat({ history: chatHistory })

      // Send per-turn dynamic RAG product context + budget context along with userMessage to ensure fresh data per turn
      const comparisonInstruction = isComparisonTurn
  ? `YÊU CẦU SO SÁNH BẮT BUỘC:
1. Khách hàng đang yêu cầu so sánh các sản phẩm trong danh sách tham khảo.
2. Phải so sánh TẤT CẢ sản phẩm có trong danh sách, không được bỏ sót sản phẩm nào.
3. Phân tích điểm giống và khác nhau dựa trên dữ liệu thực tế: giá, trọng lượng, độ cứng, điểm cân bằng và lối chơi.
4. Không chỉ giới thiệu riêng sản phẩm được nhắc đến ở tin nhắn cuối.
5. Không tự bịa thông số còn thiếu.
6. recommendedIds phải chứa ID của TẤT CẢ sản phẩm đang được so sánh.`
  : ''

const prompt = `[DANH SÁCH SẢN PHẨM THAM KHẢO CHO LƯỢT NÀY]:
${productContext}

${budgetInstruction}

${comparisonInstruction}

Khách hàng hỏi: ${userMessage}`

      try {
        const result = await withTimeout(chat.sendMessage(prompt), GEMINI_TIMEOUT_MS)
        const text = inspectGeminiResponse(result.response)
        if (text && text.trim()) {
          // Diagnostics only — never log API key values.
          console.log(`[Chat] Gemini raw OK: model=${model}, finishReason=${result.response?.candidates?.[0]?.finishReason ?? 'n/a'}, textLen=${text.length}`)
          return { kind: 'success', text }
        }
        return { kind: 'empty' }
      } catch (e: any) {
        console.error(`[Chat] Gemini error (model: ${model}, key index: ${keyIndex}):`, {
          errorType: classifyGeminiError(e).errorType,
          status: e?.response?.status || e?.status,
          message: (e?.message || String(e)).slice(0, 200),
        })
        return { kind: 'error', error: e }
      }
    },
    { backoffMs: GEMINI_BACKOFF_MS, sleep },
  )


  if (outcome.response) {
    // Knowledge questions: return Gemini's natural-language answer without product cards.
    if (!needsProducts) {
      console.log(
        `[Chat] Gemini knowledge response: intent=${intentResult.intent}, products=0`
      )
      return {
        message: outcome.response.trim(),
        products: [],
      }
    }

    // Product questions: validate every recommended ID against the database.
    const byId = new Map(products.map(p => [p.id, p]))

    const validIds = new Set(products.map(p => p.id))
    const rec = extractRecommendation(outcome.response, validIds)
    if (rec) {
      const recProducts = isComparisonTurn
  ? products.map(p => toChatProduct(p))
  : rec.ids.map(id => toChatProduct(byId.get(id)))
      const warningProducts = recProducts.filter(p =>
        productsWithPriceWarning.some(w => w.id === p.id)
      )
      // Tell the customer when a suggested price range may exceed their reference budget.
      // Only attach price warning once if not already present in rec.message
      const priceWarningMessage = (warningProducts.length > 0 && !rec.message.includes('Lưu ý về giá'))
        ? '\n\n**Lưu ý về giá:** Khoảng giá của một số sản phẩm được đề xuất có thể vượt mức ngân sách bạn đưa ra: ' +
          warningProducts.map(p => `${p.name} (${p.price})`).join('; ') +
          '. Bạn nên kiểm tra giá cụ thể trước khi mua.'
        : ''
      const finalMessage = rec.message + priceWarningMessage
      console.log(`[Chat] Gemini OK: model=${outcome.lastModel}, attempts=${outcome.attempts}, msgLen=${rec.message.length}, products=${recProducts.length}`)
      return { message: finalMessage, products: recProducts }
    }
    // Gemini answered but not in the JSON contract: keep the grounded raw text, no cards — never empty.
    console.warn('[Chat] Gemini response ignored the JSON contract; returning text-only answer, products=0')
    return { message: outcome.response, products: [] }
  }

  // All models and keys exhausted → fallback (still DB-grounded, never empty)
  console.warn('[Chat] All Gemini models and API keys failed or exhausted, using rule-based fallback. Last model:', outcome.lastModel, '| Last error type:', outcome.lastErrorType, '| Last error:', outcome.lastError?.message?.slice(0, 200))

  // Fallback AI Rule Engine (when no API key or all keys fail)
  const fb = generateRuleBasedResponse(userMessage, products, productsWithPriceWarning)
  console.log(`[Chat] Rule-based fallback: msgLen=${fb.message.length}, products=${fb.products.length}`)
  return { message: fb.message, products: fb.products }
}


// Rule-based response generation for offline/fallback mode.
// Only returns grounded product data and never infers product suitability.
export function generateRuleBasedResponse(
  query: string,
  products: any[],
  productsWithPriceWarning: any[] = []
): { message: string; products: ChatProduct[] } {
  const q = query.toLowerCase()
  // Non-product questions must never receive product cards in fallback mode.
  const intent = classifyIntent(query)

  if (!intent.needsProducts) {
    switch (intent.intent) {
      case 'small_talk':
        return {
          message: 'Chào bạn! Mình là trợ lý AI của Ace Badminton Shop. Bạn muốn tìm hiểu về cầu lông hay cần mình hỗ trợ điều gì?',
          products: [],
        }
      case 'product_preference':
        return {
          message:
            'Mình đã hiểu sở thích và lối chơi bạn vừa chia sẻ. Tuy nhiên, dựa trên thông số hiện có, mình chưa thể xác định chính xác cây vợt phù hợp chỉ từ sở thích tấn công, phòng thủ hoặc thích smash. ' +
            'Bạn có thể cho mình biết thêm trình độ chơi, ngân sách hoặc yêu cầu về trọng lượng và điểm cân bằng để mình hỗ trợ tư vấn chính xác hơn nhé.',
          products: [],
        }
      case 'equipment_knowledge':
        return {
          message:
            'Mình có thể giải thích các thông số vợt như trọng lượng U, điểm cân bằng, độ cứng thân vợt và sức căng dây. ' +
            'Bạn muốn tìm hiểu thông số nào?',
          products: [],
        }

      case 'technique':
        return {
          message:
            'Để cải thiện kỹ thuật cầu lông, bạn nên tập đúng động tác, tăng dần cường độ và chú ý di chuyển chân. ' +
            'Bạn muốn tìm hiểu kỹ thuật nào cụ thể để mình hướng dẫn chi tiết hơn?',
          products: [],
        }

      case 'badminton_knowledge':
        return {
          message:
            'Mình có thể hỗ trợ giải thích luật chơi, cách tính điểm, vị trí thi đấu và các kiến thức cầu lông. ' +
            'Bạn hãy cho mình biết nội dung cụ thể muốn tìm hiểu nhé.',
          products: [],
        }

      case 'out_of_scope':
        return {
          message:
            'Mình là trợ lý của Ace Badminton Shop, chuyên hỗ trợ các nội dung liên quan đến cầu lông và vợt cầu lông. ' +
            'Bạn có câu hỏi nào về cầu lông không?',
          products: [],
        }

      default:
        return {
          message: 'Bạn có thể nói rõ hơn điều muốn tìm hiểu để mình hỗ trợ chính xác nhé.',
          products: [],
        }
    }
  }


  const line = (p: any) =>
    `- **${p.name}** (${p.brand?.name || 'Chưa rõ hãng'}) — ${p.price || 'Chưa có giá'}`

  const priceWarning = (top: any[]) => {
    const warningProducts = top.filter(p =>
      productsWithPriceWarning.some(w => w.id === p.id)
    )

    if (warningProducts.length === 0) return ''

    return (
      '\n\n**Lưu ý về giá:** Một số sản phẩm có khoảng giá có thể vượt mức ngân sách tham khảo: ' +
      warningProducts.map(p => `${p.name} (${p.price})`).join('; ') +
      '. Bạn nên kiểm tra giá cụ thể trước khi mua.'
    )
  }

  // Do not infer racket suitability from isolated specifications.
  const asksSuitability =
    /tấn công|smash|phòng thủ|người mới|mới chơi|dễ đánh|lối chơi|phong cách chơi|đánh mạnh|cổ tay/i.test(q)

  if (asksSuitability) {
   return {
    message:
      'Mình chưa thể xác định cây vợt nào phù hợp với lối chơi hoặc trình độ của bạn chỉ từ các thông số hiện có. ' +
      'Mình có thể giúp bạn so sánh những thông tin được cung cấp như trọng lượng, độ cứng, điểm cân bằng và giá. ' +
      'Bạn có thể cho mình biết tiêu chí thông số hoặc ngân sách muốn ưu tiên nhé.',
    products: [],
   }
  }

  // Match budget / price requests.
  if (q.includes('giá') || q.includes('rẻ') || q.includes('triệu')) {
    const top = products.slice(0, 3)
    const list = top.map(line).join('\n') ||
      '- Chưa có sản phẩm phù hợp trong dữ liệu hiện tại'

    return {
      message:
        `Một số sản phẩm trong dữ liệu cửa hàng:\n${list}${priceWarning(top)}\n\n` +
        'Bạn có thể cho mình biết mức ngân sách hoặc thương hiệu muốn tìm hiểu thêm.',
      products: top.map(toChatProduct),
    }
  }

  // Generic fallback: show at most 3 products without unsupported claims.
  const top = products.slice(0, 3)
  const list = top.map(line).join('\n') ||
    '- Chưa có sản phẩm phù hợp trong dữ liệu hiện tại'

  return {
    message:
      `Mình tìm thấy một số thông tin sản phẩm trong dữ liệu cửa hàng:\n${list}${priceWarning(top)}\n\n` +
      'Bạn có thể cho mình biết ngân sách, thương hiệu hoặc thông số muốn tìm hiểu. ' +
      'Mình sẽ hỗ trợ so sánh dựa trên dữ liệu hiện có.',
    products: top.map(toChatProduct),
  }
}