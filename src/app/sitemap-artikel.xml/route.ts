import { db } from '@/lib/db'
import { sitemapBaseUrl, urlsetXml, xmlResponse, type SitemapEntry } from '@/lib/sitemap'

export const dynamic = 'force-dynamic'

/**
 * /sitemap-artikel.xml — sub-sitemap untuk artikel blog (/artikel/[slug]).
 * Hanya artikel published. Changefreq monthly (artikel evergreen, jarang diubah).
 */
export async function GET() {
  const base = sitemapBaseUrl()
  const articles = await db.article.findMany({
    where: { isPublished: true },
    select: { slug: true, updatedAt: true },
    orderBy: { updatedAt: 'desc' },
  })
  const entries: SitemapEntry[] = articles.map(a => ({
    loc: `${base}/artikel/${a.slug}`,
    lastmod: a.updatedAt.toISOString(),
    changefreq: 'monthly',
    priority: '0.7',
  }))
  return xmlResponse(urlsetXml(entries))
}
