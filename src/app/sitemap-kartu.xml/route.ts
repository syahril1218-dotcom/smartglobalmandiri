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
 * /sitemap-kartu.xml — sub-sitemap untuk kartu nama digital (/card/[slug]).
 * Hanya kartu aktif (isActive=true). Prioritas lebih rendah dari produk/iklan
 * karena ini halaman profil personal, bukan halaman jual utama.
 * Foto/logo/galeri kartu ikut sebagai <image:image> — hanya yang berupa URL http(s);
 * foto yang disimpan sebagai data-URL (base64) bukan URL yang bisa di-crawl → dilewati.
 */
export async function GET() {
  const base = sitemapBaseUrl()
  const cards = await db.digitalCard.findMany({
    where: { isActive: true },
    select: {
      slug: true,
      updatedAt: true,
      photo: true,
      logoUrl: true,
      galleryImages: true,
      productImages: true,
    },
    orderBy: { updatedAt: 'desc' },
  })
  const entries: SitemapEntry[] = cards.map(c => ({
    loc: `${base}/card/${c.slug}`,
    lastmod: c.updatedAt.toISOString(),
    changefreq: 'monthly',
    priority: '0.6',
    images: sitemapImages([
      c.photo,
      c.logoUrl,
      ...jsonImageList(c.galleryImages),
      ...jsonImageList(c.productImages),
    ]),
  }))
  return xmlResponse(urlsetXml(entries))
}
