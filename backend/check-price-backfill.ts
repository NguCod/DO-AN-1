const fs = require('fs')
const path = require('path')

require('dotenv').config({ path: path.join(__dirname, '.env') })

const { PrismaClient } = require('@prisma/client')
const { parsePriceRange } = require('./src/utils/priceParser')

const prisma = new PrismaClient()

async function main() {
  const raw = JSON.parse(
    fs.readFileSync(path.join(__dirname, 'all_products.json'), 'utf8')
  )

  const dbProducts = await prisma.product.findMany({
    select: {
      id: true,
      name: true,
      series: true,
      price: true,
      minPriceVnd: true,
      maxPriceVnd: true,
      priceVnd: true,
      brand: {
        select: { slug: true }
      }
    }
  })

  const key = (name, series, brand) =>
    JSON.stringify([name, series.trim(), brand.toLowerCase()])

  const dbMap = new Map()

  for (const product of dbProducts) {
    const k = key(product.name, product.series, product.brand.slug)
    if (!dbMap.has(k)) dbMap.set(k, [])
    dbMap.get(k).push(product)
  }

  let matched = 0
  let unmatched = 0
  let ambiguous = 0
  let unparseable = 0
  let missingPrice = 0
  let priceMismatch = 0

  const examples = []

  for (const product of raw) {
    const candidates = dbMap.get(
      key(product.name, product.series, product.brand)
    ) || []

    if (candidates.length === 0) {
      unmatched++
      if (examples.length < 5) examples.push(product.name)
      continue
    }

    if (candidates.length > 1) {
      ambiguous++
      continue
    }

    matched++

    const dbProduct = candidates[0]
    const range = parsePriceRange(product.price)

    if (!range) unparseable++
    if (dbProduct.price !== product.price) priceMismatch++

    if (
      dbProduct.minPriceVnd === null ||
      dbProduct.maxPriceVnd === null
    ) {
      missingPrice++
    }
  }

  console.log('\n===== PRICE BACKFILL DRY-RUN =====')
  console.log('JSON products:', raw.length)
  console.log('Database products:', dbProducts.length)
  console.log('Unique matches:', matched)
  console.log('Unmatched:', unmatched)
  console.log('Ambiguous:', ambiguous)
  console.log('Unparseable prices:', unparseable)
  console.log('Matched products missing min/max:', missingPrice)
  console.log('Price text mismatches:', priceMismatch)

  if (examples.length) {
    console.log('\nUnmatched examples:')
    examples.forEach(name => console.log('-', name))
  }

  console.log('\nNO DATABASE CHANGES WERE MADE.')
}

main()
  .catch(error => {
    console.error('DRY-RUN ERROR:', error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
