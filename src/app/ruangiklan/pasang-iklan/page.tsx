import PasangIklanClient from './pasang-iklan-client'
import type { Metadata } from 'next'

export const revalidate = 60
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  // absolute: tanpa suffix template "| PT. Smart Global Mandiri" (judul 51 char + suffix = >60, terpotong).
  title: { absolute: 'Promo Gratis Pasang Iklan — SGM Store | Ruang Iklan' },
  description: 'Pasang iklan produk Anda GRATIS di Ruang Iklan SGM Store. Pilih paket Gratis, Featured 50K, atau Premium 100K. Terhubung Shopee, Tokopedia, TikTok Shop, Instagram.',
  keywords: ['pasang iklan gratis', 'promo iklan', 'iklan produk', 'marketplace gratis', 'sgm store'],
  alternates: { canonical: 'https://smartglobalmandiri.com/ruangiklan/pasang-iklan' },
  robots: { index: true, follow: true },
  openGraph: {
    title: 'Promo Gratis Pasang Iklan — SGM Store | Ruang Iklan',
    description: 'Pasang iklan produk GRATIS. Pilih paket Gratis / Featured 50K / Premium 100K.',
    type: 'website',
    url: 'https://smartglobalmandiri.com/ruangiklan/pasang-iklan',
    siteName: 'SGM Store',
    images: [{ url: 'https://smartglobalmandiri.com/og/pasang-iklan.png?v=2', width: 1200, height: 630, alt: 'Promo Gratis Pasang Iklan — SGM Store' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Promo Gratis Pasang Iklan — SGM Store | Ruang Iklan',
    description: 'Pasang iklan produk GRATIS. Pilih paket Gratis / Featured 50K / Premium 100K.',
    images: ['https://smartglobalmandiri.com/og/pasang-iklan.png?v=2'],
  },
}

export default async function PasangIklanPage() {
  return <PasangIklanClient />
}
