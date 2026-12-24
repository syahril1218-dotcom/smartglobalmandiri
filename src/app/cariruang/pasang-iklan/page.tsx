import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { resolveSite } from '@/lib/site-page'
import { PasangIklanForm } from '@/components/site/pasang-iklan-form'
import { SUB_SITES } from '@/lib/sub-sites'

export const dynamic = 'force-dynamic'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'

export async function generateMetadata(): Promise<Metadata> {
  const site = await resolveSite('cariruang')
  if (!site) return { title: 'Pasang Iklan — CariRuang' }
  const siteName = 'CariRuang'
  return {
    // absolute: tanpa suffix template layout (judul + "| PT. Smart Global Mandiri" > 60 char → terpotong).
    title: { absolute: `Pasang Iklan Properti GRATIS — ${siteName} | SGM` },
    description: `Pasang iklan properti (rumah, tanah, ruko) GRATIS di ${siteName}. Isi form 5 menit → tayang setelah approve. WA langsung ke pemilik/agen, SEO optimal.`,
    keywords: ['pasang iklan properti gratis', 'jual rumah', 'jual tanah', 'pasang iklan cariruang', 'marketplace properti', 'smart global mandiri'],
    alternates: { canonical: `${SITE_URL}/cariruang/pasang-iklan` },
    robots: { index: true, follow: true },
    openGraph: {
      title: `Pasang Iklan Properti GRATIS — ${siteName}`,
      description: `Pasang iklan properti GRATIS di ${siteName}. WA langsung ke penjual, SEO optimal.`,
      type: 'website',
      url: `${SITE_URL}/cariruang/pasang-iklan`,
      siteName: siteName,
      locale: 'id_ID',
      images: [{ url: `${SITE_URL}/og/cariruang.png?v=3`, width: 1200, height: 630, alt: `Pasang Iklan Properti — ${siteName}` }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `Pasang Iklan Properti GRATIS — ${siteName}`,
      description: `Pasang iklan properti GRATIS di ${siteName}. WA langsung ke penjual.`,
      images: [`${SITE_URL}/og/cariruang.png?v=3`],
    },
  }
}

export default async function CariRuangPasangIklanPage() {
  const site = await resolveSite('cariruang')
  if (!site || !site.isActive) notFound()

  const theme = SUB_SITES.cariruang
  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'CariRuang',
    alternateName: 'CariRuang SGM',
    url: `${SITE_URL}/cariruang`,
    logo: `${SITE_URL}/og/cariruang.png`,
    description: 'Marketplace properti Smart Global Mandiri — pasang iklan rumah, tanah, ruko gratis.',
    parentOrganization: { '@type': 'Organization', name: 'PT. Smart Global Mandiri', url: SITE_URL },
  }
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'CariRuang', item: `${SITE_URL}/cariruang` },
      { '@type': 'ListItem', position: 3, name: 'Pasang Iklan', item: `${SITE_URL}/cariruang/pasang-iklan` },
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
