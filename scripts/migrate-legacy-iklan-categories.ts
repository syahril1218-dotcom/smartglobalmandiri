/**
 * Migrate legacy IklanProduk.kategori values → Category table (siteId='ruangiklan').
 *
 * Problem: Existing 64 IklanProduk rows have kategori values like:
 *   "Otomotif" (37), "Telephone" (12), "Bubuk Puding" (6), "Nursecall" (6), "Jasa" (3)
 * But dynamic Category table (siteId='ruangiklan') only has 6 initial:
 *   Elektronik, Fashion, Makanan, Rumah, Kecantikan, Lainnya
 *
 * Result: admin can't see/change the category in dropdown (no matching option).
 *
 * Fix: Auto-import each legacy kategori value as a new Category (siteId='ruangiklan')
 * so the dropdown shows the current value + admin can reassign products to other cats.
 *
 * Run:  export $(grep -v '^#' .env.local | xargs) && npx tsx scripts/migrate-legacy-iklan-categories.ts
 *
 * After this + dropdown fix deploy: admin opens any product → sees current category
 * (e.g. "Otomotif") selected → can change to any other category → save → PATCH persists.
 */
import { db } from '../src/lib/db'

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

async function main() {
  console.log('Migrating legacy IklanProduk.kategori → Category table (siteId=\'ruangiklan\')...\n')

  // 1. Get distinct kategori values from IklanProduk
  const rows: Array<{ kategori: string; cnt: number }> = await db.$queryRaw`
    SELECT kategori, COUNT(*)::int as cnt FROM "IklanProduk" GROUP BY kategori ORDER BY cnt DESC
  `
  console.log(`Found ${rows.length} distinct kategori values in IklanProduk:`)
  for (const r of rows) console.log(`  • "${r.kategori}" → ${r.cnt} produk`)

  // 2. Get existing Category names (siteId='ruangiklan')
  const existing = await db.category.findMany({
    where: { siteId: 'ruangiklan' },
    select: { name: true, slug: true },
  })
  const existingNames = new Set(existing.map(c => c.name.toLowerCase()))
  const existingSlugs = new Set(existing.map(c => c.slug))
  console.log(`\nExisting Category (siteId='ruangiklan'): ${existing.length}`)
  for (const c of existing) console.log(`  • ${c.name} (slug=${c.slug})`)

  // 3. For each legacy kategori NOT in existing → create new Category
  let imported = 0
  let skipped = 0
  for (const r of rows) {
    const name = r.kategori
    const slug = `ruangiklan-${slugify(name)}`
    if (existingNames.has(name.toLowerCase())) {
      console.log(`\n  ✓ SKIP "${name}" — already exists`)
      skipped++
      continue
    }
    if (existingSlugs.has(slug)) {
      console.log(`\n  ✓ SKIP "${name}" — slug "${slug}" already exists`)
      skipped++
      continue
    }
    const max = await db.category.aggregate({ _max: { id: true } })
    const id = (max._max.id || 0) + 1
    await db.category.create({
      data: {
        id,
        name,
        slug,
        description: `Kategori ${name} untuk Ruang Iklan (imported dari legacy IklanProduk)`,
        order: id,
        siteId: 'ruangiklan',
      },
    })
    console.log(`\n  ✅ IMPORTED "${name}" → Category id=${id}, slug=${slug}`)
    imported++
  }

  console.log(`\n${'='.repeat(60)}`)
  console.log(`✅ Done. Imported: ${imported}, Skipped (already exist): ${skipped}`)
  console.log(`\nVerifikasi: GET /api/categories?siteId=ruangiklan → should show all legacy cats.`)
  console.log(`\nNext: admin opens any Ruang Iklan product → dropdown shows current category selected`)
  console.log(`      → admin can change to any other category → Save → PATCH persists to IklanProduk.kategori.`)
}

main()
  .catch((e) => { console.error('Migration error:', e); process.exit(1) })
  .finally(async () => { await db.$disconnect() })
