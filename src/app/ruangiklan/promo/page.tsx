import RuangIklanPromoClient from './promo-client'
import type { Metadata } from 'next'

export const revalidate = 60
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Promo Ruang Iklan SGM Store — Pasang Iklan Produk GRATIS',
  description: 'Bagikan promo Ruang Iklan SGM Store ke WhatsApp, Telegram, Facebook, Instagram, TikTok, X. Calon penjual pasang iklan produk GRATIS!',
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
