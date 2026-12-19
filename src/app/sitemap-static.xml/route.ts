import { db } from '@/lib/db'
import { sitemapBaseUrl, urlsetXml, xmlResponse, type SitemapEntry } from '@/lib/sitemap'

export const dynamic = 'force-dynamic'

/**
 * /sitemap-static.xml — sub-sitemap untuk halaman static + kategori.
 * Homepage, Ruang Iklan, Kartu Nama Digital, pasang-iklan, promo, + filter kategori.
 * lastmod homepage/static = hari ini (konten dinamis: showcase berubah saat ada
 * iklan/produk baru). Kategori pakai updatedAt record kategori.
 */
export async function GET() {
  const base = sitemapBaseUrl()
  const nowIso = new Date().toISOString()
  const categories = await db.category.findMany({
    where: { isActive: true },
    select: { id: true, updatedAt: true },
  })

  const entries: SitemapEntry[] = [
    { loc: base, lastmod: nowIso, changefreq: 'daily', priority: '1.0' },
    { loc: `${base}/ruangiklan`, lastmod: nowIso, changefreq: 'daily', priority: '0.9' },
    { loc: `${base}/digital-card`, lastmod: nowIso, changefreq: 'weekly', priority: '0.8' },
    // Landing sub-site + KND — sebelumnya TIDAK ada di sitemap → lambat terindeks Google.
    { loc: `${base}/cariruang`, lastmod: nowIso, changefreq: 'daily', priority: '0.9' },
    { loc: `${base}/otohub`, lastmod: nowIso, changefreq: 'daily', priority: '0.9' },
    { loc: `${base}/knd`, lastmod: nowIso, changefreq: 'weekly', priority: '0.8' },
    { loc: `${base}/ruangiklan/pasang-iklan`, lastmod: nowIso, changefreq: 'weekly', priority: '0.7' },
    { loc: `${base}/ruangiklan/promo`, lastmod: nowIso, changefreq: 'weekly', priority: '0.7' },
    ...categories.map(c => ({
      loc: `${base}/?category=${c.id}`,
      lastmod: c.updatedAt.toISOString(),
      changefreq: 'weekly',
      priority: '0.6',
    })),
  ]
  return xmlResponse(urlsetXml(entries))
}
