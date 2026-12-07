import { db } from '@/lib/db'
import { sitemapBaseUrl, urlsetXml, xmlResponse, type SitemapEntry } from '@/lib/sitemap'

export const dynamic = 'force-dynamic'

/**
 * /sitemap-kartu.xml — sub-sitemap untuk kartu nama digital (/card/[slug]).
 * Hanya kartu aktif (isActive=true). Prioritas lebih rendah dari produk/iklan
 * karena ini halaman profil personal, bukan halaman jual utama.
 */
export async function GET() {
  const base = sitemapBaseUrl()
  const cards = await db.digitalCard.findMany({
    where: { isActive: true },
    select: { slug: true, updatedAt: true },
    orderBy: { updatedAt: 'desc' },
  })
  const entries: SitemapEntry[] = cards.map(c => ({
    loc: `${base}/card/${c.slug}`,
    lastmod: c.updatedAt.toISOString(),
    changefreq: 'monthly',
    priority: '0.6',
  }))
  return xmlResponse(urlsetXml(entries))
}
