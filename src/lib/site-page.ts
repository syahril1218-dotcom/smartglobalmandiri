/**
 * Server helper untuk route sub-site (CariRuang / OtoHub / Ruang Iklan + site dinamis).
 *
 * - resolveSite(slug): branding dari DB Site row (dinamis, admin bisa edit) → fallback registry sub-sites.ts.
 * - fetchSiteProducts / fetchSiteProduct: query Product where siteId = slug.
 * - siteLandingMetadata / siteProductMetadata: SERP (title absolute, OG, twitter, canonical, icons per-site).
 * - siteLandingJsonLd / siteProductJsonLd: WebSite + Organization + BreadcrumbList + Product schema.
 *
 * SERVER-ONLY (import db). Jangan di-import client component — client pakai type dari sub-sites.ts.
 * Spec Bab 7.5/7.9.
 */
import type { Metadata } from 'next'
import { db } from './db'
import { clipWords, displayTitle, MAX_TITLE, MAX_DESC } from './seo-text'
import { httpImageUrl, productOffers } from './seo-jsonld'
import {
  getSubSite,
  subSiteUrl,
  subSiteItemUrl,
  PUBLIC_BASE_URL,
  type SubSiteTheme,
} from './sub-sites'

/** Branding sub-site ter-resolve: DB row (dinamis) di-merge ke registry statis. */
export interface ResolvedSite extends SubSiteTheme {
  dbId: string | null // id Site row (null = belum di-seed, pakai registry statis)
  isActive: boolean
}

function parseGradient(json: string | null | undefined): [string, string] {
  if (!json) return ['#1e3a8a', '#1e3a8a']
  try {
    const arr = JSON.parse(json)
    if (Array.isArray(arr) && arr.length >= 2) return [String(arr[0]), String(arr[1])]
  } catch {}
  return ['#1e3a8a', '#1e3a8a']
}

/** Resolve branding sub-site: cek DB dulu, fallback registry statis. null kalau slug tidak dikenal. */
export async function resolveSite(slug: string): Promise<ResolvedSite | null> {
  const reg = getSubSite(slug)
  try {
    const row = await db.site.findUnique({ where: { slug } })
    if (row) {
      return {
        slug: row.slug,
        name: row.name,
        siteNameSERP: row.siteNameSERP || `${row.name} | Smart Global Mandiri`,
        alternateName: row.alternateName || reg?.alternateName,
        tagline: row.tagline || reg?.tagline || `${row.name} — Smart Global Mandiri`,
        greeting: row.greeting || reg?.greeting || `Halo ${row.name}`,
        path: reg?.path || `/${row.slug}`,
        favicon: row.favicon || reg?.favicon || `/favicons/${row.slug}.svg`,
        ogImage: row.ogImage || reg?.ogImage || `/og/${row.slug}.png`,
        monogram: row.monogram || reg?.monogram || row.name.charAt(0).toUpperCase(),
        gradient: parseGradient(row.gradient) as [string, string],
        gradientClass: row.gradientClass || reg?.gradientClass || 'from-blue-600 to-blue-900',
        category: row.category || reg?.category || 'general',
        dbId: row.id,
        isActive: row.isActive,
      }
    }
  } catch {
    // DB error / belum migrate → fallback registry
  }
  if (reg) return { ...reg, dbId: null, isActive: true }
  return null
}

/** Produk list untuk landing sub-site (siteId = slug, isActive). */
export async function fetchSiteProducts(slug: string, limit = 24) {
  return db.product.findMany({
    where: { siteId: slug, isActive: true },
    orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
    take: limit,
    select: {
      id: true,
      name: true,
      slug: true,
      shortDesc: true,
      price: true,
      priceMin: true,
      priceMax: true,
      priceLabel: true,
      originalPrice: true,
      imageUrl: true,
      location: true,
      isFeatured: true,
      isPremium: true,
      rating: true,
      soldCount: true,
      viewCount: true,
      cpNama: true,
      cpWhatsapp: true,
      cpToko: true,
      category: { select: { name: true } },
    },
  })
}

/** Detail produk sub-site (slug + siteId). */
export async function fetchSiteProduct(siteSlug: string, slug: string) {
  return db.product.findFirst({
    where: { slug, siteId: siteSlug, isActive: true },
    include: {
      category: { select: { id: true, name: true, slug: true } },
    },
  })
}

/** SERP metadata landing sub-site (title absolute — bypass template root layout). */
export function siteLandingMetadata(site: ResolvedSite): Metadata {
  const url = subSiteUrl(site.slug)
  const ogImg = `${PUBLIC_BASE_URL}${site.ogImage}`
  return {
    title: { absolute: site.siteNameSERP },
    description: site.tagline,
    keywords: [site.name, site.category, 'marketplace', 'smart global mandiri', site.slug],
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      title: site.siteNameSERP,
      description: site.tagline,
      type: 'website',
      url,
      siteName: site.name,
      locale: 'id_ID',
      images: [{ url: ogImg, width: 1200, height: 630, alt: site.name }],
    },
    twitter: {
      card: 'summary_large_image',
      title: site.siteNameSERP,
      description: site.tagline,
      images: [ogImg],
    },
    icons: { icon: site.favicon, shortcut: site.favicon, apple: site.favicon },
  }
}

