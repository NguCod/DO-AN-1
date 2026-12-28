
export type BudgetMode = 'hard' | 'flexible' | 'minimum' | 'range'

export interface BudgetConstraint {
  mode: BudgetMode
  amountVnd: number
  minBudgetVnd: number
  // null = no upper bound (minimum mode)
  maxBudgetVnd: number | null
}

const UNIT_RE = '(?:tỷ|triệu|nghìn|ngàn|đồng|vnd|tr|k|đ)'
const NUM_RE = '(?:\\d{1,3}(?:[.,]\\d{3})+|\\d+(?:[.,]\\d+)?)'

function toVnd(rawNumber: string, unit?: string | null): number | null {
  let cleanRaw = String(rawNumber).toLowerCase().trim();
  if (/^\d+tr\d+$/.test(cleanRaw)) {
    const parts = cleanRaw.split('tr');
    return Number(parts[0]) * 1_000_000 + Number(parts[1]) * 100_000;
  }
  if (/^\d+tr$/.test(cleanRaw)) {
    return Number(cleanRaw.replace('tr', '')) * 1_000_000;
  }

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

  // Range: "từ 2tr2 đến 4tr6", "3tr5-7tr", "từ 2 đến 4 triệu", "1,5-2,5 triệu",
  // "khoảng 1,5-2,5 triệu", "từ 900 nghìn - 1,5 triệu".
  // "X đến Y" without "từ" remains a hard cap.
  const rangeMatch = normalized.match(
    new RegExp(`(từ\\s+)?(${NUM_RE})\\s*(${UNIT_RE})?\\s*(đến|tới|-)\\s*(?:(${NUM_RE})\\s*(${UNIT_RE})?|(${NUM_RE})\\s*(${UNIT_RE})?)`, 'i')
  ) || normalized.match(/(\d+(?:[.,]\d+)?tr\d*)\s*-\s*(\d+(?:[.,]\d+)?tr\d*)/i);

  if (rangeMatch) {
    const hasTu = Boolean(rangeMatch[1])
    const numA = rangeMatch[2]
    const unitA = lowerUnit(rangeMatch[3])
    const separator = rangeMatch[4]
    const numB = rangeMatch[5]
    const unitB = lowerUnit(rangeMatch[6]) || unitA || undefined

    const hasExplicitRangeKeyword = FLEXIBLE_KEYWORDS.some(keyword =>
      normalized.includes(keyword)
    )

    const firstUnit = unitA || unitB
    const secondUnit = unitB || unitA

    if (
      isValidAmount(numA, firstUnit) &&
      isValidAmount(numB, secondUnit)
    ) {
      const minVnd = toVnd(numA, firstUnit)
      const maxVnd = toVnd(numB, secondUnit)

      if (minVnd !== null && maxVnd !== null && minVnd <= maxVnd) {
        // "từ X đến Y", "X-Y", "khoảng X đến Y"
        if (hasTu || separator === '-' || hasExplicitRangeKeyword) {
          return {
            mode: 'range',
            amountVnd: maxVnd,
            minBudgetVnd: minVnd,
            maxBudgetVnd: maxVnd,
          }
        }

        // "ngân sách X đến Y" = hard maximum Y
        return {
          mode: 'hard',
          amountVnd: maxVnd,
          minBudgetVnd: 0,
          maxBudgetVnd: maxVnd,
        }
      }
    }

    return null
  }

  // 2c. Minimum budget range parsing for "trên X triệu", "hơn X triệu"
  const minMatch = normalized.match(/(?:trên|hơn|từ)\s*(\d+(?:[.,]\d+)?)\s*(triệu|tr|vnd|đồng)?/i) || normalized.match(/(?:trên|hơn|từ)\s*(\d+tr\d*)/i);
  if (minMatch) {
    const rawVal = minMatch[1];
    const unit = minMatch[2] || 'tr';
    const minVnd = toVnd(rawVal, unit);
    if (minVnd !== null) {
      return {
        mode: 'minimum',
        amountVnd: minVnd,
        minBudgetVnd: minVnd,
        maxBudgetVnd: null,
      }
    }
  }

  // Find monetary amounts instead of blindly taking the first number.
  const amountPattern = new RegExp(`(${NUM_RE})\\s*(${UNIT_RE})?`, 'gi')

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
      minBudgetVnd: Math.round(amountVnd * 0.8),
      maxBudgetVnd: Math.round(amountVnd * 1.3),
    }
  }

  return {
    mode: 'flexible',
    amountVnd,
    minBudgetVnd: Math.round(amountVnd * 0.85),
    maxBudgetVnd: Math.round(amountVnd * 1.25),
  }
}
