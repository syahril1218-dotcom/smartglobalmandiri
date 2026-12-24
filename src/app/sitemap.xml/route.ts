import { db } from '@/lib/db'
import { sitemapBaseUrl, sitemapIndexXml, xmlResponse, type SitemapChild } from '@/lib/sitemap'

export const dynamic = 'force-dynamic'

/**
 * /sitemap.xml — SITEMAP INDEX.
 * Bukan lagi <urlset> datar, tapi <sitemapindex> yang menunjuk ke sub-sitemap per
 * segmen. Google/Bing baca index → fetch tiap sub-sitemap secara paralel. Skalabel:
 * tiap segmen bisa punya sampai 50.000 URL sendiri tanpa membengkakkan satu file.
 *
 * lastmod per segmen = max(updatedAt) record di segmen itu → Google tahu kapan harus
 * re-fetch sub-sitemap tersebut (mis. ada iklan baru → lastmod sitemap-iklan maju).
 * Tanpa fallback "sekarang": halaman static tidak punya waktu ubah di DB, dan
 * lastmod palsu membuat Google berhenti mempercayai lastmod situs ini.
 *
 * Submit URL ini sekali di GSC → Sitemaps report. Tidak kena kuota "Request Indexing".
 */
export async function GET() {
  const base = sitemapBaseUrl()

  // Ambil max(updatedAt) per segmen untuk lastmod sub-sitemap (parallel = cepat).
  const [prodMax, iklanMax, kartuMax, artMax, prodKndMax] = await Promise.all([
    db.product.aggregate({ _max: { updatedAt: true }, where: { isActive: true } }),
    db.iklanProduk.aggregate({ _max: { updatedAt: true }, where: { status: 'approved' } }),
    db.digitalCard.aggregate({ _max: { updatedAt: true }, where: { isActive: true } }),
    db.article.aggregate({ _max: { updatedAt: true }, where: { isPublished: true } }),
    db.product.aggregate({ _max: { updatedAt: true }, where: { isActive: true, cpNama: { not: null } } }),
  ])
  const iso = (d: Date | null | undefined): string | undefined => d?.toISOString()
  const later = (a: Date | null, b: Date | null): Date | null =>
    a && (!b || a > b) ? a : b

  const children: SitemapChild[] = [
    // Halaman static tanpa waktu ubah di DB → tanpa lastmod.
    { loc: `${base}/sitemap-static.xml` },
    { loc: `${base}/sitemap-produk.xml`, lastmod: iso(prodMax._max.updatedAt) },
    { loc: `${base}/sitemap-iklan.xml`, lastmod: iso(iklanMax._max.updatedAt) },
    { loc: `${base}/sitemap-kartu.xml`, lastmod: iso(kartuMax._max.updatedAt) },
    // KND = iklan + produk ber-CP → lastmod = yang terbaru di antara keduanya.
    {
      loc: `${base}/sitemap-knd.xml`,
      lastmod: iso(later(iklanMax._max.updatedAt, prodKndMax._max.updatedAt)),
    },
    { loc: `${base}/sitemap-artikel.xml`, lastmod: iso(artMax._max.updatedAt) },
  ]

  return xmlResponse(sitemapIndexXml(children))
}
