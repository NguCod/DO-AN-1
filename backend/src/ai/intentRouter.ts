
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
    
const lastAssistantMessage = [...(context.history || [])]
  .reverse()
  .find(h => h.role === 'assistant')

const previousQuestion = lastAssistantMessage
  ? normalize(lastAssistantMessage.content)
  : ''
// Detect a reply to the assistant asking which product version
// should be used in a comparison.
const assistantAskedToChooseComparisonVersion =
  /\b(so sanh voi phien ban nao|chon phien ban nao|ban muon minh so sanh)\b/.test(previousQuestion)

if (assistantAskedToChooseComparisonVersion) {
  return result('product_comparison', 'medium')
}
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

  // 2. Budget search (expanded to handle ranges and money amounts without explicit buds)
  const hasBudgetCue =
    /\b(duoi|tren|toi da|tam|khoang|ngan sach|kinh phi|toi co|minh co|em co|anh co|chi co|tu)\b/.test(q)

  const hasMoneyAmount =
    /\b(\d+(?:[.,]\d+)?\s*(trieu|tr|cu|nghin|nghin dong|ngan|k|vnd|dong)|\d+tr\d*)\b/.test(q)

  const hasPriceRangeQuery =
    /\b(vot|tu|gia)\b.*\b(trieu|tr|vnd|dong|\d+tr)\b.*\b(den|toi|toi-\s*>\s*den|-)\b/.test(q) ||
    /\b(tu\s+\d+|gia\s+t\w*|\d+tr\s*-\s*\d+tr)\b/.test(q) ||
    /\b(re nhat|dat nhat|ban chay|danh gia cao|tot nhat)\b/.test(q)

  if ((hasBudgetCue && hasMoneyAmount) || hasPriceRangeQuery || (/\b(tu|gia|tam|khoang)\b/.test(q) && hasMoneyAmount)) {
    return result('budget_search')
  }

  // 3. Product comparison
  if (
    /\b(so sanh|khac nhau|tot hon|nen chon cai nao)\b/.test(q)
  ) {
    return result('product_comparison')
  }

  // 4b. Shuttlecock / product lookup intent for shuttlecocks & extreme/best items
  const hasShuttlecockKeyword =
    /\b(cau|qua cau|trai cau|ong cau|vinastar|thanh cong|hai yen|mavis|lining a|re nhat|dat nhat|ban chay|danh gia cao|tot nhat)\b/.test(q)

  if (hasShuttlecockKeyword && (/\b(re|re nhat|mua|tim|dua day|nao|co|ban|hoi|gia|thong tin)\b/.test(q) || q.split(' ').length <= 6)) {
    return result('product_lookup')
  }

  // 4. Specific product lookup (exact product names or explicit brand + product lookup intent)
const hasBrandOrSeries =
  /\b(yonex|lining|victor|mizuno|apacs|astrox|nanoflare|arcsaber|axforce|bladex|blades|thruster|brave sword|auralux|auraspeed|dynavolt|calibar|windstorm|jetspeed|nanspeed|force|supersonic|tectonic|halbertec|aeronaut|drivex|turbo charging|hc|lightning|duora|ong cau|cau long)\b/.test(q)

const hasExplicitLookupCue =
  /\b(gia|gia bao nhieu|con hang|thong so|thong tin|bao nhieu tien|tim cay|mua cay|xem cay|chi tiết|chi tiet|gioi thieu|tim hieu|ve|mau|cay|vot|nay|review|danh gia|nhan xet)\b/.test(q)

if (hasBrandOrSeries && (hasExplicitLookupCue || q.split(' ').length <= 8 || q.includes('vot') || q.includes('review') || q.includes('danh gia'))) {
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
  // Named product/series + suitability question: fetch the real specs so the
  // answer is grounded, instead of a knowledge-only reflexive "chưa có thông tin".
  return hasBrandOrSeries ? result('product_lookup') : result('product_preference')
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


const isShortAnswer =
  /^(chua|co|khong|roi|chua co|khong co|co roi|minh chua|minh co|em co|em chua|\d+(?:[.,]\d+)?\s*(trieu|tr|cu|nghin|ngan|k|vnd|dong))$/.test(q)

const assistantAskedAboutBudget =
  /\b(ngan sach|kinh phi|bao nhieu tien|muc gia|tam gia)\b/.test(previousQuestion)

const assistantAskedAboutBrand =
  /\b(thuong hieu|hang vot|yonex|lining|victor|mizuno|apacs)\b/.test(previousQuestion)

if (isShortAnswer && assistantAskedAboutBudget) {
  return result('budget_search', 'medium')
}

if (isShortAnswer && assistantAskedAboutBrand) {
  return result('product_preference', 'medium')
}

// Contextual product follow-up
const followUp =
  /\b(con|the|cay kia|loai do|san pham do|no|chung|vay con|the nao|co mau|mau gi)\b/.test(q)

if (
  followUp &&
  (/\b(vot|san pham|ngan sach|gia|danh gia|nhan xet)\b/.test(previousQuestion) || q.includes('mau'))
) {
  return result('product_lookup', 'medium')
}

  // 11. Out of scope
  return result('out_of_scope', 'medium')
}
