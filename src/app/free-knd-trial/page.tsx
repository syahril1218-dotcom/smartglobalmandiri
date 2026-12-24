import { db } from '@/lib/db'
import { MarketingClient } from '../digital-card/marketing-client'
import type { Metadata } from 'next'

export const revalidate = 0
export const dynamic = 'force-dynamic'

// HALAMAN /free-knd-trial — URL completely baru + metadata SUPER CLEAN (no duplicates)
// LANDSCAPE 1200x630 → WA LARGE PREVIEW format
// Image URL: clean, no query params, no cache buster
export const metadata: Metadata = {
  title: { absolute: 'GRATIS Trial 1 Bulan - Kartu Nama Digital SGM Store' },
  description: 'Kartu Nama Digital SGM Store. GRATIS 1 bulan penuh! Photo, kontak, sosmed, QR code - semua dalam 1 link. Klik untuk klaim!',
  // Isi halaman identik dengan /digital-card (komponen MarketingClient sama); URL berbeda hanya agar
  // WhatsApp mengambil poster OG baru. Canonical → /digital-card supaya Google tidak menganggapnya
  // salinan beranda/antar-promo. Preview WhatsApp TIDAK terpengaruh (WA membaca og:*, bukan canonical).
  alternates: { canonical: 'https://smartglobalmandiri.com/digital-card' },
  openGraph: {
    title: 'GRATIS Trial 1 Bulan - Kartu Nama Digital SGM Store',
    description: 'Kartu Nama Digital SGM Store. GRATIS 1 bulan penuh! Photo, kontak, sosmed, QR code - semua dalam 1 link. Klik untuk klaim!',
    type: 'website',
    url: 'https://smartglobalmandiri.com/free-knd-trial',
    siteName: 'SGM Store',
    images: [{
      url: 'https://smartglobalmandiri.com/knd-card-promo.png',
      width: 1200,
      height: 630,
      alt: 'Kartu Nama Digital - GRATIS Trial 1 Bulan',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'GRATIS Trial 1 Bulan - Kartu Nama Digital SGM Store',
    description: 'Kartu Nama Digital SGM Store. GRATIS 1 bulan penuh!',
    images: ['https://smartglobalmandiri.com/knd-card-promo.png'],
  },
}

export default async function FreeKNDTrialPage() {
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
