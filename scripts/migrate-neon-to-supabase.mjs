// Migrate data Neon → Supabase (copy semua 22 tabel, TERMASUK ImageAsset binary).
//
// Usage:
//   DATABASE_URL_SOURCE="postgresql://...neon..." \
//   DATABASE_URL_DEST="postgresql://...supabase pooler 6543?pgbouncer=true..." \
//   node /home/z/my-project/sgm-batch4-push/scripts/migrate-neon-to-supabase.mjs
//
// Strategy:
//   1. CLEAR dest tables (reverse dependency order — children dulu, parents terakhir).
//   2. COPY source → dest (dependency order — parents dulu, children terakhir).
//   3. createMany + skipDuplicates (safety net kalau ada konflik id/unique).
//   4. BigInt + Bytes (Buffer) preserved by Prisma — tidak perlu konversi manual.
//
// Idempotent: boleh di-run ulang (clear + copy lagi).
// SAFE: kalau gagal mid-way, re-run akan clear + copy ulang dari awal.

import { PrismaClient } from '@prisma/client'

if (!process.env.DATABASE_URL_SOURCE) { console.error('ERROR: set DATABASE_URL_SOURCE (Neon)'); process.exit(1) }
if (!process.env.DATABASE_URL_DEST) { console.error('ERROR: set DATABASE_URL_DEST (Supabase)'); process.exit(1) }

const source = new PrismaClient({ datasources: { db: { url: process.env.DATABASE_URL_SOURCE } } })
const dest = new PrismaClient({ datasources: { db: { url: process.env.DATABASE_URL_DEST } } })

// Dependency order: PARENTS dulu, CHILDREN terakhir (FK constraints).
// Independent (no FK): adminUser, site, setting, siteContent, broadcast, trafficEvent,
//   footerItem, categoryLayout, subscriber, keywordRank, quickReply, article, imageAsset,
//   digitalCard, customer, chatSession, category
// Children: product (→category), iklanProduk (→product), order (→customer+product),
//   chatMessage (→chatSession), visitorLog (→digitalCard)
const ORDER = [
  'adminUser', 'site', 'setting', 'siteContent', 'broadcast', 'trafficEvent',
  'footerItem', 'categoryLayout', 'subscriber', 'keywordRank', 'quickReply',
  'article', 'imageAsset', 'digitalCard', 'customer', 'chatSession', 'category',
  'product',       // FK → category
  'iklanProduk',   // FK → product
  'order',         // FK → customer, product
  'chatMessage',   // FK → chatSession
  'visitorLog',    // FK → digitalCard
]
const REVERSE = [...ORDER].reverse()

// Chunk size: kecil untuk imageAsset (binary besar), besar untuk tabel biasa.
const CHUNK_SIZE = { imageAsset: 5, default: 50 }

async function clearDest() {
  console.log('=== STEP 1: Clear dest tables (reverse dependency order) ===')
  for (const m of REVERSE) {
    try {
      const r = await dest[m].deleteMany({})
      console.log(`  cleared ${m}: ${r.count} rows deleted`)
    } catch (e) {
      console.error(`  ✗ clear ${m} FAILED: ${e.message.slice(0, 120)}`)
      throw e
    }
  }
}

async function copyTable(m) {
  let rows
  try {
    rows = await source[m].findMany({})
  } catch (e) {
    console.error(`  ✗ read source.${m} FAILED: ${e.message.slice(0, 120)}`)
    throw e
  }
  if (!rows.length) { console.log(`  ${m}: 0 rows (skip)`); return 0 }

  const chunk = CHUNK_SIZE[m] || CHUNK_SIZE.default
  let inserted = 0
  let errors = 0
  for (let i = 0; i < rows.length; i += chunk) {
    const batch = rows.slice(i, i + chunk)
    try {
      // createMany: bulk insert, skipDuplicates sebagai safety net.
      const r = await dest[m].createMany({ data: batch, skipDuplicates: true })
      inserted += r.count
    } catch (e) {
      // Fallback: insert per-row (kalau createMany gagal — mis. Bytes terlalu besar).
      for (const row of batch) {
        try {
          await dest[m].create({ data: row })
          inserted++
        } catch (e2) {
          errors++
          if (errors <= 3) console.error(`    row error in ${m}: ${e2.message.slice(0, 100)}`)
        }
      }
    }
  }
  const tag = errors ? ` (${errors} errors)` : ''
  console.log(`  ✓ ${m}: ${rows.length} source → ${inserted} inserted${tag}`)
  return inserted
}

async function main() {
  console.log('=== Neon → Supabase migration ===')
  const t0 = Date.now()

  // Test source connection dulu
  try {
    const testCount = await source.adminUser.count()
    console.log(`  source (Neon) connected — adminUser count: ${testCount}\n`)
  } catch (e) {
    console.error(`\n✗ CANNOT connect to SOURCE (Neon). Pastikan Neon compute di-resume.`)
    console.error(`  error: ${e.message.slice(0, 150)}`)
    process.exit(2)
  }

  await clearDest()
  console.log('\n=== STEP 2: Copy source → dest (dependency order) ===')
  const summary = {}
  for (const m of ORDER) {
    summary[m] = await copyTable(m)
  }

  const dt = ((Date.now() - t0) / 1000).toFixed(1)
  console.log(`\n=== Migration done in ${dt}s ===`)
  console.log('Summary:')
  for (const m of ORDER) {
    if (summary[m] > 0) console.log(`  ${m}: ${summary[m]}`)
  }
}

main()
  .catch((e) => { console.error('\nFATAL:', e); process.exit(1) })
  .finally(async () => { await source.$disconnect(); await dest.$disconnect() })
