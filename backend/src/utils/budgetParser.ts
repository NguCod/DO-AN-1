
export type BudgetMode = 'hard' | 'flexible' | 'minimum' | 'range'

export interface BudgetConstraint {
  mode: BudgetMode
  amountVnd: number
  minBudgetVnd: number
  // null = no upper bound (minimum mode)
  maxBudgetVnd: number | null
}

const UNIT_RE = '(tỷ|triệu|tr|nghìn|ngàn|k|vnd|đồng|đ)'
const NUM_RE = '(\\d{1,3}(?:[.,]\\d{3})+|\\d+(?:[.,]\\d+)?)'

function toVnd(rawNumber: string, unit?: string | null): number | null {
  const isGroupedNumber = /^\d{1,3}(?:[.,]\d{3})+$/.test(rawNumber)
  const isPlainVndAmount = /^\d{6,}$/.test(rawNumber)
  const rawValue =
    isGroupedNumber || isPlainVndAmount
      ? Number(rawNumber.replace(/[.,]/g, ''))
      : Number(rawNumber.replace(',', '.'))
  if (!Number.isFinite(rawValue) || rawValue <= 0) return null

  const u = (unit || '').toLowerCase()
  let multiplier = 1
  if (u === 'tỷ') multiplier = 1_000_000_000
  else if (u === 'triệu' || u === 'tr') multiplier = 1_000_000
  else if (u === 'nghìn' || u === 'ngàn' || u === 'k') multiplier = 1_000

  const vnd = Math.round(rawValue * multiplier)
  return Number.isSafeInteger(vnd) && vnd > 0 ? vnd : null
}

function isValidAmount(rawNumber: string, unit?: string | null): boolean {
  const isGroupedNumber = /^\d{1,3}(?:[.,]\d{3})+$/.test(rawNumber)
  const isPlainVndAmount = /^\d{6,}$/.test(rawNumber)
  return Boolean(unit) || isGroupedNumber || isPlainVndAmount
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

  const lowerUnit = (u?: string | null) => (u || '').toLowerCase()

  // Range: "từ 2 đến 4 triệu", "từ 900 nghìn - 1,5 triệu".
  // "X đến Y" without "từ" means "up to Y" (a hard cap), so it falls through
  // to the single-amount logic below.
  const rangeMatch = normalized.match(
    new RegExp(`(từ\\s+)?(${NUM_RE})\\s*(${UNIT_RE})?\\s*(đến|tới|-)\\s*(${NUM_RE})\\s*(${UNIT_RE})?`, 'i')
  )
  if (rangeMatch) {
    const hasTu = Boolean(rangeMatch[1])
    const numA = rangeMatch[2]
    const unitA = lowerUnit(rangeMatch[3])
    const separator = rangeMatch[4]
    const numB = rangeMatch[5]
    const unitB = lowerUnit(rangeMatch[6]) || unitA || undefined

    if (hasTu || separator === '-') {
      if (isValidAmount(numA, unitA) && isValidAmount(numB, unitB)) {
        const minVnd = toVnd(numA, unitA)
        const maxVnd = toVnd(numB, unitB)
        if (minVnd !== null && maxVnd !== null && minVnd <= maxVnd) {
          return {
            mode: 'range',
            amountVnd: maxVnd,
            minBudgetVnd: minVnd,
            maxBudgetVnd: maxVnd,
          }
        }
      }
      // Inverted or invalid range — do not guess, treat as no budget.
      return null
    }
  }

  // Minimum: "trên 5 triệu", "từ 5 triệu trở lên", "hơn 5 triệu".
  // A minimum budget must never be read as a price cap.
  const minimumMatch = normalized.match(
    new RegExp(`(?:trên|hơn|từ)\\s+(${NUM_RE})\\s*(${UNIT_RE})?`, 'i')
  )
  if (minimumMatch) {
    const rawNumber = minimumMatch[1]
    const unit = lowerUnit(minimumMatch[2])
    if (isValidAmount(rawNumber, unit)) {
      const minVnd = toVnd(rawNumber, unit)
      if (minVnd !== null) {
        return {
          mode: 'minimum',
          amountVnd: minVnd,
          minBudgetVnd: minVnd,
          maxBudgetVnd: null,
        }
      }
    }
  }

  // Find monetary amounts instead of blindly taking the first number.
  const amountPattern = new RegExp(`${NUM_RE}\\s*${UNIT_RE}?`, 'gi')

  const matches = [...normalized.matchAll(amountPattern)]

  const candidate = matches.find(match =>
    isValidAmount(match[1], lowerUnit(match[2]))
  )

  if (!candidate) return null

  const amountVnd = toVnd(candidate[1], lowerUnit(candidate[2]))

  if (amountVnd === null) return null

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
