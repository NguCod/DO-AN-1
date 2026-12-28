import { BudgetConstraint } from './budgetParser'
import { parsePriceRange } from './priceParser'

export interface BudgetFilterResult<T> {
  products: T[]
  productsWithPriceWarning: T[]
}

export function filterProductsByBudget<T extends { price: string }>(
  products: T[],
  budget: BudgetConstraint
): BudgetFilterResult<T> {
  const matched = products
    .map(product => ({
      product,
      priceRange: parsePriceRange(product.price),
    }))
    .filter(item => {
      if (item.priceRange === null) return false

      if (budget.mode === 'minimum') {
        return item.priceRange.maxPriceVnd >= budget.minBudgetVnd
      }

      if (budget.maxBudgetVnd === null) return true

      // range: product price range must overlap [min, max]
      if (budget.mode === 'range' && item.priceRange.maxPriceVnd < budget.minBudgetVnd) {
        return false
      }

      return item.priceRange.minPriceVnd <= budget.maxBudgetVnd
    })
    .sort((a, b) => {
      if (budget.mode === 'flexible' || budget.mode === 'hard') {
        const diffA = Math.abs(a.priceRange!.minPriceVnd - budget.amountVnd)
        const diffB = Math.abs(b.priceRange!.minPriceVnd - budget.amountVnd)
        return diffA - diffB
      }
      return a.priceRange!.minPriceVnd - b.priceRange!.minPriceVnd
    })

  return {
    products: matched.map(item => item.product),
    productsWithPriceWarning: matched
      .filter(item => {
        if (budget.mode === 'flexible') {
          return item.priceRange!.maxPriceVnd > budget.amountVnd
        }
        return budget.maxBudgetVnd !== null && item.priceRange!.maxPriceVnd > budget.maxBudgetVnd
      })
      .map(item => item.product),
  }
}
