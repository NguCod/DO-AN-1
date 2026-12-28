const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

function norm(s){ return String(s||'').trim().toLowerCase(); }

async function main(){
  const json = JSON.parse(fs.readFileSync(path.join(__dirname,'all_products.json'),'utf-8'));
  const db = await prisma.product.findMany();
  const mismatches = { price: [], color: [], evaluate: [], missing: [] };

  for (const jp of json){
    const name = jp.name || jp.title || '';
    const d = db.find(x => norm(x.name) === norm(name));
    if (!d){ mismatches.missing.push(name); continue; }

    // price: DB priceVnd must equal numeric json price
    const jsonPrice = Number(String(jp.price).replace(/[^0-9.]/g,''));
    if (Number(d.priceVnd) !== jsonPrice) mismatches.price.push({name, db: d.priceVnd, json: jsonPrice});

    // color
    if (norm(d.color) !== norm(jp.color)) mismatches.color.push({name, db: d.color, json: jp.color});

    // evaluate
    if (norm(d.evaluate) !== norm(jp.evaluate)) mismatches.evaluate.push({name, dbLen: (d.evaluate||'').length, jsonLen: (jp.evaluate||'').length});
  }

  console.log('DB count:', db.length, '| JSON count:', json.length);
  console.log('Missing in DB:', mismatches.missing.length);
  console.log('Price mismatches:', mismatches.price.length);
  console.log('Color mismatches:', mismatches.color.length);
  console.log('Evaluate mismatches:', mismatches.evaluate.length);
  if (mismatches.price.length) console.log('Price samples:', mismatches.price.slice(0,5));
  if (mismatches.color.length) console.log('Color samples:', mismatches.color.slice(0,5));
  if (mismatches.evaluate.length) console.log('Evaluate samples:', mismatches.evaluate.slice(0,5));

  await prisma.$disconnect();
}
main().catch(e=>{console.error(e);process.exit(1)});
