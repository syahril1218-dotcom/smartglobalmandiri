import { db } from '@/lib/db'
import { MarketingClient } from './marketing-client'
import type { Metadata } from 'next'

// force-dynamic: render saat request (hindari query DB saat build)
export const dynamic = 'force-dynamic'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'

export const metadata: Metadata = {
  // absolute: 51 char + suffix template layout ("| PT. Smart Global Mandiri") = 77 → terpotong di Google.
  title: { absolute: 'Kartu Nama Digital Profesional & Gratis — SGM Store' },
  description: 'Kartu Nama Digital profesional & gratis dari SGM Store. Bagikan profil bisnis via link WA, terintegrasi e-commerce, galeri produk, & backlink SEO. Buat sekarang.',
  keywords: ['kartu nama digital', 'kartu nama online', 'digital card', 'kartu bisnis', 'kartu nama gratis', 'vcard'],
  alternates: { canonical: `${SITE_URL}/digital-card` },
  robots: { index: true, follow: true },
  openGraph: {
    title: 'Kartu Nama Digital Profesional & Gratis — SGM Store',
    description: 'Kartu Nama Digital profesional & gratis. Bagikan profil bisnis via link WA, terintegrasi e-commerce, galeri produk, & backlink SEO.',
    type: 'website',
    url: `${SITE_URL}/digital-card`,
    siteName: 'SGM Store',
    locale: 'id_ID',
    images: [{
      url: `${SITE_URL}/og-poster.png?v=21`,
      width: 1200,
      height: 630,
      alt: 'Kartu Nama Digital Profesional & Gratis — SGM Store',
      type: 'image/png',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Kartu Nama Digital Profesional & Gratis — SGM Store',
    description: 'Kartu Nama Digital profesional & gratis. Bagikan profil bisnis via link WA, terintegrasi e-commerce, galeri produk, & backlink SEO.',
    images: [{
      url: `${SITE_URL}/og-poster.png?v=21`,
      alt: 'Kartu Nama Digital Profesional & Gratis — SGM Store',
    }],
  },
  other: {
    'og:image:type': 'image/png',
    'og:image:width': '1200',
    'og:image:height': '630',
    'og:image:alt': 'Kartu Nama Digital Profesional & Gratis — SGM Store',
    'og:site_name': 'SGM Store',
    'og:locale': 'id_ID',
    'twitter:image:alt': 'Kartu Nama Digital Profesional & Gratis — SGM Store',
  },
}

export default async function DigitalCardMarketingPage() {
  const sampleCards = await db.digitalCard.findMany({
    where: { isActive: true },
    take: 8,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      slug: true,
      name: true,
      companyName: true,
      position: true,
      photo: true,
      tagline: true,
      theme: true,
    },
  })

  let landingShortUrl: string | null = null
  try {
    const setting = await db.setting.findUnique({ where: { key: 'landing_short_url' } })
    landingShortUrl = setting?.value || null
  } catch {}

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Kartu Nama Digital',
    provider: {
      '@type': 'Organization',
      name: 'PT. Smart Global Mandiri',
      url: 'https://smartglobalmandiri.com',
    },
    description: 'Kartu nama digital profesional dengan link shareable, terintegrasi WhatsApp, email, e-commerce, dan backlink ke produk.',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'IDR',
      description: 'Konsultasi gratis',
    },
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <MarketingClient
        sampleCards={JSON.parse(JSON.stringify(sampleCards))}
        landingShortUrl={landingShortUrl}
      />
    </>
  )
}
