
export type BudgetMode = 'hard' | 'flexible'

export interface BudgetConstraint {
  mode: BudgetMode
  amountVnd: number
  minBudgetVnd: number
  maxBudgetVnd: number
}

const FLEXIBLE_KEYWORDS = [
  'tầm',
  'khoảng',
  'quanh',
  'xấp xỉ',
  'dao động',
]

export function parseBudget(
  message: string
): BudgetConstraint | null {
  if (!message || typeof message !== 'string') {
    return null
  }

  const normalized = message
    .toLowerCase()
    .normalize('NFC')
    .replace(/[–—−]/g, '-')
    .replace(/\s+/g, ' ')

  // Find monetary amounts instead of blindly taking the first number.
  const amountPattern =
    /(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(tỷ|triệu|tr|nghìn|ngàn|k|vnd|đồng|đ)?/gi

  const matches = [...normalized.matchAll(amountPattern)]

  const candidate = matches.find(match => {
  const rawNumber = match[1]
  const unit = (match[2] || '').toLowerCase()

  const isGroupedNumber =
    /^\d{1,3}(?:[.,]\d{3})+$/.test(rawNumber)

  const isPlainVndAmount =
    /^\d{6,}$/.test(rawNumber) && !unit

  return Boolean(unit) || isGroupedNumber || isPlainVndAmount
})

  if (!candidate) return null

  const rawNumber = candidate[1]
  const unit = (candidate[2] || '').toLowerCase()

  const isGroupedNumber =
    /^\d{1,3}(?:[.,]\d{3})+$/.test(rawNumber)

  const isPlainVndAmount = /^\d{6,}$/.test(rawNumber)

const rawValue =
  isGroupedNumber || isPlainVndAmount
    ? Number(rawNumber.replace(/[.,]/g, ''))
    : Number(rawNumber.replace(',', '.'))

  if (!Number.isFinite(rawValue) || rawValue <= 0) {
    return null
  }

  let multiplier = 1

  if (unit === 'tỷ') multiplier = 1_000_000_000
  else if (unit === 'triệu' || unit === 'tr') {
    multiplier = 1_000_000
  } else if (
    unit === 'nghìn' ||
    unit === 'ngàn' ||
    unit === 'k'
  ) {
    multiplier = 1_000
  }

  const amountVnd = Math.round(rawValue * multiplier)

  if (!Number.isSafeInteger(amountVnd) || amountVnd <= 0) {
    return null
  }

  const isFlexible = FLEXIBLE_KEYWORDS.some(keyword =>
    normalized.includes(keyword)
  )

  if (isFlexible) {
    return {
      mode: 'flexible',
      amountVnd,
      minBudgetVnd: Math.round(amountVnd * 0.9),
      maxBudgetVnd: Math.round(amountVnd * 1.3),
    }
  }

  return {
    mode: 'hard',
    amountVnd,
    minBudgetVnd: 0,
    maxBudgetVnd: amountVnd,
  }
}
