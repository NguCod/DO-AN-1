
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
    .filter(item =>
      item.priceRange !== null &&
      item.priceRange.minPriceVnd <= budget.maxBudgetVnd
    )
    .sort((a, b) =>
      a.priceRange!.minPriceVnd - b.priceRange!.minPriceVnd
    )

  return {
    products: matched.map(item => item.product),
    productsWithPriceWarning: matched
      .filter(item =>
        item.priceRange!.maxPriceVnd > budget.amountVnd
      )
      .map(item => item.product),
  }
}
