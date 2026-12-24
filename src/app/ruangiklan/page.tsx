import RuangIklanClient from './ruang-iklan-client'
import { getShowcaseItems, getRuangIklanCategories } from './showcase-data'
import type { Metadata } from 'next'

export const revalidate = 60
export const dynamic = 'force-dynamic'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'

export const metadata: Metadata = {
  // absolute: 40 char + suffix template layout ("| PT. Smart Global Mandiri") = 66 → terpotong di Google.
  title: { absolute: 'Ruang Iklan SGM Store — Marketplace Produk' },
  description: 'Marketplace Ruang Iklan SGM Store. Temukan produk dari berbagai kategori: Telepon, Nursecall, Reparasi, Rumah, Fashion, Kecantikan, Lain-lain. Pasang iklan gratis.',
  keywords: ['ruang iklan', 'marketplace', 'telepon', 'nursecall', 'reparasi', 'rumah', 'fashion', 'kecantikan', 'pasang iklan gratis'],
  alternates: { canonical: `${SITE_URL}/ruangiklan` },
  robots: { index: true, follow: true },
  openGraph: {
    title: 'Ruang Iklan SGM Store — Marketplace Produk',
    description: 'Marketplace Ruang Iklan: Telepon, Nursecall, Reparasi, Rumah, Fashion, Kecantikan, Lain-lain.',
    type: 'website',
    url: `${SITE_URL}/ruangiklan`,
    siteName: 'Ruang Iklan',
    locale: 'id_ID',
    images: [{ url: `${SITE_URL}/og/ruangiklan.png?v=3`, width: 1200, height: 630, alt: 'Ruang Iklan — Marketplace Pasang Iklan SGM Store' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Ruang Iklan SGM Store — Marketplace Produk',
    description: 'Marketplace Ruang Iklan: Telepon, Nursecall, Reparasi, Rumah, Fashion, Kecantikan, Lain-lain.',
    images: [`${SITE_URL}/og/ruangiklan.png?v=3`],
  },
}

export default async function RuangIklanPage() {
  // items sudah diurutkan per tier di getShowcaseItems(): Premium → Featured → Gratis.
  const [items, categories] = await Promise.all([
    getShowcaseItems(),
    getRuangIklanCategories(),  // dynamic categories (siteId='ruangiklan') — sync dgn dashboard admin
  ])

  // JSON-LD: CollectionPage + BreadcrumbList (bantu Google pahami ini halaman index marketplace)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Ruang Iklan SGM Store — Marketplace Produk',
    url: `${SITE_URL}/ruangiklan`,
    description: 'Marketplace Ruang Iklan SGM Store. Temukan produk dari berbagai kategori: Telepon, Nursecall, Reparasi, Rumah, Fashion, Kecantikan, Lain-lain.',
    isPartOf: { '@type': 'WebSite', name: 'Ruang Iklan', url: `${SITE_URL}/ruangiklan` },
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Ruang Iklan', item: `${SITE_URL}/ruangiklan` },
      ],
    },
  }

  // JSON-LD: Organization per-site (Ruang Iklan) — supaya Google menampilkan nama +
  // logo "Ruang Iklan" (bukan SGM) untuk halaman /ruangiklan + produk di dalamnya.
  // Pola sama dengan CariRuang/OtoHub (siteLandingJsonLd). parentOrganization tetap SGM.
  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Ruang Iklan',
    alternateName: 'Ruang Iklan SGM',
    url: `${SITE_URL}/ruangiklan`,
    logo: `${SITE_URL}/og/ruangiklan.png`,
    image: `${SITE_URL}/og/ruangiklan.png`,
    description: 'Marketplace Ruang Iklan SGM Store — pasang iklan produk gratis, terhubung Shopee, Tokopedia, TikTok Shop.',
    parentOrganization: { '@type': 'Organization', name: 'PT. Smart Global Mandiri', url: SITE_URL },
  }

  // JSON-LD: WebSite per-site — site name "Ruang Iklan" di Google SERP (bukan SGM Store).
  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Ruang Iklan | Smart Global Mandiri',
    alternateName: 'Ruang Iklan SGM',
    url: `${SITE_URL}/ruangiklan`,
    publisher: { '@type': 'Organization', name: 'Ruang Iklan', url: `${SITE_URL}/ruangiklan` },
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }} />
      <RuangIklanClient items={items} categories={categories} />
    </>
  )
}
