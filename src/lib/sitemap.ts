// Shared helpers untuk sitemap.xml (index) + sub-sitemap per segmen.
//
// Struktur:
//   /sitemap.xml          → sitemapindex (daftar sub-sitemap)
//   /sitemap-static.xml   → homepage + halaman static
//   /sitemap-produk.xml   → /produk/[slug] + /{siteId}/[slug] (sub-site)
//   /sitemap-iklan.xml    → /ruangiklan/[slug] (approved)
//   /sitemap-kartu.xml    → /card/[slug] (digital card aktif)
//   /sitemap-knd.xml      → /knd/[slug] (kartu nama digital penjual)
//   /sitemap-artikel.xml  → /artikel/[slug] (published)
//
// Split per segmen supaya scalable: tiap sub-sitemap maks 50.000 URL (limit XML
// sitemap), Google memproses paralel per segmen, cache hit lebih baik (perubahan
// produk tidak invalidasi cache sitemap iklan), dan laporan GSC Sitemaps menampilkan
// status index per segmen (bisa lihat "produk: 111, iklan: 4, kartu: 6" terpisah).
//
// ATURAN lastmod & gambar:
//  - <lastmod> HANYA ditulis bila waktunya benar-benar diketahui (updatedAt record).
//    Halaman static tanpa waktu ubah di DB → tanpa lastmod. Menulis new Date() tiap
//    request membuat SEMUA URL tampak "baru saja berubah" setiap hari → Google
//    berhenti mempercayai lastmod situs ini.
//  - <image:image> (ekstensi Google image sitemap) hanya utk URL gambar http(s).
//    Data-URL (base64) bukan URL yang bisa di-crawl → dilewati.

import { httpImageUrls } from '@/lib/seo-jsonld'

export const sitemapBaseUrl = (): string =>
  // Fallback HARUS domain produksi sebenarnya (sgm-store), bukan domain lama.
  process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'

export interface SitemapEntry {
  loc: string
  /** ISO tanggal-waktu perubahan isi terakhir. Kosong = tidak diketahui (jangan pakai now). */
  lastmod?: string
  changefreq: string
  priority: string
  /** URL gambar http(s) milik halaman → <image:image>. */
  images?: string[]
}

export interface SitemapChild {
  loc: string
  lastmod?: string
}

const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Batas gambar per URL di image sitemap (cukup utk galeri; menahan ukuran file). */
export const MAX_SITEMAP_IMAGES = 10

/** URL gambar siap utk image sitemap: hanya http(s), tanpa duplikat, maks 10 per halaman. */
export const sitemapImages = (urls: unknown[]): string[] =>
  httpImageUrls(urls).slice(0, MAX_SITEMAP_IMAGES)

/**
 * Parse kolom "JSON array gambar" (gambarTambahan: ["url", ...];
 * galleryImages / productImages kartu: [{ image, ... }, ...]). Aman utk data kosong,
 * rusak, atau bukan array — mengembalikan daftar kandidat URL (string; disaring sitemapImages).
 */
export function jsonImageList(raw: unknown): unknown[] {
  if (typeof raw !== 'string' || !raw.trim()) return []
  try {
    const v = JSON.parse(raw)
    if (!Array.isArray(v)) return []
    return v.flatMap((x) => {
      if (typeof x === 'string') return [x]
      if (x && typeof x === 'object' && typeof (x as { image?: unknown }).image === 'string') {
        return [(x as { image: string }).image]
      }
      return []
    })
  } catch {
    return []
  }
}

/** Bangun <urlset> XML dari daftar entry. */
export function urlsetXml(entries: SitemapEntry[]): string {
  const url = (u: SitemapEntry): string => {
    const lines = ['  <url>', `    <loc>${esc(u.loc)}</loc>`]
    if (u.lastmod) lines.push(`    <lastmod>${u.lastmod}</lastmod>`)
    for (const img of u.images ?? []) {
      lines.push('    <image:image>', `      <image:loc>${esc(img)}</image:loc>`, '    </image:image>')
    }
    lines.push(`    <changefreq>${u.changefreq}</changefreq>`, `    <priority>${u.priority}</priority>`, '  </url>')
    return lines.join('\n')
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries.map(url).join('\n')}
</urlset>`
}

/** Bangun <sitemapindex> XML dari daftar sub-sitemap. */
export function sitemapIndexXml(children: SitemapChild[]): string {
  const sitemap = (c: SitemapChild): string => {
    const lines = ['  <sitemap>', `    <loc>${esc(c.loc)}</loc>`]
    if (c.lastmod) lines.push(`    <lastmod>${c.lastmod}</lastmod>`)
    lines.push('  </sitemap>')
    return lines.join('\n')
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${children.map(sitemap).join('\n')}
</sitemapindex>`
}

/** Response standar untuk route sitemap: XML + cache edge 1 jam. */
export const xmlResponse = (xml: string): Response =>
  new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate',
    },
  })
