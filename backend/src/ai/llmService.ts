
import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from '@google/generative-ai'
import { PrismaClient } from '@prisma/client'
import fs from 'fs'
import path from 'path'
import { ProductRetrievalService, CompactProduct } from './productRetrievalService'

const prisma = new PrismaClient()

// Model can be changed through GEMINI_MODEL in .env
const MODEL_NAME = process.env.GEMINI_MODEL || 'gemini-3.5-flash'

// Initialize Gemini client factory for multi-key management
const apiKeyString = process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || '';
const apiKeys = apiKeyString.split(',').map(k => k.trim()).filter(Boolean);

interface KeyStatus {
  key: string;
  availableAt: number;
}
let keyStatuses: KeyStatus[] = apiKeys.map(key => ({ key, availableAt: 0 }));
let currentKeyIndex = 0;

async function getModelWithFailover(
  history: { role: 'user' | 'assistant'; content: string }[], 
  userMessage: string,
  systemPrompt: string
) {
  const now = Date.now();
  
  // Find next available key
  for (let i = 0; i < keyStatuses.length; i++) {
    const idx = (currentKeyIndex + i) % keyStatuses.length;
    if (keyStatuses[idx].availableAt <= now) {
      currentKeyIndex = idx;
      const key = keyStatuses[idx].key;
      const genAI = new GoogleGenerativeAI(key);
      const model = genAI.getGenerativeModel({
        model: MODEL_NAME,
        systemInstruction: {
          role: 'system',
          parts: [{ text: systemPrompt }]
        },
        safetySettings: [
          { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
          { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
          { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
          { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
        ],
        generationConfig: { temperature: 0.4, maxOutputTokens: 4096 }
      });
      
      try {
        const chat = model.startChat({
          history: history.map(item => ({
            role: item.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: item.content }]
          }))
        });
        return await chat.sendMessage(userMessage);
      } catch (error: any) {
        if (error.status === 429 || error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED')) {
          console.warn(`Key exhausted: ${key.slice(0, 4)}... Marking unavailable.`);
          keyStatuses[idx].availableAt = now + 1000 * 60 * 60; // 1 hour cooldown
          continue; // Try next
        }
        throw error; // Don't rotate on 400/403/server errors
      }
    }
  }
  throw new Error('ALL_KEYS_EXHAUSTED');
}

// Load system prompt
const SYSTEM_PROMPT_PATH = path.join(
  process.cwd(),
  '..',
  'prompts',
  'system_prompt_v1.md'
)

let SYSTEM_PROMPT = `
Bạn là chuyên gia tư vấn cầu lông của Ace Badminton Shop.
Bạn tư vấn vợt dựa trên dữ liệu sản phẩm thực tế.
`

try {
  SYSTEM_PROMPT = fs.readFileSync(
    SYSTEM_PROMPT_PATH,
    'utf-8'
  )
} catch (error) {
  console.warn('Không tìm thấy system prompt, sử dụng prompt mặc định.')
}

interface ChatOptions {
  budget?: number
}

export interface Product {
  id: number
  name: string
  series: string | null
  price: string
  priceVnd?: number | null
  weight?: string | null
  stiffness?: string | null
  balance?: string | null
  playstyle?: string | null
  imageUrl?: string | null
  brand?: {
    name: string
  } | null
}

// Structured product record returned to the frontend for card rendering.
// Every field comes straight from a database row — never invented.
export interface ChatProduct {
  id: number
  name: string
  brand: string | null
  price: string
  priceVnd: number | null
  imageUrl: string | null
  weight: string | null
  stiffness: string | null
  balance: string | null
  playstyle: string | null
}

export interface ChatResult {
  message: string
  products: ChatProduct[]
  matched: boolean
}

interface Intent {
  budgetMax?: number
  budgetMin?: number
  brands: string[]
  style?: 'attack' | 'defense' | 'balanced'
  level?: 'beginner' | 'intermediate' | 'advanced'
  cheapest: boolean
  lighter: boolean
  query: string
}

// Fallback price parser (only used if a row's priceVnd is ever null).
function priceToVnd(price: string): number {
  const t = (price || '').toLowerCase()
  const units: Record<string, number> = { 'triệu': 1e6, 'ty': 1e9, 'nghìn': 1e3, 'k': 1e3, 'm': 1e6 }
  const m = [...t.matchAll(/(\d+(?:[.,]\d+)?)\s*(triệu|ty|nghìn|k|m)/g)]
  if (m.length) {
    const last = m[m.length - 1]
    return Math.round(parseFloat(last[1].replace(',', '.')) * (units[last[2]] || 1))
  }
  const nums = t.match(/\d+/g)
  return nums ? Math.round(parseFloat(nums[nums.length - 1])) : 0
}

// Read the max budget ("dưới 2 triệu", "tối đa 3 triệu", "1,5–2,5 triệu") from text.
// A price range resolves to its upper bound, so "1–1,8 triệu" -> 1,800,000.
function extractBudget(text: string): number | undefined {
  const t = (text || '').toLowerCase()
  const units: Record<string, number> = { 'triệu': 1e6, 'ty': 1e9, 'nghìn': 1e3, 'k': 1e3, 'm': 1e6 }
  const m = [...t.matchAll(/(\d+(?:[.,]\d+)?)\s*(triệu|ty|nghìn|k|m)/g)]
  if (!m.length) return undefined
  const last = m[m.length - 1]
  return Math.round(parseFloat(last[1].replace(',', '.')) * (units[last[2]] || 1))
}

// Understand the customer's intent from the current message plus prior USER turns
// (last mention wins) so follow-ups keep budget/brand/style context.
export function extractIntent(
  userMessage: string,
  history: { role: 'user' | 'assistant'; content: string }[],
  options: { budget?: number }
): Intent {
  const intent: Intent = {
    budgetMax: options.budget || undefined,
    brands: [],
    cheapest: false,
    lighter: false,
    query: userMessage,
  }
  const texts = [
    ...history.filter(h => h.role === 'user').map(h => h.content),
    userMessage,
  ]
  let extractedBudget: number | undefined = undefined;
  for (const t of texts) {
    const b = extractBudget(t)
    if (b) extractedBudget = b;
  }

  const low = userMessage.toLowerCase()
  
  // Handle budget direction
  if (/trên|cao hơn|hơn/.test(low)) {
    intent.budgetMin = extractedBudget;
    intent.budgetMax = undefined; 
  } else {
    intent.budgetMax = extractedBudget;
  }
  
  // Handle "không giới hạn" or "vợt đắt nhất"
  if (/không giới hạn|đắt nhất|cao cấp nhất|tiền không thành vấn đề/.test(low)) {
    intent.budgetMax = undefined;
    intent.budgetMin = undefined;
  }
  
  for (const brand of ['yonex', 'lining', 'victor']) {
    if (low.includes(brand)) intent.brands.push(brand)
  }
  if (/rẻ nhất|giá rẻ|tiết kiệm|rẻ hơn/.test(low)) intent.cheapest = true
  if (/nhẹ nhất|nào nhẹ|nhẹ hơn|siêu nhẹ|vợt nhẹ|rất nhẹ/.test(low)) intent.lighter = true
  if (/tấn công|smash|đập cầu|thiên công/.test(low)) intent.style = 'attack'
  else if (/phòng thủ|điều cầu|react|phản xạ|khéo/.test(low)) intent.style = 'defense'
  else if (/toàn diện|cân bằng/.test(low)) intent.style = 'balanced'
  if (/người mới|mới chơi|dễ đánh|phong trào|bắt đầu/.test(low)) intent.level = 'beginner'
  else if (/trình độ cao|nâng cao|giỏi|vô địch|pro/.test(low)) intent.level = 'advanced'
  else if (/khá|trung cấp|trung gian/.test(low)) intent.level = 'intermediate'
  return intent
}

// Relevance score of a product to the intent (name mentions, style, level).
function scoreProduct(p: Product, intent: Intent): number {
  let s = 0
  const hay = [p.name, p.series, p.brand?.name, p.playstyle, p.balance, p.stiffness, p.weight]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
  const q = (intent.query || '').toLowerCase()
  for (const tok of (p.name || '').toLowerCase().split(/[\s/]+/).filter(t => t.length > 2)) {
    if (q.includes(tok)) s += 4
  }
  if (intent.style === 'attack' && /tấn công|smash|nặng đầu|đập/.test(hay)) s += 2
  if (intent.style === 'defense' && /phòng thủ|điều cầu|nhẹ đầu|phản|react/.test(hay)) s += 2
  if (intent.style === 'balanced' && /cân bằng|toàn diện|công thủ/.test(hay)) s += 2
  if (intent.level === 'beginner' && /người mới|phong trào|dễ|trung bình|dẻo/.test(hay)) s += 2
  if (intent.level === 'advanced' && /trình độ cao|nâng cao|pro|siêu cứng|giỏi|khá/.test(hay)) s += 2
  if (intent.level === 'intermediate' && /khá|trung cấp|trung gian|cân đối/.test(hay)) s += 2
  return s
}

// Highest U-number offered by a racket (bigger U = lighter frame, e.g. 6U≈72g).
function uWeight(p: Product): number {
  const m = (p.weight || '').match(/(\d)U\b/gi)
  if (!m) return 0
  return Math.max(...m.map(s => parseInt(s[0], 10)))
}

// Filter + rank the shop's real products by intent.
// Instead of a hard filter, products within budget get a significant boost.
// This ensures that if the shop lacks exact matches, the model still sees
// and can recommend relevant alternatives, explaining the price difference.
export function retrieveAndRank(all: Product[], intent: Intent): Product[] {
  let scored = all.map(p => {
    let s = scoreProduct(p, intent);
    const price = (p.priceVnd ?? priceToVnd(p.price));
    
    if (intent.budgetMax) {
      const tolerance = Math.max(1000000, intent.budgetMax * 0.25);
      if (price <= intent.budgetMax) {
        s += 100; // In-budget boost
      } else if (price <= intent.budgetMax + tolerance) {
        s += 50;  // Near-budget boost
      } else {
        s -= 30;  // Over-budget penalty
      }
    }

    if (intent.budgetMin) {
      if (price >= intent.budgetMin) {
        s += 100; // Above min budget boost
      } else {
        s -= 50;  // Below min budget penalty
      }
    }

    return { p, s };
  });

  if (intent.lighter) {
    scored.sort((a, b) => uWeight(b.p) - uWeight(a.p) || b.s - a.s)
  } else if (intent.cheapest) {
    scored.sort((a, b) =>
      (a.p.priceVnd ?? priceToVnd(a.p.price)) - (b.p.priceVnd ?? priceToVnd(b.p.price)) || b.s - a.s
    )
  } else {
    scored.sort((a, b) => b.s - a.s || (b.p.priceVnd || 0) - (a.p.priceVnd || 0));
  }
  return scored.map(x => x.p)
}

function toChatProduct(p: Product): ChatProduct {
  return {
    id: p.id,
    name: p.name,
    brand: p.brand?.name || null,
    price: p.price,
    priceVnd: p.priceVnd ?? null,
    imageUrl: p.imageUrl || null,
    weight: p.weight || null,
    stiffness: p.stiffness || null,
    balance: p.balance || null,
    playstyle: p.playstyle || null,
  }
}

// DB-grounded product context passed to the model.
// Optimized: More compact context for token reduction
export function formatProductContext(list: Product[]): string {
  return list
    .map((p, i) => {
      const vnd = (p.priceVnd ?? priceToVnd(p.price)).toLocaleString('vi-VN')
      return `${i + 1}. [${p.id}] ${p.name} | Hãng: ${p.brand?.name || '-'} | Giá: ${p.price} (~${vnd} VNĐ) | Nặng: ${p.weight || '-'} | Cứng: ${p.stiffness || '-'} | Cân bằng: ${p.balance || '-'} | Lối chơi: ${p.playstyle || '-'}`
    })
    .join('\n')
}

export async function handleChatMessage(
  userMessage: string,
  history: { role: 'user' | 'assistant'; content: string }[] = [],
  options: ChatOptions = {}
): Promise<ChatResult> {

  try {
    if (!userMessage.trim()) {
      return { message: 'Bạn hãy nhập câu hỏi để tôi có thể tư vấn nhé.', products: [], matched: false }
    }

    // 1. Retrieve products using the new optimized service
    const compactProducts = await ProductRetrievalService.retrieveCompact()
    const allProducts: Product[] = compactProducts.map((p) => ({
      ...p,
      brand: p.brandName ? { name: p.brandName } : null
    })) as any

    // 2. Understand the request, then retrieve the relevant shop products
    const intent = extractIntent(userMessage, history, options)
    const retrieved = retrieveAndRank(allProducts, intent)
    const contextProducts = retrieved.slice(0, 10) // passed to the model
    const cardProducts = retrieved.slice(0, 6) // returned as structured cards
    const matched = contextProducts.length > 0

    // 3. Real, DB-grounded product context (only what the shop actually has)
    const productContext = matched
      ? formatProductContext(contextProducts)
      : 'HỆ THỐNG CHƯA TÌM THẤY SẢN PHẨM NÀO phù hợp với tiêu chí trên trong cơ sở dữ liệu của cửa hàng.'

    // Anchor the model to the shop's real brand set so it cannot invent brands
    const brandNames = [...new Set(allProducts.map(p => p.brand?.name).filter(Boolean))].join(', ') || 'chưa có dữ liệu'

    // 4. Create compact system instruction
    const fullSystemPrompt = `
Bạn là chuyên gia tư vấn vợt cầu lông tại Ace Badminton Shop.
Dựa vào dữ liệu dưới đây, tư vấn cho khách hàng dựa trên lối chơi, trình độ, ngân sách.

QUY TẮC:
1. Chỉ dùng "DỮ LIỆU SẢN PHẨM" dưới đây. Tuyệt đối không tự bịa thông số, giá, hoặc đề xuất sản phẩm ngoài.
2. Nếu khách hỏi so sánh, chỉ ra ưu/nhược điểm (cứng/dẻo, nặng/nhẹ đầu...).
3. Luôn trả lời bằng JSON: {"message": "Tư vấn ngắn gọn, chuyên nghiệp, tiếng Việt", "recommendedIds": [id1, id2, id3]}.
4. NẾU không tìm thấy phù hợp, recommendedIds = [].
5. Giá duy nhất được dùng là giá trong DỮ LIỆU. Không nhắc phụ kiện/đại lý ngoài.

DỮ LIỆU SẢN PHẨM:
${productContext}
`

    // 5. Call Gemini
    let answer = ''
    try {
        const result = await getModelWithFailover(history, userMessage, fullSystemPrompt);
        const response = result.response;
        // Log token usage for tracking
        if (response.usageMetadata) {
            console.log('Gemini Token Usage:', response.usageMetadata);
        }
        console.log('Gemini finishReason:', response.candidates?.[0]?.finishReason);
        answer = response.text() || '';
    } catch (error: any) {
        if (error.message === 'ALL_KEYS_EXHAUSTED') {
          console.warn('All Gemini API keys exhausted.');
        } else {
          console.error('Gemini API Error:', error);
        }
    }

    // 6. Validate structured JSON recommendation.
    //    If invalid/malformed, discard and use fallback.
    const byId = new Map(allProducts.map(p => [p.id, p]))
    let recommendation: { message: string, recommendedIds: number[] } | null = null

    try {
      // Extract JSON, handling cases where Gemini wraps in ```json ... ```
      const cleaned = answer.replace(/^```json\s*/i, '').replace(/```\s*$/i, '');
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.message && Array.isArray(parsed.recommendedIds)) {
          // Validate IDs
          const validIds = parsed.recommendedIds
            .filter((id: number) => byId.has(id))
            .slice(0, 6);
          recommendation = {
            message: parsed.message,
            recommendedIds: validIds
          };
          console.log('Gemini recommendation parsed successfully.');
        } else {
          console.warn('Gemini JSON parsed but missing required fields.');
        }
      } else {
        console.warn('No JSON block found in Gemini response.');
      }
    } catch (e) {
      console.warn('Failed to parse Gemini JSON recommendation:', e);
    }

    // 7. Fallback if Gemini is unavailable, malformed, or invalid
    if (!recommendation) {
      console.log('Fallback triggered due to Gemini failure/rejection.');
      answer = generateRuleBasedResponse(userMessage, contextProducts, intent);
      return {
        message: answer,
        products: cardProducts.map(toChatProduct),
        matched,
      };
    }

    // 8. Build final grounded response
    const recommended = recommendation.recommendedIds.map(id => byId.get(id)!).filter(Boolean)
    return {
      message: recommendation.message,
      products: recommended.map(toChatProduct),
      matched: true,
    }

  } catch (error) {
    console.error('Chat service error:', error)
    return {
      message: 'Xin lỗi, hệ thống tư vấn đang gặp sự cố. Bạn vui lòng thử lại sau nhé.',
      products: [],
      matched: false,
    }
  }
}

