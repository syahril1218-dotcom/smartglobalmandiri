import { db } from '@/lib/db'
import {
  jsonImageList,
  sitemapBaseUrl,
  sitemapImages,
  urlsetXml,
  xmlResponse,
  type SitemapEntry,
} from '@/lib/sitemap'

export const dynamic = 'force-dynamic'

/**
 * /sitemap-iklan.xml — sub-sitemap untuk iklan seller (/ruangiklan/[slug]).
 * Hanya yang status='approved' (sudah publik). Saat iklan baru di-approve, ping
 * IndexNow real-time (lihat /api/ruangiklan PATCH) + lastmod sub-sitemap ini maju
 * otomatis (updatedAt) → Google re-fetch saat crawl berikutnya.
 * Gambar utama + gambar tambahan ikut sebagai <image:image>.
 */
export async function GET() {
  const base = sitemapBaseUrl()
  const iklan = await db.iklanProduk.findMany({
    where: { status: 'approved' },
    select: { slug: true, updatedAt: true, gambarUrl: true, gambarTambahan: true },
    orderBy: { updatedAt: 'desc' },
  })
  const entries: SitemapEntry[] = iklan.map(it => ({
    loc: `${base}/ruangiklan/${it.slug}`,
    lastmod: it.updatedAt.toISOString(),
    changefreq: 'weekly',
    priority: '0.8',
    images: sitemapImages([it.gambarUrl, ...jsonImageList(it.gambarTambahan)]),
  }))
  return xmlResponse(urlsetXml(entries))
}
