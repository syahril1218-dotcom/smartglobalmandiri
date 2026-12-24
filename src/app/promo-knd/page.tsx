import { db } from '@/lib/db'
import { MarketingClient } from '../digital-card/marketing-client'
import type { Metadata } from 'next'

// force-dynamic: render saat request (hindari query DB saat build)
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Kartu Nama Digital — SGM Store',
  description: 'Kartu Nama Digital Profesional',
  // Isi halaman identik dengan /digital-card (komponen MarketingClient sama); URL berbeda hanya agar
  // WhatsApp mengambil poster OG baru. Canonical → /digital-card supaya Google tidak menganggapnya
  // salinan beranda/antara-halaman-promo. Preview WhatsApp TIDAK terpengaruh (WA membaca og:*).
  alternates: { canonical: 'https://smartglobalmandiri.com/digital-card' },
  openGraph: {
    title: 'Kartu Nama Digital — SGM Store',
    description: 'Kartu Nama Digital Profesional',
    type: 'website',
    url: 'https://smartglobalmandiri.com/promo-knd',
    siteName: 'SGM Store',
    locale: 'id_ID',
    images: [{
      url: 'https://smartglobalmandiri.com/og-poster.png?v=21',
      width: 1200,
      height: 630,
      alt: 'Kartu Nama Digital — SGM Store',
      type: 'image/png',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Kartu Nama Digital — SGM Store',
    description: 'Kartu Nama Digital Profesional',
    images: [{
      url: 'https://smartglobalmandiri.com/og-poster.png?v=21',
      alt: 'Kartu Nama Digital — SGM Store',
    }],
  },
  other: {
    'og:image:type': 'image/png',
    'og:image:width': '1200',
    'og:image:height': '630',
    'og:image:alt': 'Kartu Nama Digital — SGM Store',
    'og:site_name': 'SGM Store',
    'og:locale': 'id_ID',
    'twitter:image:alt': 'Kartu Nama Digital — SGM Store',
  },
}

export default async function PromoKNDPage() {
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
    provider: { '@type': 'Organization', name: 'PT. Smart Global Mandiri', url: 'https://smartglobalmandiri.com' },
    description: 'Kartu nama digital profesional dengan link shareable, terintegrasi WhatsApp, email, e-commerce, dan backlink ke produk.',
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