// 6. Rule-based fallback — still DB-grounded (uses the retrieved products).
function generateRuleBasedResponse(
  query: string,
  products: Product[],
  intent: Intent
): string {

  const q = query.toLowerCase()

  if (products.length === 0) {
    return 'Hiện tại cửa hàng chưa có sản phẩm nào phù hợp với yêu cầu của bạn. Bạn có thể thử ngân sách hoặc tiêu chí khác nhé.'
  }

  const list = products.slice(0, 3)
    .map(p => `- ${p.name} (${p.brand?.name || 'Chưa rõ hãng'}) - ${p.price}`)
    .join('\n')

  let lead = 'Dựa trên dữ liệu thực tế của cửa hàng, một số sản phẩm phù hợp:'
  if (intent.cheapest) lead = 'Sản phẩm giá rẻ nhất trong cửa hàng:'
  else if (q.includes('so s')) lead = 'Các mẫu bạn hỏi có trong cửa hàng:'
  else if (intent.style === 'attack') lead = 'Vợt thiên tấn công phù hợp trong cửa hàng:'
  else if (intent.level === 'beginner') lead = 'Vợt phù hợp người mới trong cửa hàng:'

  return `${lead}\n\n${list}\n\nNếu bạn cho biết thêm ngân sách, trình độ hoặc lối chơi, tôi sẽ tư vấn chính xác hơn.`
}
