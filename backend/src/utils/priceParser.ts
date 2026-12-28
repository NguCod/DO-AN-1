
export interface PriceRange {
  minPriceVnd: number
  maxPriceVnd: number
}

const UNIT_MULTIPLIERS: Record<string, number> = {
  'tỷ': 1_000_000_000,
  'triệu': 1_000_000,
  'nghìn': 1_000,
  'ngàn': 1_000,
}

interface PricePart {
  value: number
  unit: string | null
}

function normalizePriceText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFC')
    .replace(/[–—−]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
}

function parsePricePart(input: string): PricePart | null {
  const match = input.trim().match(
    /^([\d]+(?:[.,]\d+)?)\s*(tỷ|triệu|nghìn|ngàn)?$/i
  )

  if (!match) return null

  const value = Number(match[1].replace(',', '.'))
  if (!Number.isFinite(value) || value < 0) return null

  return {
    value,
    unit: match[2]?.toLowerCase() ?? null,
  }
}

export function parsePriceRange(priceText: string): PriceRange | null {
  if (!priceText || typeof priceText !== 'string') return null

  const normalized = normalizePriceText(priceText)
  const parts = normalized.split('-')

  if (parts.length > 2) return null

  const first = parsePricePart(parts[0])
  if (!first) return null

  if (parts.length === 1) {
    const multiplier = first.unit
      ? UNIT_MULTIPLIERS[first.unit]
      : 1

    const value = Math.round(first.value * multiplier)

    return {
      minPriceVnd: value,
      maxPriceVnd: value,
    }
  }

  const second = parsePricePart(parts[1])
  if (!second) return null

  const firstUnit = first.unit ?? (
  second.unit === 'triệu' && first.value >= 100
    ? 'nghìn'
    : second.unit
)
  const secondUnit = second.unit ?? first.unit

  const firstMultiplier = firstUnit
    ? UNIT_MULTIPLIERS[firstUnit]
    : 1

  const secondMultiplier = secondUnit
    ? UNIT_MULTIPLIERS[secondUnit]
    : 1

  const firstValue = Math.round(first.value * firstMultiplier)
  const secondValue = Math.round(second.value * secondMultiplier)

  if (firstValue > secondValue) return null

  return {
    minPriceVnd: firstValue,
    maxPriceVnd: secondValue,
  }
}

export function parsePriceToVND(priceText: string): number {
  return parsePriceRange(priceText)?.maxPriceVnd ?? Infinity
}
