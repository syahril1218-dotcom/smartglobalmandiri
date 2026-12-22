import { db } from '@/lib/db'
import { sitemapBaseUrl, urlsetXml, xmlResponse, type SitemapEntry } from '@/lib/sitemap'

export const dynamic = 'force-dynamic'

/**
 * /sitemap-produk.xml — sub-sitemap produk SEMUA WEBSITE.
 * SGM utama → /produk/{slug}; sub-site → /{siteId}/{slug} (cariruang/otohub/ruangiklan).
 * Hanya produk aktif. Dipisah supaya perubahan katalog produk tidak invalidasi
 * cache sub-sitemap segmen lain (iklan/kartu/artikel).
 */
export async function GET() {
  const base = sitemapBaseUrl()
  const products = await db.product.findMany({
    where: { isActive: true },
    select: { slug: true, siteId: true, updatedAt: true },
    orderBy: { updatedAt: 'desc' },
  })
  // URL canonical per-site. Fix: dulu semua dipetakan ke /produk/{slug} padahal halaman
  // sub-site ada di /{siteId}/{slug} → produk cariruang/otohub tidak pernah muncul di sitemap.
  const entries: SitemapEntry[] = products.map(p => ({
    loc: p.siteId ? `${base}/${p.siteId}/${p.slug}` : `${base}/produk/${p.slug}`,
    lastmod: p.updatedAt.toISOString(),
    changefreq: 'weekly',
    priority: '0.9',
  }))
  return xmlResponse(urlsetXml(entries))
}
