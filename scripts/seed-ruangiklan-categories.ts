/**
 * Seed kategori Ruang Iklan (siteId='ruangiklan') — supaya dashboard Ruang Iklan
 * bisa CRUD kategori dinamis (add/delete) langsung dari form produk.
 *
 * Run:  npx tsx scripts/seed-ruangiklan-categories.ts
 *
 * Category.siteId='ruangiklan' → filter GET /api/categories?siteId=ruangiklan.
 * Slug di-prefix 'ruangiklan-' supaya unik global (Category.slug @unique).
 *
 * Initial categories (6, sama dgn KATEGORI const lama):
 *   elektronik, fashion, makanan, rumah, kecantikan, lainnya
 *
 * Admin bisa add/delete kategori baru dari dashboard Ruang Iklan (form edit produk).
 */
import { db } from '../src/lib/db'

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

// Ruang Iklan — kategori umum (parity dgn KATEGORI const lama di admin-ruang-iklan.tsx).
const RUANG_IKLAN_CATS = [
  'Elektronik',
  'Fashion',
  'Makanan',
  'Rumah',
  'Kecantikan',
  'Lainnya',
]

async function main() {
  console.log('Seeding kategori Ruang Iklan (siteId=\'ruangiklan\')...\n')
  let count = 0
  for (let i = 0; i < RUANG_IKLAN_CATS.length; i++) {
    const name = RUANG_IKLAN_CATS[i]
    const slug = `ruangiklan-${slugify(name)}`
    const max = await db.category.aggregate({ _max: { id: true } })
    const id = (max._max.id || 0) + 1
    await db.category.upsert({
      where: { slug },
      create: {
        id,
        name,
        slug,
        description: `Kategori ${name} untuk Ruang Iklan`,
        order: i + 1,
        siteId: 'ruangiklan',
      },
      update: { name, siteId: 'ruangiklan', isActive: true },
    })
    count++
    console.log(`  ✓ ${i + 1}. ${name} (slug=${slug})`)
  }
  console.log(`\n✅ Done. ${count} kategori Ruang Iklan seeded.`)
  console.log('\n  Verifikasi: GET /api/categories?siteId=ruangiklan → harus 6 kategori.')
  console.log('  Dashboard Ruang Iklan: form edit produk → tab "Data Produk" → Kategori dropdown + tombol "+ Tambah" / "×" delete.')
}

main()
  .catch((e) => {
    console.error('Seed error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
