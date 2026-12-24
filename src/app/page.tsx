import HomeClient from '@/components/store/home-client'
import { getHomeInitial } from '@/lib/home-initial'
import type { Metadata } from 'next'

/**
 * Beranda — server component tipis: metadata (canonical beranda) + data awal utk HomeClient.
 *
 * Sebelumnya halaman ini komponen client ('use client'): tidak bisa men-export metadata (canonical
 * beranda dipasang di root layout → menular ke semua halaman tanpa canonical sendiri) dan HTML
 * mentahnya hanya skeleton — tanpa produk, gambar, h1, maupun tautan ke halaman produk.
 */
// force-dynamic: render saat request (hindari query DB saat build — DATABASE_URL belum tentu ada di build env).
export const dynamic = 'force-dynamic'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'
const TITLE = 'PT. Smart Global Mandiri - Solusi Lengkap Kebutuhan Anda'
const DESCRIPTION = 'SGM Store — PT Smart Global Mandiri: Telepon, PBX, CCTV, Smart Home, Smart Door Lock, Nursecall, Intercom, Elevator, herbal, skincare, property & fashion. Harga terbaik, kirim se-Indonesia.'

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: '/' },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: SITE_URL,
    siteName: 'PT. Smart Global Mandiri',
    locale: 'id_ID',
    type: 'website',
  },
}

export default async function HomePage() {
  // Gagal DB → objek kosong; HomeClient lalu mengambil data sendiri lewat /api (perilaku lama).
  const initial = await getHomeInitial()
  return (
    <>
      {/* h1 beranda: sebelumnya tidak ada (Hero memakai h2). Teks = nama situs + tagline slide Hero. */}
      <h1 className="sr-only">
        PT. Smart Global Mandiri — Solusi Lengkap Kebutuhan Rumah, Kantor &amp; Bisnis Anda
      </h1>
      <HomeClient initial={initial} />
    </>
  )
}
