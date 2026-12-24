import { notFound } from 'next/navigation'
import {
  resolveSite,
  fetchSiteProduct,
  fetchSiteProducts,
  siteProductMetadata,
  siteProductJsonLd,
} from '@/lib/site-page'
import { SiteProductDetailClient } from '@/components/site/site-product-detail-client'
import { bumpViewCountSafe } from '@/lib/view-count'
import { displayH1 } from '@/lib/seo-text'
import type { Metadata, Viewport } from 'next'

export const dynamic = 'force-dynamic'

/**
 * /cariruang/[slug] — detail produk CariRuang.
 * Sebelumnya route ini TIDAK ADA → link dari landing (/cariruang) ke /cariruang/[slug] return 404.
 * Sekarang: render detail page dgn SEO metadata per-site + JSON-LD Product + section "Produk Lainnya".
 */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const site = await resolveSite('cariruang')
  if (!site) return { title: 'Produk tidak ditemukan' }
  const product = await fetchSiteProduct('cariruang', slug)
  if (!product) {
    return { title: 'Produk tidak ditemukan', robots: { index: false, follow: false } }
  }
  return siteProductMetadata(site, product)
}

export const viewport: Viewport = {
  themeColor: '#0f766e', // CariRuang teal
}

export default async function CariRuangProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const site = await resolveSite('cariruang')
  if (!site || !site.isActive) notFound()

  const product = await fetchSiteProduct('cariruang', slug)
  if (!product) notFound()

  // Increment view (fire-and-forget, tanpa mengubah updatedAt/lastmod sitemap)
  bumpViewCountSafe('Product', product.id)

  // Fetch related products (same siteId, exclude current, take 6)
  const related = await fetchSiteProducts('cariruang', 24).then(ps =>
    ps.filter(p => p.id !== product.id).slice(0, 6)
  )

  const jsonLd = siteProductJsonLd(site, product)

  return (
    <>
      {jsonLd.map((ld, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      ))}
      <SiteProductDetailClient
        site={site}
        product={{
          id: product.id,
          name: product.name,
          slug: product.slug,
          shortDesc: product.shortDesc,
          description: product.description,
          price: Number(product.price),
          priceMin: product.priceMin ? Number(product.priceMin) : null,
          priceMax: product.priceMax ? Number(product.priceMax) : null,
          priceLabel: product.priceLabel,
          originalPrice: product.originalPrice ? Number(product.originalPrice) : null,
          imageUrl: product.imageUrl,
          location: product.location,
          rating: product.rating,
          soldCount: product.soldCount,
          reviewCount: product.reviewCount,
          seoH1: displayH1(product.seoH1, product.name),
          tipe: product.tipe,
          brand: product.brand,
          spesifikasi: product.spesifikasi,
          cpNama: product.cpNama,
          cpWhatsapp: product.cpWhatsapp,
          cpToko: product.cpToko,
          cpLokasi: product.cpLokasi,
          category: product.category,
        }}
        relatedProducts={related.map(p => JSON.parse(JSON.stringify(p)))}
      />
    </>
  )
}
