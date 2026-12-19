import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from '@google/generative-ai'
import { PrismaClient } from '@prisma/client'
import fs from 'fs'
import path from 'path'

const prisma = new PrismaClient()

// Initialize Gemini client with multi-key support (GEMINI_API_KEYS takes priority, fallback to GEMINI_API_KEY)
function parseApiKeys(): string[] {
  const keysEnv = process.env.GEMINI_API_KEYS
  const singleKey = process.env.GEMINI_API_KEY
  if (keysEnv && keysEnv.trim()) {
    return keysEnv.split(',').map(k => k.trim()).filter(Boolean)
  }
  if (singleKey && singleKey.trim()) {
    return [singleKey.trim()]
  }
  return []
}

const apiKeys = parseApiKeys()

// Load system prompt from file (allows Tú to update prompt without code changes)
// In ts-node-dev, cwd = backend/, project root is one level up
const SYSTEM_PROMPT_PATH = path.join(process.cwd(), '..', 'prompts', 'system_prompt_v1.md')
let SYSTEM_PROMPT = `Bạn là Chuyên gia Tư vấn Cầu lông của Ace Badminton Shop.`
try {
  SYSTEM_PROMPT = fs.readFileSync(SYSTEM_PROMPT_PATH, 'utf-8')
} catch (e) {
  console.warn('Could not load system_prompt_v1.md, using fallback prompt:', e)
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
  if (status === 403) {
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
  imageUrl: string
}

export interface ChatResult {
  message: string
  products: ChatProduct[]
}

function toChatProduct(p: any): ChatProduct {
  return {
    id: p.id,
    name: p.name,
    brand: p.brand?.name || 'Chưa rõ hãng',
    price: p.price || '',
    priceVnd: p.priceVnd ?? null,
    imageUrl: p.imageUrl || '',
  }
}

// Pure JSON extractor for the Gemini recommendation contract:
// {"message": "...", "recommendedIds": [id...]} (optionally fenced in ```json).
// Returns null when the text is not valid JSON with the required fields,
// so the caller falls back to the text-only answer. Only ids present in
// `validIds` survive (AI can never invent ids), capped at 6.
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
      ids: parsed.recommendedIds.filter((id: any) => typeof id === 'number' && validIds.has(id)).slice(0, 6),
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
  // Fetch products for context grounding
  // If budget provided, use priceVnd for efficient DB-level filtering
  let products: any[]
  if (options.budget && options.budget > 0) {
    products = await prisma.product.findMany({
      where: { priceVnd: { lte: options.budget } },
      take: 20,
      include: { brand: true },
      orderBy: { priceVnd: 'asc' },
    })
    // If too few after filtering, fall back to broader search
    if (products.length < 3) {
      console.warn(`Only ${products.length} products under budget ${options.budget}, falling back to broader search`)
      products = await prisma.product.findMany({
        take: 20,
        include: { brand: true },
      })
    }
  } else {
    products = await prisma.product.findMany({
      take: 20,
      include: { brand: true },
    })
  }

  const productContext = products.map(p =>
    `- [id ${p.id}] ${p.name} (${p.brand.name}): Giá ${p.price}, Trọng lượng ${p.weight}, Độ cứng ${p.stiffness}, Cân bằng ${p.balance}, Lối chơi: ${p.playstyle}`
  ).join('\n')

  const jsonContractRule = `QUY TẮC ĐỀ XUẤT (BẮT BUỘC TRONG MỌI LƯỢT):\n1. Chỉ được đề xuất sản phẩm có [id ...] trong danh sách sản phẩm tham khảo phiên bản mới nhất; tuyệt đối không tự bịa tên, giá hay id.\n2. Luôn trả lời bằng JSON: {"message": "tư vấn ngắn gọn, chuyên nghiệp, tiếng Việt", "recommendedIds": [id1, id2]} — tối đa 6 id; nếu không có sản phẩm phù hợp thì recommendedIds: [].`

  const systemInstructionPrompt = `${SYSTEM_PROMPT}\n\n${jsonContractRule}`

  // Try each verified model, and within each model try each API key.
  // Model is only switched on service-level errors (503, model not found).
  // Bad request (400) stops everything — it means the prompt/model combo is wrong, not a key issue.

  // No API keys configured → skip Gemini entirely and use rule-based fallback.
  if (apiKeys.length === 0) {
    console.warn('[Chat] No Gemini API keys configured (checked GEMINI_API_KEYS and GEMINI_API_KEY), using rule-based fallback')
    const fb = generateRuleBasedResponse(userMessage, products)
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
          maxOutputTokens: 500,
        }
      })

      const chatHistory = history.map(h => ({
        role: h.role === 'user' ? 'user' : 'model',
        parts: [{ text: h.content }]
      }))

      const chat = geminiModel.startChat({ history: chatHistory })

      // Send per-turn dynamic RAG product context along with userMessage to ensure fresh data per turn
      const prompt = `[DANH SÁCH SẢN PHẨM THAM KHẢO CHO LƯỢT NÀY]:\n${productContext}\n\nKhách hàng hỏi: ${userMessage}`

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
    const byId = new Map(products.map(p => [p.id, p]))
    const validIds = new Set(products.map(p => p.id))
    const rec = extractRecommendation(outcome.response, validIds)
    if (rec) {
      const recProducts = rec.ids.map(id => toChatProduct(byId.get(id)))
      console.log(`[Chat] Gemini OK: model=${outcome.lastModel}, attempts=${outcome.attempts}, msgLen=${rec.message.length}, products=${recProducts.length}`)
      return { message: rec.message, products: recProducts }
    }
    // Gemini answered but not in the JSON contract: keep the grounded raw text, no cards — never empty.
    console.warn('[Chat] Gemini response ignored the JSON contract; returning text-only answer, products=0')
    return { message: outcome.response, products: [] }
  }

  // All models and keys exhausted → fallback (still DB-grounded, never empty)
  console.warn('[Chat] All Gemini models and API keys failed or exhausted, using rule-based fallback. Last model:', outcome.lastModel, '| Last error type:', outcome.lastErrorType, '| Last error:', outcome.lastError?.message?.slice(0, 200))

  // Fallback AI Rule Engine (when no API key or all keys fail)
  const fb = generateRuleBasedResponse(userMessage, products)
  console.log(`[Chat] Rule-based fallback: msgLen=${fb.message.length}, products=${fb.products.length}`)
  return { message: fb.message, products: fb.products }
}

