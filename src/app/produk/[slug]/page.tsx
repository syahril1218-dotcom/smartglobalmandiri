import { db } from '@/lib/db'
import { formatIDR, discountPercent } from '@/lib/format'
import { ProductDetailClient } from './product-detail-client'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'

// force-dynamic: render saat request (hindari query DB saat build — DATABASE_URL belum tentu ada di build env).
// Pattern PERSIS sama dgn /artikel/[slug] (yg sudah work di Vercel): hanya force-dynamic, TANPA
// revalidate/dynamicParams (di Next 16, kombinasi tsb konflik → Next tetap collect page data saat build).
export const dynamic = 'force-dynamic'

/** Generate SEO metadata per product — Google lihat ini saat crawl */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const product = await db.product.findUnique({
    where: { slug },
    include: { category: true },
  })

  if (!product) {
    // noindex: product tidak ada → jangan di-index Google. Page akan redirect 301 ke /ruangiklan/promo/[slug]
    // atau /ruangiklan (lihat fallback di ProductPage). Metadata noindex sbg safety net.
    return {
      title: 'Produk Tidak Ditemukan',
      robots: { index: false, follow: false },
    }
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'
  const productUrl = `${siteUrl}/produk/${product.slug}`
  const priceNum = Number(product.price)
  const disc = discountPercent(priceNum, product.originalPrice || 0)
  // Guard 'null' string (legacy bug String(null)): jangan tampilkan literal "null" sbg harga.
  const lbl = product.priceLabel && String(product.priceLabel).toLowerCase() !== 'null' ? product.priceLabel : null
  const priceText = lbl ? lbl : (priceNum === 0 ? 'Call for Price' : `Rp ${priceNum.toLocaleString('id-ID')}`)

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
    // === FALLBACK: slug tidak ada di Product (SGM) table → cari di marketplace lain.
    // Strategi (urut paling spesifik → paling longgar):
    // 1. Exact match slug di IklanProduk (Ruang Iklan) → redirect ke /ruangiklan/[slug]
    // 2. Exact match slug di Product table dgn siteId cariruang/otohub → redirect ke /cariruang/[slug] atau /otohub/[slug]
    // 3. Fuzzy match di IklanProduk (contains token unik) → redirect ke /ruangiklan/[slug-asli]
    // 4. Fuzzy match di Product table (siteId cariruang/otohub) → redirect ke sub-site
    // 5. Fallback redirect ke /ruangiklan (homepage, bukan 200 error page)
    //
    // Tujuan: Google index URL lama /produk/[slug] → re-crawl → redirect 307 → halaman asli.
    // Tidak ada lagi HTTP 200 dgn body error (thin content penalty).

    // STAGE 1: Exact match di IklanProduk (Ruang Iklan).
    const iklanExact = await db.iklanProduk.findUnique({ where: { slug } })
    if (iklanExact && iklanExact.status === 'approved') {
      redirect(`/ruangiklan/${iklanExact.slug}`)
    }

    // STAGE 2: Exact match di Product table dgn siteId cariruang/otohub (sub-site marketplace).
    const subSiteProduct = await db.product.findFirst({
      where: { slug, siteId: { in: ['cariruang', 'otohub'] }, isActive: true },
    })
    if (subSiteProduct && subSiteProduct.siteId) {
      redirect(`/${subSiteProduct.siteId}/${subSiteProduct.slug}`)
    }

    // STAGE 3: Fuzzy match di IklanProduk — cari slug yg contains token unik dari input.
    const norm = slug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    const tokens = norm.split('-').filter(Boolean)
    const uniqueTokens = tokens.filter(t => t.length >= 3 && !/^\d+$/.test(t))
    const tokenPairs: string[] = []
    for (let i = 0; i < tokens.length - 1; i++) {
      const pair = tokens[i] + '-' + tokens[i + 1]
      if (pair.length >= 5) tokenPairs.push(pair)
    }
    const searchTerms = [...uniqueTokens, ...tokenPairs].slice(0, 8)
    if (searchTerms.length > 0) {
      const fuzzyIklan = await db.iklanProduk.findMany({
        where: {
          status: 'approved',
          OR: searchTerms.map(term => ({ slug: { contains: term } })),
        },
        take: 15,
        orderBy: { updatedAt: 'desc' },
      })
      if (fuzzyIklan.length > 0) {
        const scored = fuzzyIklan.map(c => {
          const cTokens = c.slug.toLowerCase().replace(/[^a-z0-9]+/g, '-').split('-').filter(Boolean)
          const overlap = tokens.filter(t => cTokens.includes(t)).length
          let subScore = 0
          for (const t of tokens) {
            for (const ct of cTokens) {
              if (ct.includes(t) || t.includes(ct)) { subScore++; break }
            }
          }
          return { slug: c.slug, score: overlap * 2 + subScore }
        }).sort((a, b) => b.score - a.score)
        if (scored[0] && scored[0].score >= 6) {
          redirect(`/ruangiklan/${scored[0].slug}`)
        }
      }

      // STAGE 4: Fuzzy match di Product table (siteId cariruang/otohub).
      const fuzzySubSite = await db.product.findMany({
        where: {
          isActive: true,
          siteId: { in: ['cariruang', 'otohub'] },
          OR: searchTerms.map(term => ({ slug: { contains: term } })),
        },
        take: 15,
        orderBy: { updatedAt: 'desc' },
      })
      if (fuzzySubSite.length > 0) {
        const scored = fuzzySubSite.map(c => {
          const cTokens = c.slug.toLowerCase().replace(/[^a-z0-9]+/g, '-').split('-').filter(Boolean)
          const overlap = tokens.filter(t => cTokens.includes(t)).length
          let subScore = 0
          for (const t of tokens) {
            for (const ct of cTokens) {
              if (ct.includes(t) || t.includes(ct)) { subScore++; break }
            }
          }
          return { slug: c.slug, siteId: c.siteId!, score: overlap * 2 + subScore }
        }).sort((a, b) => b.score - a.score)
        if (scored[0] && scored[0].score >= 6) {
          redirect(`/${scored[0].siteId}/${scored[0].slug}`)
        }
      }
    }

    // STAGE 5: Fallback redirect ke homepage Ruang Iklan (jangan render 200 error page).
    redirect('/ruangiklan')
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
  // Guard 'null' string (legacy bug String(null)): jangan tampilkan literal "null" sbg harga.
  const lbl = product.priceLabel && String(product.priceLabel).toLowerCase() !== 'null' ? product.priceLabel : null
  const priceText = lbl ? lbl : (priceNum === 0 ? 'Call for Price' : `Rp ${priceNum.toLocaleString('id-ID')}`)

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
