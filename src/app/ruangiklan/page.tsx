import RuangIklanClient from './ruang-iklan-client'
import { getShowcaseItems } from './showcase-data'
import type { Metadata } from 'next'

export const revalidate = 60
export const dynamic = 'force-dynamic'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'

export const metadata: Metadata = {
  title: 'Ruang Iklan SGM Store — Marketplace Produk',
  description: 'Marketplace Ruang Iklan SGM Store. Temukan produk dari berbagai kategori: Telepon, Nursecall, Reparasi, Rumah, Fashion, Kecantikan, Lain-lain. Pasang iklan gratis.',
  keywords: ['ruang iklan', 'marketplace', 'telepon', 'nursecall', 'reparasi', 'rumah', 'fashion', 'kecantikan', 'pasang iklan gratis'],
  alternates: { canonical: `${SITE_URL}/ruangiklan` },
  robots: { index: true, follow: true },
  openGraph: {
    title: 'Ruang Iklan SGM Store — Marketplace Produk',
    description: 'Marketplace Ruang Iklan: Telepon, Nursecall, Reparasi, Rumah, Fashion, Kecantikan, Lain-lain.',
    type: 'website',
    url: `${SITE_URL}/ruangiklan`,
    siteName: 'SGM Store',
    locale: 'id_ID',
    images: [{ url: `${SITE_URL}/og/ruang-iklan.png?v=2`, width: 1200, height: 630, alt: 'Ruang Iklan SGM Store — Marketplace Produk' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Ruang Iklan SGM Store — Marketplace Produk',
    description: 'Marketplace Ruang Iklan: Telepon, Nursecall, Reparasi, Rumah, Fashion, Kecantikan, Lain-lain.',
    images: [`${SITE_URL}/og/ruang-iklan.png?v=2`],
  },
}

export default async function RuangIklanPage() {
  // items sudah diurutkan per tier di getShowcaseItems(): Premium → Featured → Gratis.
  const items = await getShowcaseItems()

  // JSON-LD: CollectionPage + BreadcrumbList (bantu Google pahami ini halaman index marketplace)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Ruang Iklan SGM Store — Marketplace Produk',
    url: `${SITE_URL}/ruangiklan`,
    description: 'Marketplace Ruang Iklan SGM Store. Temukan produk dari berbagai kategori: Telepon, Nursecall, Reparasi, Rumah, Fashion, Kecantikan, Lain-lain.',
    isPartOf: { '@type': 'WebSite', name: 'SGM Store', url: SITE_URL },
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Ruang Iklan', item: `${SITE_URL}/ruangiklan` },
      ],
    },
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <RuangIklanClient items={items} />
    </>
  )
}
