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

type Params = { siteSlug: string; slug: string }

/** theme-color per-site (dari registry statis — tidak butuh DB). */
export async function generateViewport({
  params,
}: {
  params: Promise<Params>
}): Promise<Viewport> {
  const { siteSlug } = await params
  const reg = getSubSite(siteSlug)
  return { themeColor: reg?.gradient[0] ?? '#1e3a8a' }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>
}): Promise<Metadata> {
  const { siteSlug, slug } = await params
  // Slug bukan sub-site terdaftar → tidak index (bukan rute ini tangannya, tapi guard).
  if (!getSubSite(siteSlug)) {
    return { title: 'Produk tidak ditemukan', robots: { index: false, follow: false } }
  }
  const site = await resolveSite(siteSlug)
  if (!site) return { title: 'Produk tidak ditemukan', robots: { index: false, follow: false } }
  const p = await fetchSiteProduct(siteSlug, slug)
  if (!p) return { title: 'Produk tidak ditemukan', robots: { index: false, follow: false } }
  return siteProductMetadata(site, p)
}

export default async function SiteProductPage({
  params,
}: {
  params: Promise<Params>
}) {
  const { siteSlug, slug } = await params
  if (!getSubSite(siteSlug)) notFound()

  const site = await resolveSite(siteSlug)
  if (!site || !site.isActive) notFound()

  const p = await fetchSiteProduct(siteSlug, slug)
  if (!p) notFound()

  // Server-side view tracking (terhitung meski JS off — in-app browser WA/Telegram/crawler)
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
