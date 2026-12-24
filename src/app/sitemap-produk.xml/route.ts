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
 * /sitemap-produk.xml — sub-sitemap produk SEMUA WEBSITE.
 * SGM utama → /produk/{slug}; sub-site cariruang/otohub → /{siteId}/{slug}.
 * Hanya produk aktif. Dipisah supaya perubahan katalog produk tidak invalidasi
 * cache sub-sitemap segmen lain (iklan/kartu/artikel).
 *
 * Gambar utama + galeri ikut sebagai <image:image> → Google Images menemukan gambar
 * iklan lewat sitemap, bukan hanya lewat crawling halaman.
 */
export async function GET() {
  const base = sitemapBaseUrl()
  const products = await db.product.findMany({
    where: { isActive: true },
    select: {
      slug: true,
      siteId: true,
      updatedAt: true,
      imageUrl: true,
      gambarTambahan: true,
    },
    orderBy: { updatedAt: 'desc' },
  })
  const entries: SitemapEntry[] = products.map(p => {
    // URL canonical per-site. Fix: dulu semua dipetakan ke /produk/{slug} padahal halaman
    // sub-site ada di /{siteId}/{slug} → produk cariruang/otohub tidak pernah muncul di sitemap.
    // siteId='ruangiklan' TIDAK punya route produk (/ruangiklan/[slug] = IklanProduk) → /produk/.
    const subSite = p.siteId && p.siteId !== 'ruangiklan' ? p.siteId : null
    return {
      loc: subSite ? `${base}/${subSite}/${p.slug}` : `${base}/produk/${p.slug}`,
      lastmod: p.updatedAt.toISOString(),
      changefreq: 'weekly',
      priority: '0.9',
      images: sitemapImages([p.imageUrl, ...jsonImageList(p.gambarTambahan)]),
    }
  })
  return xmlResponse(urlsetXml(entries))
}
