import { db } from '@/lib/db'
import { MarketingClient } from '../digital-card/marketing-client'
import type { Metadata } from 'next'

export const revalidate = 0
export const dynamic = 'force-dynamic'

// HALAMAN /knd-gratis-promo — URL completely baru + og:title minimal (tidak kosong)
// 
// PENJELASAN LAYOUT WA:
// - og:title KOSONG → WA pakai URL sebagai title → format COMPACT (thumbnail kiri, text kanan)
// - og:title ADA (meski ".") → WA pakai format LARGE (image full-width di atas, text di bawah)
//
// Jadi og:title HARUS ada (minimal ".") untuk dapat format LARGE PREVIEW
export const metadata: Metadata = {
  // Canonical → /digital-card: isi halaman identik (MarketingClient sama), URL berbeda hanya utk cache
  // OG WhatsApp. Tanpa ini halaman mewarisi canonical beranda → Google menganggapnya salinan beranda.
  alternates: { canonical: 'https://smartglobalmandiri.com/digital-card' },
  title: '.',
  description: '.',
  openGraph: {
    title: '.',
    description: '.',
    type: 'website',
    url: 'https://smartglobalmandiri.com/knd-gratis-promo',
    images: [{
      url: 'https://smartglobalmandiri.com/og-knd-card-2026.png?cb=1',
      width: 1200,
      height: 1200,
      alt: '.',
      type: 'image/png',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: '.',
    description: '.',
    images: [{
      url: 'https://smartglobalmandiri.com/og-knd-card-2026.png?cb=1',
      alt: '.',
    }],
  },
  other: {
    'og:image:type': 'image/png',
    'og:image:width': '1200',
    'og:image:height': '1200',
    'og:image:alt': '.',
  },
}

export default async function KNDGratisPromoPage() {
  const sampleCards = await db.digitalCard.findMany({
    where: { isActive: true },
    take: 8,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true, slug: true, name: true, companyName: true,
      position: true, photo: true, tagline: true, theme: true,
    },
  })

  let landingShortUrl: string | null = null
  try {
    const setting = await db.setting.findUnique({ where: { key: 'landing_short_url' } })
    landingShortUrl = setting?.value || null
  } catch {}

  return (
    <MarketingClient
      sampleCards={JSON.parse(JSON.stringify(sampleCards))}
      landingShortUrl={landingShortUrl}
    />
  )
}
