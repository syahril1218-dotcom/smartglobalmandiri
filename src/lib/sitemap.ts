// Shared helpers untuk sitemap.xml (index) + sub-sitemap per segmen.
//
// Struktur:
//   /sitemap.xml          → sitemapindex (daftar sub-sitemap)
//   /sitemap-static.xml   → homepage + halaman static + kategori
//   /sitemap-produk.xml   → /produk/[slug]
//   /sitemap-iklan.xml    → /ruangiklan/[slug] (approved)
//   /sitemap-kartu.xml    → /card/[slug] (digital card aktif)
//   /sitemap-artikel.xml  → /artikel/[slug] (published)
//
// Split per segmen supaya scalable: tiap sub-sitemap maks 50.000 URL (limit XML
// sitemap), Google memproses paralel per segmen, cache hit lebih baik (perubahan
// produk tidak invalidasi cache sitemap iklan), dan laporan GSC Sitemaps menampilkan
// status index per segmen (bisa lihat "produk: 111, iklan: 4, kartu: 6" terpisah).

export const sitemapBaseUrl = (): string =>
  // Fallback HARUS domain produksi sebenarnya (sgm-store), bukan domain lama.
  process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'

export interface SitemapEntry {
  loc: string
  lastmod?: string
  changefreq: string
  priority: string
}

export interface SitemapChild {
  loc: string
  lastmod: string
}

const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Bangun <urlset> XML dari daftar entry. */
export function urlsetXml(entries: SitemapEntry[]): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries.map(u => `  <url>
    <loc>${esc(u.loc)}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>`
}

/** Bangun <sitemapindex> XML dari daftar sub-sitemap. */
export function sitemapIndexXml(children: SitemapChild[]): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${children.map(c => `  <sitemap>
    <loc>${esc(c.loc)}</loc>
    <lastmod>${c.lastmod}</lastmod>
  </sitemap>`).join('\n')}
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
