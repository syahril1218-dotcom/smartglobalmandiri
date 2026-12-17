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
    // === FALLBACK: slug tidak ada di Product (SGM) table → cek IklanProduk (Ruang Iklan / CariRuang / OtoHub).
    // Penyebab umum: Google index URL lama `/produk/[slug]` padahal produk itu sebenarnya iklan seller
    // (table IklanProduk), bukan produk SGM. Contoh: master-nursecall-commax-jns-12-7h4a → slug asli
    // di IklanProduk = master-nurse-call-commax-jns-12-12-channel-original-bergaran.
    //
    // Strategi:
    // 1. Exact match slug di IklanProduk (status approved) → redirect 301 ke /ruangiklan/promo/[slug]
    // 2. Fuzzy match: normalisasi slug (hapus suffix random "-7h4a", lowercase, strip non-alnum)
    //    → cari IklanProduk yg slug-normalized-nya STARTS WITH slug input atau sebaliknya → redirect 301
    // 3. Kalau tetap tidak ketemu → redirect 301 ke /ruangiklan (homepage Ruang Iklan, bukan 404 error)
    //    supaya user tetap mendarat di halaman relevan + Google tidak index page error 200.
    const iklanExact = await db.iklanProduk.findUnique({ where: { slug } }).catch(() => null)
    if (iklanExact && iklanExact.status === 'approved') {
      redirect(`/ruangiklan/promo/${iklanExact.slug}`)
    }

    // Fuzzy: normalisasi slug input + cari IklanProduk yg slug-nya mengandung token unik dari input.
    // Contoh: 'master-nursecall-commax-jns-12-7h4a' → token unik = 'master-nursecall-commax-jns-12'
    // → match IklanProduk.slug yg startsWith 'master-nurse-call-commax-jns-12'.
    const norm = slug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    // Buang suffix random pendek di akhir (4-8 char alfanumerik tanpa makna, mis. -7h4a, -ab12cd)
    const tokens = norm.split('-').filter(Boolean)
    // Ambil 6 token pertama sbg prefix pencarian (cukup spesifik utk nursecall-commax-jns-12)
    const prefix = tokens.slice(0, 6).join('-')
    if (prefix.length >= 8) {
      // Strategi 1: startsWith prefix + contains 4-token gabungan (cepat, index-friendly).
      const candidates = await db.iklanProduk.findMany({
        where: {
          status: 'approved',
          OR: [
            { slug: { startsWith: prefix } },
            { slug: { contains: tokens.slice(0, 4).join('-') } },
          ],
        },
        take: 5,
        orderBy: { approvedAt: 'desc' },
      }).catch(() => [])
      if (candidates.length > 0) {
        const scored = candidates.map(c => {
          const cTokens = c.slug.toLowerCase().replace(/[^a-z0-9]+/g, '-').split('-').filter(Boolean)
          const overlap = tokens.filter(t => cTokens.includes(t)).length
          return { slug: c.slug, score: overlap }
        }).sort((a, b) => b.score - a.score)
        if (scored[0].score >= 3) {
          redirect(`/ruangiklan/promo/${scored[0].slug}`)
        }
      }

      // Strategi 2 (jika strategi 1 gagal — mis. 'nursecall' vs 'nurse-call' beda token):
      // Query IklanProduk yg slug-nya contains token unik individual (commax, jns, jns-12, nursecall,
      // nurse, call). Lalu score overlap token. Ini tangani kasus slug input dipendek/diubah.
      // Token unik = token dgn length >= 3, exclude angka pendek (mis. '12' tetap dipakai sbg pair).
      const uniqueTokens = tokens.filter(t => t.length >= 3 && !/^\d+$/.test(t))
      const tokenPairs: string[] = []
      for (let i = 0; i < tokens.length - 1; i++) {
        const pair = tokens[i] + '-' + tokens[i + 1]
        if (pair.length >= 5) tokenPairs.push(pair)
      }
      const searchTerms = [...uniqueTokens, ...tokenPairs].slice(0, 6)  // batasi utk performance
      if (searchTerms.length > 0) {
        const fuzzyCandidates = await db.iklanProduk.findMany({
          where: {
            status: 'approved',
            OR: searchTerms.map(term => ({ slug: { contains: term } })),
          },
          take: 10,
          orderBy: { approvedAt: 'desc' },
        }).catch(() => [])
        if (fuzzyCandidates.length > 0) {
          const scored = fuzzyCandidates.map(c => {
            const cTokens = c.slug.toLowerCase().replace(/[^a-z0-9]+/g, '-').split('-').filter(Boolean)
            const overlap = tokens.filter(t => cTokens.includes(t)).length
            // Bonus score: cek apakah token input ada sbg substring di token asli (mis. 'nursecall' di 'nurse-call' → 'nurse'+'call' match parsial)
            let subScore = 0
            for (const t of tokens) {
              for (const ct of cTokens) {
                if (ct.includes(t) || t.includes(ct)) { subScore++; break }
              }
            }
            return { slug: c.slug, score: overlap + subScore }
          }).sort((a, b) => b.score - a.score)
          // Threshold lebih tinggi (score >= 4) karena subScore bisa inflate.
          if (scored[0].score >= 4) {
            redirect(`/ruangiklan/promo/${scored[0].slug}`)
          }
        }
      }
    }

    // Kalau tetap tidak ketemu → redirect ke homepage Ruang Iklan (jangan render 200 error page).
    // Ini mencegah Google index page "Produk Tidak Ditemukan" sbg thin content.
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
