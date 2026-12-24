import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { resolveSite } from '@/lib/site-page'
import { PasangIklanForm } from '@/components/site/pasang-iklan-form'
import { SUB_SITES } from '@/lib/sub-sites'

export const dynamic = 'force-dynamic'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'

export async function generateMetadata(): Promise<Metadata> {
  const site = await resolveSite('otohub')
  if (!site) return { title: 'Pasang Iklan — OtoHub' }
  const siteName = 'OtoHub'
  return {
    // absolute: tanpa suffix template layout (judul + "| PT. Smart Global Mandiri" > 60 char → terpotong).
    title: { absolute: `Pasang Iklan Kendaraan GRATIS — ${siteName} | SGM` },
    description: `Pasang iklan kendaraan (mobil, motor, sparepart) GRATIS di ${siteName}. Isi form 5 menit → tayang setelah approve. WA langsung ke penjual, SEO optimal.`,
    keywords: ['pasang iklan mobil gratis', 'jual motor', 'pasang iklan otohub', 'marketplace otomotif', 'smart global mandiri'],
    alternates: { canonical: `${SITE_URL}/otohub/pasang-iklan` },
    robots: { index: true, follow: true },
    openGraph: {
      title: `Pasang Iklan Kendaraan GRATIS — ${siteName}`,
      description: `Pasang iklan kendaraan GRATIS di ${siteName}. WA langsung ke penjual, SEO optimal.`,
      type: 'website',
      url: `${SITE_URL}/otohub/pasang-iklan`,
      siteName: siteName,
      locale: 'id_ID',
      images: [{ url: `${SITE_URL}/og/otohub.png?v=3`, width: 1200, height: 630, alt: `Pasang Iklan Kendaraan — ${siteName}` }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `Pasang Iklan Kendaraan GRATIS — ${siteName}`,
      description: `Pasang iklan kendaraan GRATIS di ${siteName}. WA langsung ke penjual.`,
      images: [`${SITE_URL}/og/otohub.png?v=3`],
    },
  }
}

export default async function OtoHubPasangIklanPage() {
  const site = await resolveSite('otohub')
  if (!site || !site.isActive) notFound()

  const theme = SUB_SITES.otohub
  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'OtoHub',
    alternateName: 'OtoHub SGM',
    url: `${SITE_URL}/otohub`,
    logo: `${SITE_URL}/og/otohub.png`,
    description: 'Marketplace otomotif Smart Global Mandiri — pasang iklan mobil, motor, sparepart gratis.',
    parentOrganization: { '@type': 'Organization', name: 'PT. Smart Global Mandiri', url: SITE_URL },
  }
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'OtoHub', item: `${SITE_URL}/otohub` },
      { '@type': 'ListItem', position: 3, name: 'Pasang Iklan', item: `${SITE_URL}/otohub/pasang-iklan` },
    ],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <PasangIklanForm site={theme} />
    </>
  )
}
