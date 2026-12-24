import { db } from '@/lib/db'
import { MarketingClient } from '../digital-card/marketing-client'
import type { Metadata } from 'next'

export const revalidate = 0
export const dynamic = 'force-dynamic'

// HALAMAN /knd-promo-card — URL baru + LANDSCAPE image 1200x630
//
// KUNCI SOLUSI:
// - LANDSCAPE 1200x630 → WA pakai format LARGE (image FULL-WIDTH di ATAS, text di BAWAH)
// - SQUARE 1200x1200 → WA pakai format COMPACT (thumbnail KIRI, text KANAN) ❌
//
// og:title & og:description berisi promo text → muncul di BAWAH poster (tidak menghalangi)
export const metadata: Metadata = {
  // Isi halaman identik dengan /digital-card (komponen MarketingClient sama); URL berbeda hanya agar
  // WhatsApp mengambil poster OG baru. Canonical → /digital-card supaya Google tidak menganggapnya
  // salinan beranda/antara-halaman-promo. Preview WhatsApp TIDAK terpengaruh (WA membaca og:*).
  alternates: { canonical: 'https://smartglobalmandiri.com/digital-card' },
  title: { absolute: '🎁 GRATIS Trial 1 Bulan — Kartu Nama Digital' },
  description: 'Kartu Nama Digital SGM Store. GRATIS 1 bulan penuh! Photo, kontak, sosmed, QR code — semua dalam 1 link. Klik untuk klaim!',
  openGraph: {
    title: '🎁 GRATIS Trial 1 Bulan — Kartu Nama Digital',
    description: 'Kartu Nama Digital SGM Store. GRATIS 1 bulan penuh! Photo, kontak, sosmed, QR code — semua dalam 1 link. Klik untuk klaim!',
    type: 'website',
    url: 'https://smartglobalmandiri.com/knd-promo-card',
    images: [{
      url: 'https://smartglobalmandiri.com/og-knd-landscape.png?cb=1',
      width: 1200,
      height: 630,
      alt: 'Kartu Nama Digital — GRATIS Trial 1 Bulan',
      type: 'image/png',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: '🎁 GRATIS Trial 1 Bulan — Kartu Nama Digital',
    description: 'Kartu Nama Digital SGM Store. GRATIS 1 bulan penuh! Klik untuk klaim!',
    images: [{
      url: 'https://smartglobalmandiri.com/og-knd-landscape.png?cb=1',
      alt: 'Kartu Nama Digital — GRATIS Trial 1 Bulan',
    }],
  },
  other: {
    'og:image:type': 'image/png',
    'og:image:width': '1200',
    'og:image:height': '630',
    'og:image:alt': 'Kartu Nama Digital — GRATIS Trial 1 Bulan',
  },
}

export default async function KNDPromoCardPage() {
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
