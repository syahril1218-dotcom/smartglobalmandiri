import RuangIklanPromoClient from './promo-client'
import type { Metadata } from 'next'

export const revalidate = 60
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  // absolute: tanpa itu root layout menambah " | PT. Smart Global Mandiri" (78 karakter → Google potong).
  // canonical: sebelumnya tidak ada → halaman promo ikut canonical beranda dari layout.
  title: { absolute: 'Promo Ruang Iklan SGM Store — Pasang Iklan Produk GRATIS' },
  description: 'Bagikan promo Ruang Iklan SGM Store ke WhatsApp, Telegram, Facebook, Instagram, TikTok, X. Calon penjual pasang iklan produk GRATIS!',
  alternates: { canonical: 'https://smartglobalmandiri.com/ruangiklan/promo' },
  robots: { index: true, follow: true },
  openGraph: {
    title: 'Promo Ruang Iklan SGM Store — Pasang Iklan Produk GRATIS',
    description: 'Bagikan promo Ruang Iklan ke semua medsos. CP pasang iklan GRATIS!',
    type: 'website',
    url: 'https://smartglobalmandiri.com/ruangiklan/promo',
    siteName: 'SGM Store',
  },
}

export default function RuangIklanPromoPage() {
  return <RuangIklanPromoClient />
}
