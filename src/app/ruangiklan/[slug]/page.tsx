import { db } from '@/lib/db'
import { notFound } from 'next/navigation'
import IklanDetailClient from './detail-client'
import type { Metadata } from 'next'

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
  const title = item.seoJudul || `${item.namaProduk} — ${item.cpToko || item.cpNama} | Ruang Iklan SGM Store`
  const description = item.seoDeskripsi || item.deskripsi.slice(0, 160)
  const canonical = `${SITE_URL}/ruangiklan/${item.slug}`
  return {
    title,
    description,
    keywords: item.seoKeywords?.split(',').map(k => k.trim()) || [item.namaProduk, item.kategori],
    alternates: { canonical },
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description,
      type: 'website',
      url: canonical,
      siteName: 'Ruang Iklan SGM Store',
      locale: 'id_ID',
      images: item.gambarUrl ? [{ url: item.gambarUrl, width: 1200, height: 630, alt: item.namaProduk }] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  }
}

export default async function IklanDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const item = await db.iklanProduk.findUnique({ where: { slug } })
  if (!item || item.status !== 'approved') notFound()

  // Increment view (fire-and-forget)
  db.iklanProduk.update({
    where: { id: item.id },
    data: { viewCount: { increment: 1 } },
  }).catch(() => {})

  // Parse JSON fields
  let gambarTambahan: string[] = []
  if (item.gambarTambahan) {
    try { gambarTambahan = JSON.parse(item.gambarTambahan) } catch {}
  }

  // JSON-LD structured data: Product + Offer (rich result Google) + BreadcrumbList.
  const canonical = `${SITE_URL}/ruangiklan/${item.slug}`
  const productLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: item.namaProduk,
    description: item.deskripsi.slice(0, 300),
    image: item.gambarUrl ? [item.gambarUrl] : [],
    category: item.kategori,
    offers: {
      '@type': 'Offer',
      price: Number(item.harga),
      priceCurrency: 'IDR',
      availability: item.stok > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      url: canonical,
      seller: { '@type': 'Organization', name: item.cpToko || item.cpNama },
    },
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
          seoH1: item.seoH1, seoH2: item.seoH2, seoH3: item.seoH3,
          seoKeywordsList: item.seoKeywordsList,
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
