import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import { db } from '@/lib/db'
import {
  resolveSite,
  fetchSiteProduct,
  siteProductMetadata,
  siteProductJsonLd,
} from '@/lib/site-page'
import { getSubSite } from '@/lib/sub-sites'
import { SiteProductDetailClient } from '@/components/site/site-product-detail-client'

export const dynamic = 'force-dynamic'
export const dynamicParams = true

// NOTE: Route ini dulunya [siteSlug]/[slug] — direname ke [slug]/[itemSlug] supaya
// tidak konflik dengan [slug]/page.tsx (shortlink kartu nama) di level root.
// Next.js melarang 2 dynamic segment beda nama di level yang sama (error 500 runtime).
// URL /<site>/<produk> TIDAK berubah — cuma nama param internal.
type Params = { slug: string; itemSlug: string }

/** theme-color per-site (dari registry statis — tidak butuh DB). */
export async function generateViewport({
  params,
}: {
  params: Promise<Params>
}): Promise<Viewport> {
  const { slug } = await params
  const reg = getSubSite(slug)
  return { themeColor: reg?.gradient[0] ?? '#1e3a8a' }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>
}): Promise<Metadata> {
  const { slug, itemSlug } = await params
  if (!getSubSite(slug)) {
    return { title: 'Produk tidak ditemukan', robots: { index: false, follow: false } }
  }
  const site = await resolveSite(slug)
  if (!site) return { title: 'Produk tidak ditemukan', robots: { index: false, follow: false } }
  const p = await fetchSiteProduct(slug, itemSlug)
  if (!p) return { title: 'Produk tidak ditemukan', robots: { index: false, follow: false } }
  return siteProductMetadata(site, p)
}

export default async function SiteProductPage({
  params,
}: {
  params: Promise<Params>
}) {
  const { slug, itemSlug } = await params
  if (!getSubSite(slug)) notFound()

  const site = await resolveSite(slug)
  if (!site || !site.isActive) notFound()

  const p = await fetchSiteProduct(slug, itemSlug)
  if (!p) notFound()

  try {
    await db.product.update({
      where: { id: p.id },
      data: { viewCount: { increment: 1 } },
    })
  } catch (e) {
    console.error('Site product view track error:', e)
  }

  const jsonLd = siteProductJsonLd(site, p)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SiteProductDetailClient site={site} product={JSON.parse(JSON.stringify(p))} />
    </>
  )
}
