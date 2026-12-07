import { db } from '@/lib/db'
import { sitemapBaseUrl, urlsetXml, xmlResponse, type SitemapEntry } from '@/lib/sitemap'

export const dynamic = 'force-dynamic'

/**
 * /sitemap-produk.xml — sub-sitemap untuk halaman produk SGM (/produk/[slug]).
 * Hanya produk aktif. Dipisah supaya perubahan katalog produk tidak invalidasi
 * cache sub-sitemap segmen lain (iklan/kartu/artikel).
 */
export async function GET() {
  const base = sitemapBaseUrl()
  const products = await db.product.findMany({
    where: { isActive: true },
    select: { slug: true, updatedAt: true },
    orderBy: { updatedAt: 'desc' },
  })
  const entries: SitemapEntry[] = products.map(p => ({
    loc: `${base}/produk/${p.slug}`,
    lastmod: p.updatedAt.toISOString(),
    changefreq: 'weekly',
    priority: '0.9',
  }))
  return xmlResponse(urlsetXml(entries))
}
