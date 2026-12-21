import { sitemapBaseUrl, urlsetXml, xmlResponse, type SitemapEntry } from '@/lib/sitemap'

export const dynamic = 'force-dynamic'

/**
 * /sitemap-static.xml — sub-sitemap untuk halaman static.
 * Homepage, Ruang Iklan, Kartu Nama Digital, CariRuang, OtoHub, KND, pasang-iklan, promo.
 *
 * FIX GSC "Halaman alternatif dgn tag kanonis yang tepat" (12 URL): URL ?category=N
 * TIDAK dimasukkan lagi — halaman tsb canonical-nya ke homepage (duplikat homepage),
 * di sitemap hanya jadi noise + buang crawl budget. Kategori tetap ter-crawl via
 * link kategori di homepage. DB import dihapus (tidak dipakai lagi).
 */
export async function GET() {
  const base = sitemapBaseUrl()
  const nowIso = new Date().toISOString()

  const entries: SitemapEntry[] = [
    { loc: base, lastmod: nowIso, changefreq: 'daily', priority: '1.0' },
    { loc: `${base}/ruangiklan`, lastmod: nowIso, changefreq: 'daily', priority: '0.9' },
    { loc: `${base}/digital-card`, lastmod: nowIso, changefreq: 'weekly', priority: '0.8' },
    // Landing sub-site — sebelumnya TIDAK ada di sitemap → lambat terindeks Google.
    { loc: `${base}/cariruang`, lastmod: nowIso, changefreq: 'daily', priority: '0.9' },
    { loc: `${base}/otohub`, lastmod: nowIso, changefreq: 'daily', priority: '0.9' },
    // /knd TIDAK dimasukkan — bukan halaman nyata (hanya /knd/[slug] per kartu;
    // /knd tanpa slug = 404. 96 URL kartu sudah dilayani sitemap-knd.xml).
    // URL /knd di sitemap hanya jadi "404 tidak ditemukan" di GSC.
    { loc: `${base}/ruangiklan/pasang-iklan`, lastmod: nowIso, changefreq: 'weekly', priority: '0.7' },
    { loc: `${base}/ruangiklan/promo`, lastmod: nowIso, changefreq: 'weekly', priority: '0.7' },
  ]
  return xmlResponse(urlsetXml(entries))
}