/** SERP metadata detail produk sub-site. */
export function siteProductMetadata(
  site: ResolvedSite,
  p: {
    name: string
    slug: string
    shortDesc?: string | null
    seoTitle?: string | null
    seoDescription?: string | null
    imageUrl?: string | null
  },
): Metadata {
  const url = subSiteItemUrl(site.slug, p.slug)
  // seoTitle tersimpan bisa terpotong di tengah kata (generator lama slice(0,60)) → dibersihkan,
  // lalu dipotong 60 char di batas kata. Tanpa suffix template layout (title absolute).
  const title = clipWords(displayTitle(p.seoTitle, p.name), MAX_TITLE) || `${p.name} — ${site.name}`
  const desc = clipWords(p.seoDescription || p.shortDesc || site.tagline, MAX_DESC)
  const img = httpImageUrl(p.imageUrl) || `${PUBLIC_BASE_URL}${site.ogImage}`
  return {
    title: { absolute: title },
    description: desc,
    alternates: { canonical: url },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
    openGraph: {
      title,
      description: desc,
      type: 'article',
      url,
      siteName: site.name,
      locale: 'id_ID',
      images: [{ url: img, width: 1200, height: 630, alt: p.name }],
    },
    twitter: { card: 'summary_large_image', title, description: desc, images: [img] },
    icons: { icon: site.favicon, shortcut: site.favicon, apple: site.favicon },
  }
}

/** viewport theme-color per-site (Next 14+: pakai `viewport` export, bukan metadata.themeColor). */
export function siteViewport(site: ResolvedSite) {
  return { themeColor: site.gradient[0] }
}

/** JSON-LD WebSite + Organization + BreadcrumbList untuk landing sub-site. */
export function siteLandingJsonLd(site: ResolvedSite) {
  const url = subSiteUrl(site.slug)
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: site.siteNameSERP,
      alternateName: site.alternateName,
      url,
      description: site.tagline,
      isPartOf: { '@type': 'WebSite', name: 'PT. Smart Global Mandiri', url: PUBLIC_BASE_URL },
      publisher: { '@type': 'Organization', name: 'PT. Smart Global Mandiri', url: PUBLIC_BASE_URL },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: site.name,
      alternateName: site.siteNameSERP,
      url: subSiteUrl(site.slug),
      logo: `${PUBLIC_BASE_URL}${site.ogImage}`,
      image: `${PUBLIC_BASE_URL}${site.ogImage}`,
      parentOrganization: { '@type': 'Organization', name: 'PT. Smart Global Mandiri', url: PUBLIC_BASE_URL },
      sameAs: ['https://wa.me/6282122154618'],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Beranda', item: PUBLIC_BASE_URL },
        { '@type': 'ListItem', position: 2, name: site.name, item: url },
      ],
    },
  ]
}

/** JSON-LD Product + BreadcrumbList untuk detail produk sub-site.
 *  Penawaran (offers) jujur: label harga → PriceSpecification, rentang → AggregateOffer, harga 0 tanpa
 *  label → "Call for Price" (bukan price: 0). Gambar hanya URL http(s) valid. */
export function siteProductJsonLd(
  site: ResolvedSite,
  p: {
    name: string
    slug: string
    shortDesc?: string | null
    description?: string | null
    price: number | bigint
    priceMin?: number | bigint | null
    priceMax?: number | bigint | null
    priceLabel?: string | null
    imageUrl?: string | null
    stock?: number | null
  },
) {
  const url = subSiteItemUrl(site.slug, p.slug)
  const offers = productOffers({
    price: p.price,
    priceMin: p.priceMin,
    priceMax: p.priceMax,
    priceLabel: p.priceLabel,
    url,
    inStock: (p.stock ?? 1) > 0,
    sellerName: site.name,
    range: true,
  })
  const image = httpImageUrl(p.imageUrl)
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: p.name,
      description: p.shortDesc || p.description || site.tagline,
      image: image ? [image] : undefined,
      url,
      offers,
      brand: { '@type': 'Brand', name: site.name },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: site.name,
      alternateName: site.siteNameSERP,
      url: subSiteUrl(site.slug),
      logo: `${PUBLIC_BASE_URL}${site.ogImage}`,
      image: `${PUBLIC_BASE_URL}${site.ogImage}`,
      parentOrganization: { '@type': 'Organization', name: 'PT. Smart Global Mandiri', url: PUBLIC_BASE_URL },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Beranda', item: PUBLIC_BASE_URL },
        { '@type': 'ListItem', position: 2, name: site.name, item: subSiteUrl(site.slug) },
        { '@type': 'ListItem', position: 3, name: p.name, item: url },
      ],
    },
  ]
}
