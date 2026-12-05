/**
 * Seed 3 sub-site default: Ruang Iklan, CariRuang, OtoHub.
 *
 * Jalankan SETELAH migrate:
 *   bunx tsx prisma/seed-sites.ts
 * (atau tambahkan ke package.json: "db:seed": "tsx prisma/seed-sites.ts")
 *
 * Idempotent (upsert by slug) — aman dijalankan ulang.
 * Nilai sinkron dgn registry statis src/lib/sub-sites.ts (fallback branding).
 */
import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()

type SiteSeed = {
  slug: string
  name: string
  siteNameSERP: string
  alternateName: string
  tagline: string
  greeting: string
  favicon: string
  ogImage: string
  monogram: string
  gradient: string
  gradientClass: string
  category: string
}

const SITES: SiteSeed[] = [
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
  for (const s of SITES) {
    await db.site.upsert({ where: { slug: s.slug }, update: s, create: s })
    console.log('seeded site:', s.slug, '->', s.greeting)
  }
  console.log('done. 3 sites ready.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
