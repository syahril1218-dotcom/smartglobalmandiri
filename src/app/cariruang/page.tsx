import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import {
  resolveSite,
  fetchSiteProducts,
  siteLandingMetadata,
  siteLandingJsonLd,
} from '@/lib/site-page'
import { SiteLandingClient } from '@/components/site/site-landing-client'

export const dynamic = 'force-dynamic'

export const viewport: Viewport = {
  themeColor: '#0f766e', // CariRuang teal (gradient[0] dari sub-sites.ts registry)
}

export async function generateMetadata(): Promise<Metadata> {
  const site = await resolveSite('cariruang')
  if (!site) return { title: 'CariRuang' }
  return siteLandingMetadata(site)
}

export default async function CariRuangPage() {
  const site = await resolveSite('cariruang')
  if (!site || !site.isActive) notFound()

  const products = await fetchSiteProducts('cariruang')
  const jsonLd = siteLandingJsonLd(site)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SiteLandingClient site={site} products={JSON.parse(JSON.stringify(products))} />
    </>
  )
}
