import { db } from '@/lib/db'
import { notFound } from 'next/navigation'
import { clipWords } from '@/lib/seo-text'
import PromoProdukClient from './promo-produk-client'
import type { Metadata } from 'next'

export const revalidate = 60
export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const item = await db.iklanProduk.findUnique({ where: { slug } })
  if (!item || item.status !== 'approved') {
    return { title: 'Produk tidak ditemukan' }
  }
  const title = `${item.namaProduk} — ${item.cpToko || item.cpNama} | Promo Ruang Iklan`
  const description = item.seoDeskripsi || item.deskripsi.slice(0, 160)
  const productUrl = `https://smartglobalmandiri.com/ruangiklan/${item.slug}`
  return {
    // Halaman "bagikan promo" utk iklan yang sama dengan /ruangiklan/{slug} (isi produk identik).
    // Canonical → halaman iklan utama (SEO lengkap) supaya sinyal Google tidak terbagi dua.
    // Judul absolute: suffix template layout ("| PT. Smart Global Mandiri") memotong judul di 60 char.
    title: { absolute: clipWords(title, 60) },
    description: clipWords(description, 160),
    alternates: { canonical: productUrl },
    openGraph: {
      title,
      description,
      type: 'website',
      url: `https://smartglobalmandiri.com/ruangiklan/promo/${item.slug}`,
      siteName: 'Ruang Iklan SGM Store',
      images: item.gambarUrl ? [{ url: item.gambarUrl, width: 1200, height: 630, alt: item.namaProduk }] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: item.gambarUrl ? [item.gambarUrl] : [],
    },
    other: {
      'product:price:amount': String(item.harga),
      'product:price:currency': 'IDR',
      'product:availability': item.stok && item.stok > 0 ? 'in stock' : 'out of stock',
    },
  }
}

export default async function PromoProdukPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const item = await db.iklanProduk.findUnique({ where: { slug } })
  if (!item || item.status !== 'approved') notFound()

  return <PromoProdukClient item={JSON.parse(JSON.stringify({
    id: item.id, slug: item.slug,
    namaProduk: item.namaProduk, kategori: item.kategori,
    harga: item.harga, hargaCoret: item.hargaCoret, stok: item.stok,
    deskripsi: item.deskripsi, gambarUrl: item.gambarUrl,
    cpNama: item.cpNama, cpToko: item.cpToko, cpLokasi: item.cpLokasi, cpWhatsapp: item.cpWhatsapp,
    linkProduk: item.linkProduk, linkShopee: item.linkShopee, linkTokopedia: item.linkTokopedia,
    linkTiktok: item.linkTiktok, linkLazada: item.linkLazada, linkBukalapak: item.linkBukalapak,
    linkBlibli: item.linkBlibli, cpEcommerce: item.cpEcommerce, cpSosmed: item.cpSosmed,
    isFeatured: item.isFeatured, isPremium: item.isPremium,
    floatingWaText: item.floatingWaText, imageRotation: item.imageRotation,
    aiEnhanced: item.aiEnhanced,
  }))} />
}
