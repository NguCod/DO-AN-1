const fs = require('fs')
const path = require('path')
require('dotenv').config()

const { PrismaClient } = require('@prisma/client')
const { parsePriceRange } = require('./src/utils/priceParser')

const prisma = new PrismaClient()

const key = (name, series, brand) =>
  JSON.stringify([name, series.trim(), brand.toLowerCase()])

async function main() {
  if (process.env.CONFIRM_BACKFILL !== 'UPDATE') {
    throw new Error('Confirmation missing. No database changes.')
  }

  const raw = JSON.parse(
    fs.readFileSync(path.join(__dirname, 'all_products.json'), 'utf8')
  )

  if (raw.length !== 193) {
    throw new Error(`Expected 193 JSON products, got ${raw.length}`)
  }

  await prisma.$transaction(async tx => {
    const db = await tx.product.findMany({ include: { brand: true } })

    if (db.length !== 193) {
      throw new Error(`Expected 193 DB products, got ${db.length}`)
    }

    const map = new Map()

    for (const d of db) {
      const k = key(d.name, d.series, d.brand.slug)
      if (!map.has(k)) map.set(k, [])
      map.get(k).push(d)
    }

    const updates = []

    for (const p of raw) {
      const matches = map.get(key(p.name, p.series, p.brand)) || []

      if (matches.length !== 1) {
        throw new Error(`${p.name}: found ${matches.length} DB matches`)
      }

      const d = matches[0]
      const range = parsePriceRange(p.price)

      if (!range) throw new Error(`${p.name}: price cannot be parsed`)
      if (d.priceVnd !== range.maxPriceVnd) {
        throw new Error(`${p.name}: priceVnd consistency check failed`)
      }
      if (d.minPriceVnd !== null || d.maxPriceVnd !== null) {
        throw new Error(`${p.name}: min/max is not NULL; refusing overwrite`)
      }

      updates.push({
        id: d.id,
        minPriceVnd: range.minPriceVnd,
        maxPriceVnd: range.maxPriceVnd
      })
    }

    if (updates.length !== 193) {
      throw new Error(`Expected 193 updates, got ${updates.length}`)
    }

    for (const item of updates) {
      const result = await tx.product.updateMany({
        where: {
          id: item.id,
          minPriceVnd: null,
          maxPriceVnd: null
        },
        data: {
          minPriceVnd: item.minPriceVnd,
          maxPriceVnd: item.maxPriceVnd
        }
      })

      if (result.count !== 1) {
        throw new Error(`Update failed for product ID ${item.id}`)
      }
    }

    const verified = await tx.product.count({
      where: {
        minPriceVnd: { not: null },
        maxPriceVnd: { not: null }
      }
    })

    if (verified !== 193) {
      throw new Error(`Verification failed: ${verified}/193`)
    }

    console.log('Updated:', updates.length)
    console.log('Verified min/max:', verified)
  }, { timeout: 60000 })

  console.log('SUCCESS: Price ranges backfilled.')
}

main()
  .catch(error => {
    console.error('BACKFILL FAILED:', error.message)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
