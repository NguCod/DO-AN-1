
import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from '@google/generative-ai'
import { PrismaClient } from '@prisma/client'
import fs from 'fs'
import path from 'path'

const prisma = new PrismaClient()

// Initialize Gemini client if key exists, otherwise fallback to mock
const apiKey = process.env.GEMINI_API_KEY
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null

// Model can be changed through GEMINI_MODEL in .env
const MODEL_NAME = process.env.GEMINI_MODEL || 'gemini-3.5-flash'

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

interface Product {
  id: number
  name: string
  price: string
  weight?: string | null
  stiffness?: string | null
  balance?: string | null
  playstyle?: string | null
  brand?: {
    name: string
  } | null
}

export async function handleChatMessage(
  userMessage: string,
  history: { role: 'user' | 'assistant'; content: string }[] = [],
  options: ChatOptions = {}
): Promise<string> {

  try {
    if (!userMessage.trim()) {
      return 'Bạn hãy nhập câu hỏi để tôi có thể tư vấn nhé.'
    }

    // 1. Query products from database
    const allProducts = await prisma.product.findMany({
      include: {
        brand: true
      }
    })

    // Convert product price from string to number
    const getPriceNumber = (price: string): number => {
      return Number(price.replace(/[^\d]/g, '')) || 0
    }

    // Filter by budget and sort by price
    const products: Product[] = allProducts
      .filter(p =>
        !options.budget ||
        options.budget <= 0 ||
        getPriceNumber(p.price) <= options.budget
      )
      .sort((a, b) =>
        getPriceNumber(a.price) - getPriceNumber(b.price)
      )
      .slice(0, 30)

    // 2. Prepare real product information
    const productContext = products.length > 0
      ? products.map((p, index) => `
${index + 1}. ${p.name}
- Thương hiệu: ${p.brand?.name || 'Chưa cập nhật'}
- Giá: ${p.price}
- Trọng lượng: ${p.weight || 'Chưa cập nhật'}
- Độ cứng: ${p.stiffness || 'Chưa cập nhật'}
- Điểm cân bằng: ${p.balance || 'Chưa cập nhật'}
- Lối chơi: ${p.playstyle || 'Chưa cập nhật'}
- ID sản phẩm: ${p.id}
`).join('\n')
      : 'Hiện tại không tìm thấy sản phẩm phù hợp trong cơ sở dữ liệu.'

    // 3. Create system instruction
    const fullSystemPrompt = `
${SYSTEM_PROMPT}

QUY TẮC TƯ VẤN BẮT BUỘC:

1. Bạn là nhân viên tư vấn của Ace Badminton Shop.
2. Chỉ sử dụng thông tin sản phẩm được cung cấp bên dưới.
3. Không tự tạo tên vợt, giá bán hoặc thông số kỹ thuật.
4. Nếu thiếu thông tin, phải nói rõ chưa có dữ liệu.
5. Nếu khách có ngân sách, ưu tiên sản phẩm nằm trong ngân sách.
6. Giải thích vì sao sản phẩm phù hợp với khách hàng.
7. Không chỉ liệt kê sản phẩm mà cần so sánh và tư vấn.
8. Nếu chưa biết trình độ hoặc lối chơi, hãy hỏi thêm.
9. Trả lời bằng tiếng Việt, tự nhiên, dễ hiểu.
10. Không khẳng định sản phẩm còn hàng nếu chưa có dữ liệu tồn kho.

DỮ LIỆU SẢN PHẨM THỰC TẾ:

${productContext}
`

    // 4. Call Gemini
    if (genAI) {
      try {
        const model = genAI.getGenerativeModel({
            model: MODEL_NAME,
            safetySettings: [
              { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
              { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
              { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
              { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
            ],
            generationConfig: {
              temperature: 0.4,
              // Thinking models spend most of this budget on internal reasoning
              // (thoughts), so a low cap truncates the visible answer mid-sentence.
              // 4096 comfortably fits a complete Vietnamese consultation.
              maxOutputTokens: 4096,
            }
          })
          
        const chat = model.startChat({
            history: history.map(item => ({
              role: item.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: item.content }]
            }))
        })

        const result = await chat.sendMessage(userMessage)
        const response = result.response
        console.log('Gemini finishReason:', response.candidates?.[0]?.finishReason)
        const answer = response.text()

        if (answer && answer.trim()) {
          return answer.trim()
        }

        console.warn('Gemini returned an empty response.')

      } catch (error) {
        console.error('Gemini API Error:', error)
      }
    }

    // 5. Fallback if Gemini is unavailable
    return generateRuleBasedResponse(userMessage, products)

  } catch (error) {
    console.error('Chat service error:', error)

    return 'Xin lỗi, hệ thống tư vấn đang gặp sự cố. Bạn vui lòng thử lại sau nhé.'
  }
}

// 6. Rule-based fallback
function generateRuleBasedResponse(
  query: string,
  products: Product[]
): string {

  const q = query.toLowerCase()

  if (products.length === 0) {
    return 'Hiện tại cửa hàng chưa tìm thấy sản phẩm phù hợp với yêu cầu. Bạn có thể thử mức ngân sách khác nhé.'
  }

  // Attack / smash
  if (
    q.includes('tấn công') ||
    q.includes('smash') ||
    q.includes('đập cầu')
  ) {
    const matched = products.filter(p =>
      p.balance?.toLowerCase().includes('nặng đầu') ||
      p.playstyle?.toLowerCase().includes('tấn công') ||
      p.playstyle?.toLowerCase().includes('smash')
    )

    if (matched.length === 0) {
      return 'Chưa tìm thấy vợt thiên công phù hợp trong dữ liệu hiện tại.'
    }

    const list = matched.slice(0, 3)
      .map(p => `- ${p.name} (${p.brand?.name || 'Chưa rõ hãng'}) - ${p.price}`)
      .join('\n')

    return `Một số vợt phù hợp với lối chơi tấn công:\n${list}`
  }

  // Beginner / defense
  if (
    q.includes('người mới') ||
    q.includes('mới chơi') ||
    q.includes('phòng thủ') ||
    q.includes('dễ đánh')
  ) {
    const matched = products.filter(p =>
      p.stiffness?.toLowerCase().includes('trung bình') ||
      p.balance?.toLowerCase().includes('nhẹ đầu') ||
      p.weight?.toLowerCase().includes('4u')
    )

    const list = matched.slice(0, 3)
      .map(p => `- ${p.name} (${p.brand?.name || 'Chưa rõ hãng'}) - ${p.price}`)
      .join('\n')

    return list
      ? `Một số vợt có thông số phù hợp để tham khảo:\n${list}`
      : 'Chưa tìm thấy vợt phù hợp trong dữ liệu hiện tại.'
  }

  // General suggestions
  const top3 = products.slice(0, 3)
    .map(p => `- ${p.name} (${p.brand?.name || 'Chưa rõ hãng'}) - ${p.price}`)
    .join('\n')

  return `
Một số sản phẩm hiện có tại Ace Badminton Shop:

${top3}

Để tư vấn chính xác hơn, bạn hãy cho tôi biết:
- Ngân sách dự kiến?
- Trình độ chơi?
- Lối chơi: tấn công, phòng thủ hay toàn diện?
`
}
