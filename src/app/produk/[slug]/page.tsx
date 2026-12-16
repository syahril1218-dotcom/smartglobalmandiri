import { db } from '@/lib/db'
import { formatIDR, discountPercent } from '@/lib/format'
import { ProductDetailClient } from './product-detail-client'
import type { Metadata } from 'next'

// force-dynamic: render saat request (hindari query DB saat build — DATABASE_URL belum tentu ada di build env).
// Pattern sama dgn route [slug] lain (artikel, knd, ruangiklan). revalidate=60 diabaikan saat force-dynamic.
export const dynamic = 'force-dynamic'
export const revalidate = 60
export const dynamicParams = true

/** Pre-render produk aktif saat build kalau DB tersedia → instant LCP + HTML utk Googlebot.
 *  Kalau DB unavailable saat build (mis. DATABASE_URL belum set di Vercel build env),
 *  return [] → route render dinamis saat request (dynamicParams=true). */
export async function generateStaticParams() {
  try {
    const products = await db.product.findMany({ where: { isActive: true }, select: { slug: true } })
    return products.map(p => ({ slug: p.slug }))
  } catch {
    return []
  }
}

/** Generate SEO metadata per product — Google lihat ini saat crawl */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const product = await db.product.findUnique({
    where: { slug },
    include: { category: true },
  })

  if (!product) {
    return {
      title: 'Produk Tidak Ditemukan',
      robots: { index: false, follow: false },
    }
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'
  const productUrl = `${siteUrl}/produk/${product.slug}`
  const priceNum = Number(product.price)
  const disc = discountPercent(priceNum, product.originalPrice || 0)
  const priceText = product.priceLabel ? product.priceLabel : (priceNum === 0 ? 'Call for Price' : `Rp ${priceNum.toLocaleString('id-ID')}`)

  // FIX: Jangan pakai data URL untuk og:image dan twitter:image
  // Google tidak bisa index data URL → GSC error
  const httpImageUrl = product.imageUrl && product.imageUrl.startsWith('http')
    ? product.imageUrl
    : undefined // data URL → jangan kirim ke Google

  return {
    title: product.seoTitle || `${product.name} - Harga ${priceText} | SGM`,
    description: product.seoDescription || product.shortDesc || `${product.name} - ${product.brand || ''} ${product.tipe || ''}. Harga ${priceText}. Beli sekarang di SGM Store!`,
    keywords: product.keywords?.split(',').map(k => k.trim()) || [],
    alternates: { canonical: productUrl },
    openGraph: {
      title: product.seoTitle || product.name,
      description: product.seoDescription || product.shortDesc || '',
      url: productUrl,
      siteName: 'PT. Smart Global Mandiri (SGM)',
      images: httpImageUrl ? [{ url: httpImageUrl, width: 600, height: 600, alt: product.name }] : [],
      type: 'website',
      locale: 'id_ID',
    },
    twitter: {
      card: 'summary_large_image',
      title: product.seoTitle || product.name,
      description: product.seoDescription || product.shortDesc || '',
      images: httpImageUrl ? [httpImageUrl] : [],
    },
    robots: {
      index: product.isActive,
      follow: true,
      googleBot: {
        index: product.isActive,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
  }
}

/** Server component — fetch product, render HTML untuk Google */
export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const product = await db.product.findUnique({
    where: { slug },
    include: { category: true },
  })

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Produk Tidak Ditemukan</h1>
          <p className="text-gray-500 mb-4">Produk yang Anda cari tidak tersedia.</p>
          <a href="/" className="text-blue-600 hover:underline">← Kembali ke Beranda</a>
        </div>
      </div>
    )
  }

  const related = await db.product.findMany({
    where: {
      categoryId: product.categoryId,
      isActive: true,
      id: { not: product.id },
    },
    take: 6,
    orderBy: { soldCount: 'desc' },
    select: {
      id: true, name: true, slug: true, price: true, originalPrice: true,
      imageUrl: true, rating: true, soldCount: true, location: true, viewCount: true,
    },
  })

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'
  const productUrl = `${siteUrl}/produk/${product.slug}`
  const priceNum = Number(product.price)
  const disc = discountPercent(priceNum, product.originalPrice || 0)
  const priceText = product.priceLabel ? product.priceLabel : (priceNum === 0 ? 'Call for Price' : `Rp ${priceNum.toLocaleString('id-ID')}`)

  // FIX: Google REQUIRES image & offers di Product schema
  // Jika data URL → pakai placeholder HTTP URL (Google bisa index)
  // Jika price=0 → pakai price=1 (Call for Price, Google butuh angka)
  const jsonLdImage = product.imageUrl && product.imageUrl.startsWith('http')
    ? [product.imageUrl]
    : [`https://placehold.co/400x400/1e40af/white?text=${encodeURIComponent(product.name.slice(0, 20))}`]

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.seoDescription || product.shortDesc || `${product.name} - ${product.brand || ''} ${product.tipe || ''}`,
    image: jsonLdImage,
    sku: product.id,
    mpn: product.id,
    brand: { '@type': 'Brand', name: product.brand || 'SGM' },
    category: product.category?.name,
    offers: {
      '@type': 'Offer',
      url: productUrl,
      price: product.price > 0 ? product.price : 1,
      priceCurrency: 'IDR',
      availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: {
        '@type': 'Organization',
        name: 'PT. Smart Global Mandiri',
        contactPoint: {
          '@type': 'ContactPoint',
          telephone: '+62-821-2215-4618',
          contactType: 'sales',
          availableLanguage: ['Indonesian'],
        },
      },
    },
    ...(product.reviewCount > 0 ? {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: product.rating,
        reviewCount: product.reviewCount,
      },
    } : {}),
  }

  // Breadcrumb JSON-LD
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Beranda', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: product.category?.name || 'Produk', item: `${siteUrl}/?category=${product.categoryId}` },
      { '@type': 'ListItem', position: 3, name: product.name, item: productUrl },
    ],
  }

  // Increment view count
  db.product.update({
    where: { id: product.id },
    data: { viewCount: { increment: 1 } },
  }).catch(() => {})

  return (
    <>
      {/* JSON-LD Product Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* JSON-LD Breadcrumb Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      {/* JSON.parse(JSON.stringify) — coerce BigInt price → Number (via db.ts BigInt.prototype.toJSON)
          untuk serialisasi prop server→client. Pattern sama dgn 5 page lain (cariruang/otohub/dll).
          Runtime: price jadi Number (≤2^53, cover Rp 10 Triliun). TS: JSON.parse return any → no type error. */}
      <ProductDetailClient product={JSON.parse(JSON.stringify(product))} related={JSON.parse(JSON.stringify(related))} />
    </>
  )
}
