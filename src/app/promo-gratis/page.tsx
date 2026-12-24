import { db } from '@/lib/db'
import { MarketingClient } from '../digital-card/marketing-client'
import type { Metadata } from 'next'

// force-dynamic: render saat request (hindari query DB saat build)
export const dynamic = 'force-dynamic'

// HALAMAN /promo-gratis — URL fresh supaya WhatsApp fetch OG image baru
// og:title & og:description KOSONG → WA tampilkan poster sebagai LARGE FULL-WIDTH preview
// (bukan thumbnail kecil di samping text)
export const metadata: Metadata = {
  // Canonical → /digital-card: isi halaman identik (MarketingClient sama), URL berbeda hanya utk cache
  // OG WhatsApp. Tanpa ini halaman mewarisi canonical beranda → Google menganggapnya salinan beranda.
  alternates: { canonical: 'https://smartglobalmandiri.com/digital-card' },
  title: ' ',
  description: ' ',
  openGraph: {
    title: ' ',
    description: ' ',
    type: 'website',
    url: 'https://smartglobalmandiri.com/promo-gratis',
    siteName: ' ',
    locale: 'id_ID',
    images: [{
      url: 'https://smartglobalmandiri.com/og-poster-square.png',
      width: 1200,
      height: 1200,
      alt: 'Kartu Nama Digital',
      type: 'image/png',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: ' ',
    description: ' ',
    images: [{
      url: 'https://smartglobalmandiri.com/og-poster-square.png',
      alt: 'Kartu Nama Digital',
    }],
  },
  other: {
    'og:image:type': 'image/png',
    'og:image:width': '1200',
    'og:image:height': '1200',
    'og:image:alt': 'Kartu Nama Digital',
    'og:site_name': ' ',
    'og:locale': 'id_ID',
    'twitter:image:alt': 'Kartu Nama Digital',
  },
}

export default async function PromoGratisPage() {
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
