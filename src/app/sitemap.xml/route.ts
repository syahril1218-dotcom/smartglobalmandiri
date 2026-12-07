import { db } from '@/lib/db'
import { sitemapBaseUrl, sitemapIndexXml, xmlResponse } from '@/lib/sitemap'

export const dynamic = 'force-dynamic'

/**
 * /sitemap.xml — SITEMAP INDEX.
 * Bukan lagi <urlset> datar, tapi <sitemapindex> yang menunjuk ke sub-sitemap per
 * segmen. Google/Bing baca index → fetch tiap sub-sitemap secara paralel. Skalabel:
 * tiap segmen bisa punya sampai 50.000 URL sendiri tanpa membengkakkan satu file.
 *
 * lastmod per segmen = max(updatedAt) record di segmen itu → Google tahu kapan harus
 * re-fetch sub-sitemap tersebut (mis. ada iklan baru → lastmod sitemap-iklan maju).
 *
 * Submit URL ini sekali di GSC → Sitemaps report. Tidak kena kuota "Request Indexing".
 */
export async function GET() {
  const base = sitemapBaseUrl()
  const nowIso = new Date().toISOString()

  // Ambil max(updatedAt) per segmen untuk lastmod sub-sitemap (parallel = cepat).
  const [prodMax, iklanMax, kartuMax, artMax] = await Promise.all([
    db.product.aggregate({ _max: { updatedAt: true }, where: { isActive: true } }),
    db.iklanProduk.aggregate({ _max: { updatedAt: true }, where: { status: 'approved' } }),
    db.digitalCard.aggregate({ _max: { updatedAt: true }, where: { isActive: true } }),
    db.article.aggregate({ _max: { updatedAt: true }, where: { isPublished: true } }),
  ])

  const children = [
    { loc: `${base}/sitemap-static.xml`, lastmod: nowIso },
    {
      loc: `${base}/sitemap-produk.xml`,
      lastmod: prodMax._max.updatedAt?.toISOString() || nowIso,
    },
    {
      loc: `${base}/sitemap-iklan.xml`,
      lastmod: iklanMax._max.updatedAt?.toISOString() || nowIso,
    },
    {
      loc: `${base}/sitemap-kartu.xml`,
      lastmod: kartuMax._max.updatedAt?.toISOString() || nowIso,
    },
    {
      loc: `${base}/sitemap-knd.xml`,
      lastmod: iklanMax._max.updatedAt?.toISOString() || nowIso,
    },
    {
      loc: `${base}/sitemap-artikel.xml`,
      lastmod: artMax._max.updatedAt?.toISOString() || nowIso,
    },
  ]

  return xmlResponse(sitemapIndexXml(children))
}
