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
let currentKeyIndex = 0

function getNextGenAI(): GoogleGenerativeAI | null {
  if (apiKeys.length === 0) return null
  const key = apiKeys[currentKeyIndex]
  currentKeyIndex = (currentKeyIndex + 1) % apiKeys.length
  return new GoogleGenerativeAI(key)
}

// Load system prompt from file (allows Tú to update prompt without code changes)
// In ts-node-dev, cwd = backend/, project root is one level up
const SYSTEM_PROMPT_PATH = path.join(process.cwd(), '..', 'prompts', 'system_prompt_v1.md')
let SYSTEM_PROMPT = `Bạn là Chuyên gia Tư vấn Cầu lông của Ace Badminton Shop.`
try {
  SYSTEM_PROMPT = fs.readFileSync(SYSTEM_PROMPT_PATH, 'utf-8')
} catch (e) {
  console.warn('Could not load system_prompt_v1.md, using fallback prompt:', e)
}

// Model from env, fallback to gemini-4-hydrogen (stable, Nov 2026).
// gemini-1.5-flash is shut down (404); gemini-2.5-flash is deprecated (routes to gemini-3.5-flash-lite).
// Override via GEMINI_MODEL env var on Render if a different model is preferred.
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-4-hydrogen'

// Timeout for a single Gemini generateContent call (ms)
const GEMINI_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS || '30000')

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | null = null
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Gemini request timed out after ${ms}ms`)), ms)
  })
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer)
  })
}

interface ChatOptions {
  budget?: number // max budget in VND
}

export async function handleChatMessage(
  userMessage: string,
  history: { role: 'user' | 'assistant'; content: string }[] = [],
  options: ChatOptions = {}
): Promise<string> {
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
    `- ${p.name} (${p.brand.name}): Giá ${p.price}, Trọng lượng ${p.weight}, Độ cứng ${p.stiffness}, Cân bằng ${p.balance}, Lối chơi: ${p.playstyle}`
  ).join('\n')

  const fullSystemPrompt = `${SYSTEM_PROMPT}\n\nDanh sách sản phẩm tham khảo tại Ace Badminton:\n${productContext}`

  // Try each API key (up to all keys) with failover on retryable errors
  const maxAttempts = apiKeys.length > 0 ? apiKeys.length : 1
  let lastError: any = null
  let lastErrorType: string = 'unknown'

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const genAI = getNextGenAI()
    if (!genAI) break

    try {
      const model = genAI.getGenerativeModel({
        model: GEMINI_MODEL,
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

      const chat = model.startChat({ history: chatHistory })

      // Combine system prompt with user message for the first turn
      const prompt = history.length === 0
        ? `${fullSystemPrompt}\n\nKhách hàng hỏi: ${userMessage}`
        : userMessage

      const result = await withTimeout(chat.sendMessage(prompt), GEMINI_TIMEOUT_MS)
      const response = result.response.text()

      if (response && response.trim()) {
        console.log(`[Chat] Gemini responded successfully (model: ${GEMINI_MODEL}, key index: ${(currentKeyIndex - 1 + apiKeys.length) % apiKeys.length})`)
        return response
      }
      console.warn('[Chat] Gemini returned empty response')
      lastError = new Error('Empty response from Gemini')
      lastErrorType = 'empty_response'
    } catch (e: any) {
      lastError = e
      const status = e?.response?.status || e?.status || e?.code
      const message = e?.message || String(e)
      const isTimeout = message.includes('timeout') || message.includes('Timed out')
      const isRateLimit = status === 429 || message.includes('quota') || message.includes('rate limit')
      const isForbidden = status === 403
      const isModelNotFound = status === 404
      const isBadRequest = status === 400
      const isNetworkError = !status && !isTimeout

      // Phân loại lỗi rõ ràng để log, không ghi API key (chỉ log key index)
      if (isTimeout) {
        lastErrorType = 'timeout'
      } else if (isRateLimit) {
        lastErrorType = 'rate_limit'
      } else if (isForbidden) {
        lastErrorType = 'forbidden'
      } else if (isModelNotFound) {
        lastErrorType = 'model_not_found'
      } else if (isBadRequest) {
        lastErrorType = 'bad_request'
      } else if (isNetworkError) {
        lastErrorType = 'network_error'
      } else {
        lastErrorType = 'unknown'
      }

      // Retryable: timeout, rate limit (429), server errors (5xx). Not retryable: 400, 403, 404.
      const isRetryable = isTimeout || isRateLimit || status === 503 || status === 500

      console.error(`[Chat] Gemini error (attempt ${attempt + 1}/${maxAttempts}, key index: ${(currentKeyIndex - 1 + apiKeys.length) % apiKeys.length}, model: ${GEMINI_MODEL}):`, {
        errorType: lastErrorType,
        status,
        message: message.slice(0, 200),
        isRetryable,
      })

      // Lỗi không retryable (400, 403, 404 model not found) -> dừng rotation, không thử key khác
      // Timeout và rate limit là retryable -> tiếp tục thử key tiếp theo
      if (!isRetryable) {
        console.warn(`[Chat] Non-retryable error (type: ${lastErrorType}, status: ${status}), stopping key rotation`)
        break
      }
      // Ngược lại: tiếp tục vòng lặp để thử API key tiếp theo
    }
  }

  // All keys exhausted or no keys configured → fallback
  if (apiKeys.length === 0) {
    console.warn('[Chat] No Gemini API keys configured (checked GEMINI_API_KEYS and GEMINI_API_KEY), using rule-based fallback')
  } else {
    console.warn('[Chat] All Gemini API keys failed or exhausted, using rule-based fallback. Last error type:', lastErrorType, '| Last error:', lastError?.message?.slice(0, 200))
  }

  // Fallback AI Rule Engine (when no API key or all keys fail)
  return generateRuleBasedResponse(userMessage, products)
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

// Rule-based response generation for offline/fallback mode
function generateRuleBasedResponse(query: string, products: any[]): string {
  const q = query.toLowerCase()

  // Match attack / smash
  if (q.includes('tấn công') || q.includes('smash') || q.includes('mạnh')) {
    const matched = products.filter(p => p.balance?.includes('Nặng đầu') || p.playstyle?.toLowerCase().includes('smash'))
    const list = matched.slice(0, 3).map(p => `- **${p.name}** (${p.brand.name}) — ${p.price}`)
      .join('\n') || '- Không có sản phẩm nặng đầu phù hợp trong dữ liệu hiện tại'
    return `Đề xuất vợt **tấn công / smash**:\n${list}\n\nNếu cần so sánh thêm thông số, bạn cứ hỏi.`
  }

  // Match budget / price
  if (q.includes('giá') || q.includes('rẻ') || q.includes('dưới 2 triệu') || q.includes('triệu')) {
    const list = products.slice(0, 3).map(p => `- **${p.name}** (${p.brand.name}) — ${p.price}`).join('\n') || '- Chưa có sản phẩm phù hợp trong phạm vi này'
    return `Các mẫu vợt phổ biến:\n${list}\n\nBạn muốn lọc theo mức giá hay thương hiệu nào không?`
  }

  // Match beginner / defense
  if (q.includes('mới') || q.includes('phòng thủ') || q.includes('dễ đánh') || q.includes('nhẹ')) {
    const list = products.filter(p => p.stiffness?.includes('Trung bình') || p.weight?.includes('4U'))
      .slice(0, 3).map(p => `- **${p.name}** (${p.brand.name}) — ${p.price}`).join('\n')
      || '- Chưa có sản phẩm phù hợp cho người mới'
    return `Dành cho người mới / lối đánh **phòng thủ**:\n${list}\n\nBạn có muốn xem chi tiết thông số một mẫu không?`
  }

  // Generic fallback
  const top3 = products.slice(0, 3).map(p => `- **${p.name}** (${p.brand.name}) — ${p.price}`).join('\n')
  return `Hiểu rồi! Dưới đây là một vài gợi ý từ cửa hàng:\n${top3}\n\nNếu bạn chưa chắc chắn, hãy chia sẻ thêm:\n- Ngân sách dự kiến\n- Trình độ (mới / phong trào / nâng cao)\n- Lối chơi (tấn công / phòng thủ / toàn diện)\nMình sẽ tư vấn sát nhất.`
}