
export type ChatIntent =
  | 'small_talk'
  | 'badminton_knowledge'
  | 'technique'
  | 'equipment_knowledge'
  | 'product_preference'
  | 'product_lookup'
  | 'product_recommendation'
  | 'product_comparison'
  | 'budget_search'
  | 'out_of_scope'

export interface IntentResult {
  intent: ChatIntent
  needsProducts: boolean
  confidence: 'high' | 'medium'
}

export interface IntentContext {
  history?: { role: 'user' | 'assistant'; content: string }[]
}

const normalize = (value: string): string =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^\w\s.-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const result = (
  intent: ChatIntent,
  confidence: 'high' | 'medium' = 'high'
): IntentResult => ({
  intent,
  needsProducts: [
    'product_lookup',
    'product_recommendation',
    'product_comparison',
    'budget_search',
  ].includes(intent),
  confidence,
})

export function classifyIntent(
  message: string,
  context: IntentContext = {}
): IntentResult {
  const q = normalize(message)

  if (!q) return result('small_talk')

  // 1. Equipment knowledge
const isProductComparison =
  /\b(so sanh|khac nhau|tot hon|nen chon cai nao)\b/.test(q) &&
  /\b(yonex|lining|victor|mizuno|apacs|astrox|nanoflare|arcsaber)\b/.test(q)

if (
  !isProductComparison &&
  /\b(3u|4u|5u|2u|diem can bang|do cung|than vot|trong luong|cang cuoc|cuoc vot)\b/.test(q)
) {
  return result('equipment_knowledge')
}

  // 2. Budget search
  const hasBudget =
    /\b(duoi|tren|toi da|tam|khoang|ngan sach|kinh phi)\b/.test(q) &&
    /\d/.test(q)

  if (hasBudget) return result('budget_search')

  // 3. Product comparison
  if (
    /\b(so sanh|khac nhau|tot hon|nen chon cai nao)\b/.test(q)
  ) {
    return result('product_comparison')
  }

  // 4. Product lookup
if (
  /\b(gia|gia bao nhieu|con hang|thong so|thong tin|bao nhieu tien)\b/.test(q) &&
  (
    /\b(vot|yonex|lining|victor|mizuno|apacs|astrox|nanoflare|arcsaber)\b/.test(q) ||
    /\b(hoi ve gia|tim hieu gia|gia san pham)\b/.test(q)
  )
) {
  return result('product_lookup')
}

  // 5. Product recommendation
  if (
    /\b(tu van|goi y|nen mua|chon vot|tim vot|vot nao|phu hop)\b/.test(q)
  ) {
    return result('product_recommendation')
  }
  // 6. Product preference without explicit recommendation request
const hasExplicitTechniqueRequest =
  /\b(huong dan|cach|ky thuat|tap luyen|lam sao|cai thien|thuc hien|di chuyen)\b/.test(q)

if (
  !hasExplicitTechniqueRequest &&
  /\b(thich|yeu thich|loi choi|nguoi moi|moi choi|trinh do)\b/.test(q) &&
  /\b(tan cong|phong thu|smash|dap cau|nguoi moi|moi choi|trinh do)\b/.test(q)
) {
  return result('product_preference')
}

  // 7. Badminton techniques or racket product recommendation with playstyle
  if (/\bvot\b/.test(q) && /\b(smash|dap cau|tan cong|phong thu)\b/.test(q)) {
    return result('product_recommendation')
  }

  if (
    /\b(smash|dap cau|phong thu|phat cau|bo nho|bo cao|phan xa|ky thuat|tap luyen|di chuyen)\b/.test(q)
  ) {
    return result('technique')
  }
  // 8. General badminton knowledge
  if (
    /\b(cau long|luat choi|luat cau long|san dau|tinh diem|set dau|trong tai|doi hinh|double|single)\b/.test(q)
  ) {
    return result('badminton_knowledge')
  }

  // 9. Small talk
  if (
    /^(xin chao|chao|hello|hi|hey|cam on|thank you|thanks|tam biet|bye|ban oi|alo)\b/.test(q)
  ) {
    return result('small_talk')
  }

  // 10. Contextual follow-up
  const followUp =
    /\b(con|the|cay kia|loai do|san pham do|no|chung|vay con|the nao)\b/.test(q)

  if (followUp && context.history?.some(h =>
    h.role === 'assistant' &&
    /\b(vot|san pham|ngan sach|gia)\b/i.test(normalize(h.content))
  )) {
    return result('product_lookup', 'medium')
  }

  // 11. Out of scope
  return result('out_of_scope', 'medium')
}
