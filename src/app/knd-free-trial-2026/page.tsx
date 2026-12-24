import { db } from '@/lib/db'
import { MarketingClient } from '../digital-card/marketing-client'
import type { Metadata } from 'next'

export const revalidate = 0
export const dynamic = 'force-dynamic'

// HALAMAN /knd-free-trial-2026 — URL completely baru yang WhatsApp belum pernah cache
// og:title & og:description BENAR-BENAR KOSONG → WA tampilkan poster sebagai LARGE FULL-WIDTH preview
// Tidak ada text title/description yang menghalangi poster
export const metadata: Metadata = {
  // Canonical → /digital-card: isi halaman identik (MarketingClient sama), URL berbeda hanya utk cache
  // OG WhatsApp. Tanpa ini halaman mewarisi canonical beranda → Google menganggapnya salinan beranda.
  // WA tetap membaca og:* di bawah (judul/deskripsi kosong = pilihan utk preview LARGE).
  alternates: { canonical: 'https://smartglobalmandiri.com/digital-card' },
  title: ' ',
  description: ' ',
  openGraph: {
    title: ' ',
    description: ' ',
    type: 'website',
    url: 'https://smartglobalmandiri.com/knd-free-trial-2026',
    images: [{
      url: 'https://smartglobalmandiri.com/og-poster-square.png',
      width: 1200,
      height: 1200,
      alt: ' ',
      type: 'image/png',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: ' ',
    description: ' ',
    images: [{
      url: 'https://smartglobalmandiri.com/og-poster-square.png',
      alt: ' ',
    }],
  },
  other: {
    'og:image:type': 'image/png',
    'og:image:width': '1200',
    'og:image:height': '1200',
    'og:image:alt': ' ',
  },
}

export default async function KNDFreeTrial2026Page() {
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
    description: 'Kartu nama digital profesional dengan link shareable.',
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
