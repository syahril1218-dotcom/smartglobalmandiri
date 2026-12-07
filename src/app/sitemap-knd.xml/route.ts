import { db } from '@/lib/db'
import { sitemapBaseUrl, urlsetXml, xmlResponse, type SitemapEntry } from '@/lib/sitemap'

export const dynamic = 'force-dynamic'

/**
 * /sitemap-knd.xml — sub-sitemap untuk Kartu Nama Digital penjual iklan (/knd/[slug]).
 * Data diambil dari IklanProduk (approved) — KND per CP, tier Basic/Medium/VIP
 * berdasarkan paket (gratis→Basic, featured→Medium, premium→VIP). 1:1 dengan
 * /ruangiklan/[slug] (slug sama); prioritas profil personal lebih rendah dari iklan.
 */
export async function GET() {
  const base = sitemapBaseUrl()
  const [iklan, products] = await Promise.all([
    db.iklanProduk.findMany({
      where: { status: 'approved' },
      select: { slug: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
    }),
    // Produk SGM yang punya data CP (cpNama) juga punya KND (/knd/[slug]) — tier dari
    // kombinasi isFeatured + isPremium. Sertakan di sitemap supaya ter-index.
    db.product.findMany({
      where: { isActive: true, cpNama: { not: null } },
      select: { slug: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
    }),
  ])
  const entries: SitemapEntry[] = iklan.map(it => ({
    loc: `${base}/knd/${it.slug}`,
    lastmod: it.updatedAt.toISOString(),
    changefreq: 'weekly',
    priority: '0.6',
  }))
  for (const p of products) {
    entries.push({ loc: `${base}/knd/${p.slug}`, lastmod: p.updatedAt.toISOString(), changefreq: 'weekly', priority: '0.5' })
  }
  return xmlResponse(urlsetXml(entries))
}