// Helper: parse price string to VND for budget filtering
function parsePriceToVND(priceStr: string): number {
  if (!priceStr) return Infinity
  const map: Record<string, number> = { 'triệu': 1_000_000, 'tỷ': 1_000_000_000, 'nghìn': 1_000 }
  const matches = [...priceStr.matchAll(/([\d,.]+)\s*([a-zà-ỹ]+)/gi)]
  if (matches.length > 0) {
    const lastMatch = matches[matches.length - 1]
    const num = parseFloat(lastMatch[1].replace(',', '.'))
    const unit = lastMatch[2].toLowerCase()
    return num * (map[unit] || 1)
  }
  const nums = priceStr.match(/[\d,.]+/g)
  if (nums && nums.length > 0) {
    return parseFloat(nums[nums.length - 1].replace(',', '.'))
  }
  return Infinity
}

// Rule-based response generation for offline/fallback mode.
// Returns DB-grounded products that exactly match what the text lists.
export function generateRuleBasedResponse(query: string, products: any[]): { message: string; products: ChatProduct[] } {
  const q = query.toLowerCase()
  const line = (p: any) => `- **${p.name}** (${p.brand.name}) — ${p.price}`

  // Match attack / smash
  if (q.includes('tấn công') || q.includes('smash') || q.includes('mạnh')) {
    const top = products.filter(p => p.balance?.includes('Nặng đầu') || p.playstyle?.toLowerCase().includes('smash')).slice(0, 3)
    const list = top.map(line).join('\n') || '- Không có sản phẩm nặng đầu phù hợp trong dữ liệu hiện tại'
    return { message: `Đề xuất vợt **tấn công / smash**:\n${list}\n\nNếu cần so sánh thêm thông số, bạn cứ hỏi.`, products: top.map(toChatProduct) }
  }

  // Match budget / price
  if (q.includes('giá') || q.includes('rẻ') || q.includes('dưới 2 triệu') || q.includes('triệu')) {
    const top = products.slice(0, 3)
    const list = top.map(line).join('\n') || '- Chưa có sản phẩm phù hợp trong phạm vi này'
    return { message: `Các mẫu vợt phổ biến:\n${list}\n\nBạn muốn lọc theo mức giá hay thương hiệu nào không?`, products: top.map(toChatProduct) }
  }

  // Match beginner / defense
  if (q.includes('mới') || q.includes('phòng thủ') || q.includes('dễ đánh') || q.includes('nhẹ')) {
    const top = products.filter(p => p.stiffness?.includes('Trung bình') || p.weight?.includes('4U')).slice(0, 3)
    const list = top.map(line).join('\n') || '- Chưa có sản phẩm phù hợp cho người mới'
    return { message: `Dành cho người mới / lối đánh **phòng thủ**:\n${list}\n\nBạn có muốn xem chi tiết thông số một mẫu không?`, products: top.map(toChatProduct) }
  }

  // Generic fallback
  const top = products.slice(0, 3)
  const list = top.map(line).join('\n')
  return {
    message: `Hiểu rồi! Dưới đây là một vài gợi ý từ cửa hàng:\n${list}\n\nNếu bạn chưa chắc chắn, hãy chia sẻ thêm:\n- Ngân sách dự kiến\n- Trình độ (mới / phong trào / nâng cao)\n- Lối chơi (tấn công / phòng thủ / toàn diện)\nMình sẽ tư vấn sát nhất.`,
    products: top.map(toChatProduct),
  }
}