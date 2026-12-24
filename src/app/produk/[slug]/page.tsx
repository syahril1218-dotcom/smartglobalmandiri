import { db } from '@/lib/db'
import { formatIDR, discountPercent } from '@/lib/format'
import { ProductDetailClient } from './product-detail-client'
import { permanentRedirect, redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { clientKeywordsList, clipWords, displayH1, displayTitle } from '@/lib/seo-text'
import { httpImageUrl, productOffers } from '@/lib/seo-jsonld'
import { getSubSite } from '@/lib/sub-sites'
import { bumpViewCountSafe } from '@/lib/view-count'

// force-dynamic: render saat request (hindari query DB saat build — DATABASE_URL belum tentu ada di build env).
// Pattern PERSIS sama dgn /artikel/[slug] (yg sudah work di Vercel): hanya force-dynamic, TANPA
// revalidate/dynamicParams (di Next 16, kombinasi tsb konflik → Next tetap collect page data saat build).
export const dynamic = 'force-dynamic'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'

/** SiteId produk yg punya halaman detail sendiri (/{siteId}/{slug}) → /produk/{slug} diteruskan ke sana.
 *  'ruangiklan' BUKAN: /ruangiklan/[slug] adalah halaman Iklan Seller (tabel IklanProduk), bukan produk —
 *  produk dgn siteId itu tetap dilayani di /produk/{slug}. (Live 24 Des 2026: 33 produk SGM, 9 cariruang,
 *  6 otohub.) Tanpa cek ini redirect bisa menuju 404. */
function productSubSiteOf(product: { siteId: string | null }): string | null {
  const id = product.siteId
  return id && id !== 'ruangiklan' && getSubSite(id) ? id : null
}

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

  // Produk sub-site (CariRuang/OtoHub/dinamis) juga ketemu lewat /produk/{slug} → halaman kembar dgn
  // /{siteId}/{slug}. Halaman ini diberi redirect permanen (lihat ProductPage); sebagai safety net
  // metadata tidak di-index dan canonical-nya menunjuk ke URL sub-site. Bukti live 24 Des 2026:
  // /produk/rumah-tropis-… dan /cariruang/rumah-tropis-… sama-sama 200 dgn canonical masing-masing sendiri.
  const subSite = productSubSiteOf(product)
  if (subSite) {
    return {
      title: { absolute: displayTitle(product.seoTitle, product.name) },
      description: clipWords(product.seoDescription || product.shortDesc || product.name, 160),
      alternates: { canonical: `${SITE_URL}/${subSite}/${product.slug}` },
      robots: { index: false, follow: true },
    }
  }

  const productUrl = `${SITE_URL}/produk/${product.slug}`
  const priceNum = Number(product.price)
  const disc = discountPercent(priceNum, product.originalPrice || 0)
  // Guard 'null' string (legacy bug String(null)): jangan tampilkan literal "null" sbg harga.
  const lbl = product.priceLabel && String(product.priceLabel).toLowerCase() !== 'null' ? product.priceLabel : null
  const priceText = lbl ? lbl : (priceNum === 0 ? 'Call for Price' : `Rp ${priceNum.toLocaleString('id-ID')}`)

  // Judul JUJUR: (1) absolute — tanpa itu root layout menambah " | PT. Smart Global Mandiri" → judul 60
  // karakter jadi 86, Google memotongnya sendiri; (2) displayTitle membuang sisa template yg terpotong
  // di tengah kata (data lama disimpan mentah 60 karakter).
  const title = displayTitle(product.seoTitle, product.name)
  const description = clipWords(
    product.seoDescription || product.shortDesc || `${product.name} - ${product.brand || ''} ${product.tipe || ''}. Harga ${priceText}. Beli sekarang di SGM Store!`,
    160,
  )

  // FIX: Jangan pakai data URL untuk og:image dan twitter:image
  // Google tidak bisa index data URL → GSC error
  const httpImageUrlSafe = httpImageUrl(product.imageUrl)

  return {
    title: { absolute: title },
    description,
    keywords: product.keywords?.split(',').map(k => k.trim()) || [],
    alternates: { canonical: productUrl },
    openGraph: {
      title,
      description,
      url: productUrl,
      siteName: 'PT. Smart Global Mandiri (SGM)',
      images: httpImageUrlSafe ? [{ url: httpImageUrlSafe, width: 600, height: 600, alt: product.name }] : [],
      type: 'website',
      locale: 'id_ID',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: httpImageUrlSafe ? [httpImageUrlSafe] : [],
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

  // Produk sub-site punya URL resmi di /{siteId}/{slug} (sitemap + canonical ada di sana). URL
  // /produk/{slug} utk produk ini adalah halaman kembar: sebelumnya ikut ter-render 200 dgn canonical
  // sendiri → 2 URL bersaing dgn isi sama, Google memilih sendiri salah satunya (yg kalah "hilang"
  // dari hasil pencarian). Redirect permanen (308) → sinyal semua terkumpul di satu URL.
  if (productSubSiteOf(product)) permanentRedirect(`/${product.siteId}/${product.slug}`)

  // "Produk lainnya" hanya sesama produk SGM (link tetap ke /produk/{slug} — bukan ke sub-site).
  const related = await db.product.findMany({
    where: {
      categoryId: product.categoryId,
      isActive: true,
      siteId: null,
      id: { not: product.id },
    },
    take: 6,
    orderBy: { soldCount: 'desc' },
    select: {
      id: true, name: true, slug: true, price: true, originalPrice: true,
      imageUrl: true, rating: true, soldCount: true, location: true, viewCount: true,
    },
  })

  const siteUrl = SITE_URL
  const productUrl = `${siteUrl}/produk/${product.slug}`
  const priceNum = Number(product.price)
  const disc = discountPercent(priceNum, product.originalPrice || 0)
  // Guard 'null' string (legacy bug String(null)): jangan tampilkan literal "null" sbg harga.
  const lbl = product.priceLabel && String(product.priceLabel).toLowerCase() !== 'null' ? product.priceLabel : null
  const priceText = lbl ? lbl : (priceNum === 0 ? 'Call for Price' : `Rp ${priceNum.toLocaleString('id-ID')}`)

  // Gambar utk structured data: hanya URL http(s) nyata. Sebelumnya data URL diganti placeholder
  // placehold.co — gambar itu bukan produknya. Tanpa gambar nyata, `image` tidak ditulis.
  const jsonLdImage = [httpImageUrl(product.imageUrl)].filter((u): u is string => !!u)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.seoDescription || product.shortDesc || `${product.name} - ${product.brand || ''} ${product.tipe || ''}`,
    ...(jsonLdImage.length > 0 ? { image: jsonLdImage } : {}),
    sku: product.id,
    mpn: product.id,
    brand: { '@type': 'Brand', name: product.brand || 'SGM' },
    category: product.category?.name,
    // HARUS sama dgn harga yg terlihat: label ("Konsultasikan") atau angka > 0 atau tanpa angka.
    // Dulu: `price: 1` saat harga 0 → harga palsu (tidak tampil di halaman).
    offers: productOffers({
      price: product.price,
      priceLabel: lbl,
      url: productUrl,
      inStock: product.stock > 0,
      sellerName: 'PT. Smart Global Mandiri',
    }),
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

  // Increment view count — tanpa mengubah updatedAt (lastmod sitemap hanya berubah saat isi berubah)
  bumpViewCountSafe('Product', product.id)

  // Kolom keyword bisa ratusan KB (generator membuat 5000 keyword). Browser hanya membutuhkan
  // seoKeywordsList kalau blok "Keywords Terkait" memang ditampilkan (dan cukup 24 keyword pertama);
  // keywords & seoKeywords tidak dibaca client sama sekali. Bukti live 24 Des 2026: HTML halaman
  // produk ±200 KB karena ini.
  const { seoKeywordsList, seoKeywords, keywords, ...lean } = product as any
  const clientProduct = {
    ...lean,
    seoKeywordsList: clientKeywordsList(seoKeywordsList, product.seoKeywordsVisible),
  }
  // H1: buang sisa template yg terpotong di tengah kata (data lama disimpan mentah 70 karakter).
  clientProduct.seoH1 = displayH1(product.seoH1, product.name)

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
      <ProductDetailClient product={JSON.parse(JSON.stringify(clientProduct))} related={JSON.parse(JSON.stringify(related))} />
    </>
  )
}
