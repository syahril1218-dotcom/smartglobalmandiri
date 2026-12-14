// Seed minimal data ke Supabase (atau DB baru manapun).
// Run AFTER `prisma db push`:
//   DATABASE_URL="postgresql://..." node /home/z/my-project/scripts/seed-supabase.mjs
//
// Creates:
//   - 1 AdminUser (username dari arg / default "admin", password GENERATED, dicetak ke stdout)
//   - 3 Site rows (ruangiklan, cariruang, otohub) — sesuai registry sub-sites.ts
//   - Default Setting rows (siteUrl, defaultGreeting)
//
// Idempotent: skip kalau row sudah ada (upsert by unique key).

import { PrismaClient } from '@prisma/client'
import { randomBytes } from 'crypto'

const db = new PrismaClient()

// Ambil username dari arg ke-2 (default "admin")
const adminUsername = process.argv[2] || 'admin'
// Generate password acak 12 char (hex) — user WAJIB change-password setelah login pertama
const adminPassword = randomBytes(6).toString('hex') // 12 chars

const SITES = [
  {
    slug: 'ruangiklan',
    name: 'Ruang Iklan',
    siteNameSERP: 'Ruang Iklan | Smart Global Mandiri',
    alternateName: 'Ruang Iklan SGM',
    tagline: 'Pasang iklan online — produk, jasa, properti, otomotif. WA langsung ke seller, SEO optimal.',
    greeting: 'Halo Ruang Iklan',
    favicon: '/favicons/ruangiklan.svg',
    ogImage: '/og/ruangiklan.png',
    monogram: 'R',
    gradient: '["#4f46e5","#7c3aed"]',
    gradientClass: 'from-indigo-600 via-purple-600 to-violet-700',
    category: 'iklan',
  },
  {
    slug: 'cariruang',
    name: 'CariRuang',
    siteNameSERP: 'CariRuang | Smart Global Mandiri',
    alternateName: 'CariRuang SGM',
    tagline: 'Marketplace properti Smart Global Mandiri — rumah, tanah, ruko, komersial. WA langsung ke pemilik/agen.',
    greeting: 'Halo CariRuang',
    favicon: '/favicons/cariruang.svg',
    ogImage: '/og/cariruang.png',
    monogram: 'C',
    gradient: '["#0f766e","#0a2a2a"]',
    gradientClass: 'from-teal-600 via-emerald-700 to-cyan-900',
    category: 'properti',
  },
  {
    slug: 'otohub',
    name: 'OtoHub',
    siteNameSERP: 'OtoHub | Smart Global Mandiri',
    alternateName: 'OtoHub SGM',
    tagline: 'Marketplace otomotif Smart Global Mandiri — motor, mobil, suku cadang. WA langsung ke seller.',
    greeting: 'Halo OtoHub',
    favicon: '/favicons/otohub.svg',
    ogImage: '/og/otohub.png',
    monogram: 'O',
    gradient: '["#b45309","#1f2937"]',
    gradientClass: 'from-amber-600 via-orange-700 to-gray-800',
    category: 'otomotif',
  },
]

async function main() {
  console.log('=== Seed minimal data ===\n')

  // 1. AdminUser (idempotent by username)
  const existing = await db.adminUser.findUnique({ where: { username: adminUsername } })
  if (existing) {
    console.log(`  AdminUser "${adminUsername}" sudah ada — skip (id=${existing.id})`)
    console.log(`  (Password TIDAK diubah. Kalau lupa, hapus row + re-run.)`)
  } else {
    const admin = await db.adminUser.create({
      data: { username: adminUsername, password: adminPassword, name: 'Administrator', role: 'admin' },
    })
    console.log(`  ✓ AdminUser dibuat:`)
    console.log(`     id       : ${admin.id}`)
    console.log(`     username : ${admin.username}`)
    console.log(`     password : ${adminPassword}  ← GANTI setelah login pertama!`)
  }

  // 2. Sites (idempotent by slug)
  for (const s of SITES) {
    const found = await db.site.findUnique({ where: { slug: s.slug } })
    if (found) {
      console.log(`  Site "${s.slug}" sudah ada — skip`)
    } else {
      await db.site.create({ data: s })
      console.log(`  ✓ Site dibuat: ${s.slug} (${s.name})`)
    }
  }

  // 3. Default Setting (idempotent by key)
  const settings = [
    { key: 'siteUrl', value: 'https://smartglobalmandiri.com' },
    { key: 'defaultGreeting', value: 'Halo Smart Global Mandiri' },
  ]
  for (const st of settings) {
    const found = await db.setting.findUnique({ where: { key: st.key } })
    if (found) {
      console.log(`  Setting "${st.key}" sudah ada — skip`)
    } else {
      await db.setting.create({ data: st })
      console.log(`  ✓ Setting dibuat: ${st.key}`)
    }
  }

  console.log('\n=== Seed selesai ===')
  console.log('Login admin: https://smartglobalmandiri.com/admin/login')
  console.log(`  username: ${adminUsername}`)
  console.log(`  password: ${adminPassword}  (atau yang lama kalau row sudah ada)`)
}

main()
  .catch((e) => { console.error('SEED ERROR:', e); process.exit(1) })
  .finally(async () => { await db.$disconnect() })
