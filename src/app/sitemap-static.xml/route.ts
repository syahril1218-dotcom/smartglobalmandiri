import { sitemapBaseUrl, urlsetXml, xmlResponse, type SitemapEntry } from '@/lib/sitemap'

export const dynamic = 'force-dynamic'

/**
 * /sitemap-static.xml — sub-sitemap untuk halaman static.
 * Homepage, Ruang Iklan, Kartu Nama Digital, CariRuang, OtoHub, pasang-iklan, promo.
 *
 * TANPA lastmod: halaman ini tidak punya "waktu ubah" di DB. Sebelumnya tiap request
 * menulis new Date() → semua URL tampak berubah tiap hari; Google mengabaikan lastmod
 * yang tidak akurat. Perubahan isi (produk/iklan baru) sudah tercermin di sub-sitemap lain.
 *
 * FIX GSC "Halaman alternatif dgn tag kanonis yang tepat" (12 URL): URL ?category=N
 * TIDAK dimasukkan lagi — halaman tsb canonical-nya ke homepage (duplikat homepage),
 * di sitemap hanya jadi noise + buang crawl budget. Kategori tetap ter-crawl via
 * link kategori di homepage. DB import dihapus (tidak dipakai lagi).
 *
 * TIDAK dimasukkan (kanoniknya ke halaman lain, lihat metadata tiap route):
 * 7 landing promo KND (free-knd-trial, promo-knd, promo-trial, promo-gratis,
 * knd-promo-card, knd-gratis-promo, knd-free-trial-2026) → /digital-card; dan
 * /ruangiklan/promo/[slug] → /ruangiklan/[slug].
 */
export async function GET() {
  const base = sitemapBaseUrl()

  const entries: SitemapEntry[] = [
    { loc: base, changefreq: 'daily', priority: '1.0' },
    { loc: `${base}/ruangiklan`, changefreq: 'daily', priority: '0.9' },
    { loc: `${base}/digital-card`, changefreq: 'weekly', priority: '0.8' },
    // Landing sub-site — sebelumnya TIDAK ada di sitemap → lambat terindeks Google.
    { loc: `${base}/cariruang`, changefreq: 'daily', priority: '0.9' },
    { loc: `${base}/otohub`, changefreq: 'daily', priority: '0.9' },
    // /knd TIDAK dimasukkan — bukan halaman nyata (hanya /knd/[slug] per kartu;
    // /knd tanpa slug = 404. 96 URL kartu sudah dilayani sitemap-knd.xml).
    // URL /knd di sitemap hanya jadi "404 tidak ditemukan" di GSC.
    { loc: `${base}/ruangiklan/pasang-iklan`, changefreq: 'weekly', priority: '0.7' },
    { loc: `${base}/ruangiklan/promo`, changefreq: 'weekly', priority: '0.7' },
    // Halaman "pasang iklan" sub-site — sebelumnya tidak ada di sitemap mana pun.
    { loc: `${base}/cariruang/pasang-iklan`, changefreq: 'weekly', priority: '0.7' },
    { loc: `${base}/otohub/pasang-iklan`, changefreq: 'weekly', priority: '0.7' },
  ]
  return xmlResponse(urlsetXml(entries))
}
