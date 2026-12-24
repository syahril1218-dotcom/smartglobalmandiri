import { db } from '@/lib/db'
import { notFound } from 'next/navigation'
import IklanDetailClient from './detail-client'
import type { Metadata } from 'next'
import { clientKeywordsList, clipWords, displayH1, displayTitle } from '@/lib/seo-text'
import { httpImageUrl, productOffers } from '@/lib/seo-jsonld'
import { bumpViewCountSafe } from '@/lib/view-count'

export const revalidate = 60
export const dynamic = 'force-dynamic'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'

// Generate metadata SEO untuk setiap iklan
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const item = await db.iklanProduk.findUnique({ where: { slug } })
  if (!item || item.status !== 'approved') {
    // Non-approved / not-found → noindex supaya halaman tidak publik tidak terindex Google
    return { title: 'Iklan tidak ditemukan', robots: { index: false, follow: false } }
  }
  // Judul: (1) absolute — tanpa itu root layout menambah " | PT. Smart Global Mandiri" di belakangnya
  // (Google lalu memotong sendiri); (2) buang sisa kata terpotong dari data lama (disimpan mentah 60
  // karakter); (3) deskripsi dipotong di batas kata, bukan slice(0, 160).
  const rawTitle = item.seoJudul || `${item.namaProduk} — ${item.cpToko || item.cpNama} | Ruang Iklan SGM Store`
  const title = clipWords(displayTitle(rawTitle, item.namaProduk), 60)
  const description = clipWords(item.seoDeskripsi || item.deskripsi, 160)
  const canonical = `${SITE_URL}/ruangiklan/${item.slug}`
  const image = httpImageUrl(item.gambarUrl)
  return {
    title: { absolute: title },
    description,
    keywords: item.seoKeywords?.split(',').map(k => k.trim()) || [item.namaProduk, item.kategori],
    alternates: { canonical },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
    },
    openGraph: {
      title,
      description,
      type: 'website',
      url: canonical,
      siteName: 'Ruang Iklan SGM Store',
      locale: 'id_ID',
      ...(image ? { images: [{ url: image, alt: item.namaProduk }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
  }
}

export default async function IklanDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const item = await db.iklanProduk.findUnique({ where: { slug } })
  if (!item || item.status !== 'approved') notFound()

  // Increment view (fire-and-forget) — tanpa mengubah updatedAt (lastmod sitemap hanya berubah saat
  // isi berubah)
  bumpViewCountSafe('IklanProduk', item.id)

  // Parse JSON fields
  let gambarTambahan: string[] = []
  if (item.gambarTambahan) {
    try { gambarTambahan = JSON.parse(item.gambarTambahan) } catch {}
  }

  // JSON-LD structured data: Product + Offer (rich result Google) + BreadcrumbList.
  const canonical = `${SITE_URL}/ruangiklan/${item.slug}`
  // Gambar: hanya URL http(s) nyata (data:base64 tidak bisa diambil crawler) — utama + tambahan.
  const images = [item.gambarUrl, ...gambarTambahan].filter((u): u is string => !!httpImageUrl(u))
  const productLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: item.namaProduk,
    description: item.deskripsi.slice(0, 300),
    ...(images.length > 0 ? { image: images } : {}),
    category: item.kategori,
    // HARUS sama dgn harga yg terlihat di halaman: label ("Konsultasikan") atau angka > 0. Harga 0
    // tanpa label → PriceSpecification "Call for Price", bukan angka karangan.
    offers: productOffers({
      price: item.harga,
      priceLabel: item.priceLabel,
      url: canonical,
      inStock: item.stok > 0,
      sellerName: item.cpToko || item.cpNama,
    }),
    seller: { '@type': 'Organization', name: item.cpToko || item.cpNama },
  }
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Ruang Iklan', item: `${SITE_URL}/ruangiklan` },
      { '@type': 'ListItem', position: 3, name: item.namaProduk, item: canonical },
    ],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <IklanDetailClient
        item={{
          id: item.id, slug: item.slug,
          cpNama: item.cpNama, cpToko: item.cpToko, cpLokasi: item.cpLokasi, cpWhatsapp: item.cpWhatsapp,
          cpEcommerce: item.cpEcommerce, cpSosmed: item.cpSosmed,
          namaProduk: item.namaProduk, kategori: item.kategori,
          harga: Number(item.harga), hargaCoret: item.hargaCoret !== null ? Number(item.hargaCoret) : null, stok: item.stok, priceLabel: item.priceLabel,
          deskripsi: item.deskripsi, gambarUrl: item.gambarUrl, gambarTambahan,
          linkProduk: item.linkProduk, linkShopee: item.linkShopee,
          linkTokopedia: item.linkTokopedia, linkTiktok: item.linkTiktok,
          linkLazada: item.linkLazada, linkBukalapak: item.linkBukalapak, linkBlibli: item.linkBlibli,
          // H1: buang sisa template yg terpotong di tengah kata (data lama disimpan mentah 70 karakter).
          seoH1: displayH1(item.seoH1, item.namaProduk), seoH2: item.seoH2, seoH3: item.seoH3,
          // Daftar keyword bisa ratusan KB. Hanya dikirim ke browser kalau blok "Keywords Terkait"
          // memang diaktifkan (cukup 24 keyword pertama) — kalau tidak, client tidak membacanya.
          seoKeywordsList: clientKeywordsList(item.seoKeywordsList, item.seoKeywordsVisible),
          seoKeywordsVisible: item.seoKeywordsVisible,
          iklanHooked: item.iklanHooked, floatingWaText: item.floatingWaText,
          closingIklan: item.closingIklan, backlinkSgm: item.backlinkSgm,
          shareWaText: item.shareWaText,
          isFeatured: item.isFeatured, isPremium: item.isPremium,
          masterId: item.masterId,
          viewCount: item.viewCount, klikWaCount: item.klikWaCount,
          shareCount: item.shareCount, createdAt: item.createdAt.toISOString(),
          // Premium-only
          videoUrl: item.videoUrl,
          customBacklinkText: item.customBacklinkText,
          customBacklinkUrl: item.customBacklinkUrl,
          aiEnhanced: item.aiEnhanced,
          imageRotation: item.imageRotation,
          imageAspect: item.imageAspect,
        }}
      />
    </>
  )
}
