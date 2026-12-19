
import { BudgetConstraint, parseBudget } from './budgetParser'

export interface ChatHistoryItem {
  role: 'user' | 'assistant'
  content: string
}

const UNLIMITED_BUDGET_PATTERNS = [
  /không\s+(cần\s+)?giới\s+hạn\s+(ngân\s+sách|giá)/i,
  /bỏ\s+(giới\s+hạn\s+)?(ngân\s+sách|giá)/i,
  /không\s+quan\s+tâm\s+(đến\s+)?(giá|ngân\s+sách)/i,
  /không\s+cần\s+quan\s+tâm\s+(đến\s+)?(giá|ngân\s+sách)/i,
  /không\s+quan\s+trọng\s+(về\s+)?(giá|ngân\s+sách)/i,
]

function requestsUnlimitedBudget(message: string): boolean {
  return UNLIMITED_BUDGET_PATTERNS.some(pattern =>
    pattern.test(message)
  )
}

export function resolveBudget(
  userMessage: string,
  history: ChatHistoryItem[] = [],
  explicitBudget?: number
): BudgetConstraint | null {
  // 1. Explicit API budget has highest priority.
  if (
    typeof explicitBudget === 'number' &&
    Number.isFinite(explicitBudget) &&
    explicitBudget > 0
  ) {
    return {
      mode: 'hard',
      amountVnd: explicitBudget,
      minBudgetVnd: 0,
      maxBudgetVnd: explicitBudget,
    }
  }

  // 2. Customer explicitly removes the budget constraint.
  if (requestsUnlimitedBudget(userMessage)) {
    return null
  }

  // 3. Current customer message.
  const currentBudget = parseBudget(userMessage)
  if (currentBudget) return currentBudget

  // 4. Most recent budget mentioned by the customer.
  for (let i = history.length - 1; i >= 0; i--) {
    const item = history[i]
    if (item.role !== 'user') continue

    if (requestsUnlimitedBudget(item.content)) {
      return null
    }

    const historicalBudget = parseBudget(item.content)
    if (historicalBudget) return historicalBudget
  }

  return null
}
