/**
 * Seed kategori per-site untuk CariRuang + OtoHub.
 * Run:  npx tsx scripts/seed-site-categories.ts
 *   atau:  npx ts-node scripts/seed-site-categories.ts
 *
 * Category.siteId: 'cariruang' | 'otohub' | null (null = global/SGM — kategori existing id 1-61).
 * Setelah run, form admin CariRuang/OtoHub akan filter kategori by siteId (GET /api/categories?siteId=cariruang).
 *
 * Slug di-prefix siteId (mis. 'cariruang-rumah') supaya unik global (Category.slug @unique),
 * tapi name tetap bersih ('Rumah') untuk display.
 */
import { db } from '../src/lib/db'

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

// CariRuang — kategori properti (Req 1): Rumah, Ruko, Gedung, Pabrik, Kavling, dll.
const CARI_RUANG_CATS = [
  'Rumah', 'Ruko', 'Gedung', 'Pabrik', 'Kavling',
  'Gedung Sewa', 'Lahan Sewa', 'Kost', 'Kontrakkan', 'Lainnya',
]

// OtoHub — kategori otomotif (Req 2): Beli/Jual/Sewa/Tukar Tambah + brand mobil.
const OTO_HUB_CATS = [
  'Beli', 'Jual', 'Sewa', 'Tukar Tambah',
  'Toyota', 'Honda', 'Mitsubishi', 'Suzuki', 'Daihatsu', 'Nissan',
  'BMW', 'Mercedes-Benz', 'Audi', 'Tesla', 'Lainnya',
]

async function seedSite(siteId: string, names: string[]): Promise<number> {
  let count = 0
  for (let i = 0; i < names.length; i++) {
    const name = names[i]
    const slug = `${siteId}-${slugify(name)}`  // prefix siteId → unik global
    // recompute max id per iter supaya tidak collide dgn kategori lain
    const max = await db.category.aggregate({ _max: { id: true } })
    const id = (max._max.id || 0) + 1
    await db.category.upsert({
      where: { slug },
      create: {
        id,
        name,
        slug,
        description: `Kategori ${name} untuk ${siteId}`,
        order: i + 1,
        siteId,
      },
      update: { name, siteId, isActive: true },
    })
    count++
  }
  console.log(`  ✓ ${count} kategori seeded untuk siteId='${siteId}'`)
  return count
}

async function main() {
  console.log('Seeding kategori per-site (CariRuang + OtoHub)...\n')
  const a = await seedSite('cariruang', CARI_RUANG_CATS)
  const b = await seedSite('otohub', OTO_HUB_CATS)
  console.log(`\n✅ Done. ${a + b} kategori seeded.`)
  console.log('\n  CariRuang (10): Rumah, Ruko, Gedung, Pabrik, Kavling, Gedung Sewa, Lahan Sewa, Kost, Kontrakkan, Lainnya')
  console.log('  OtoHub (15): Beli, Jual, Sewa, Tukar Tambah, Toyota, Honda, Mitsubishi, Suzuki, Daihatsu, Nissan, BMW, Mercedes-Benz, Audi, Tesla, Lainnya')
  console.log('\n  Verifikasi: GET /api/categories?siteId=cariruang → harus 10 kategori.')
}

main()
  .catch((e) => {
    console.error('Seed error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
