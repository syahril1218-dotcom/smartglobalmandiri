import { db } from '@/lib/db'
import { bumpViewCountSafe } from '@/lib/view-count'
import { clientKeywordsList } from '@/lib/seo-text'
import { DigitalCardClient } from './card-client'
import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'
export const dynamicParams = true

/** Generate SEO metadata per digital card */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const card = await db.digitalCard.findUnique({ where: { slug } })

  if (!card || !card.isActive) {
    return {
      title: 'Kartu Nama Digital Tidak Ditemukan',
      robots: { index: false, follow: false },
    }
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'
  const cardUrl = `${siteUrl}/card/${card.slug}`
  const ogImageUrl = `${siteUrl}/api/og/card/${card.slug}`
  const companyName = card.companyName || 'PT. Smart Global Mandiri'
  const title = `${card.name} — ${card.position} | ${companyName}`
  const description = `${card.name}, ${card.position} di ${companyName}. Hubungi via WhatsApp ${card.whatsapp}. ${card.tagline || ''}`.trim()

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'profile',
      url: cardUrl,
      siteName: 'SGM Store',
      locale: 'id_ID',
      images: [{ url: ogImageUrl, width: 1200, height: 630, alt: `Kartu Nama Digital — ${card.name}`, type: 'image/png' }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImageUrl],
    },
    alternates: { canonical: cardUrl },
  }
}

/** Generate dynamic params — fetch fresh data each request */
export default async function DigitalCardPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const card = await db.digitalCard.findUnique({ where: { slug } })

  if (!card || !card.isActive) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 text-white p-6">
        <div className="text-center">
          <div className="text-6xl mb-4">🔍</div>
          <h1 className="text-2xl font-bold mb-2">Kartu Nama Tidak Ditemukan</h1>
          <p className="text-sm opacity-80 mb-4">Kartu yang Anda cari mungkin sudah dinonaktifkan atau dihapus.</p>
          <a href="https://smartglobalmandiri.com/ruangiklan" className="inline-block bg-white text-blue-900 font-bold px-5 py-2 rounded-full text-sm">
            ← Kembali ke SGM Store
          </a>
        </div>
      </div>
    )
  }

  // === SERVER-SIDE VIEW TRACKING ===
  // Increment viewCount server-side supaya terhitung meski JS tidak jalan
  // (e.g., di in-app browser WhatsApp/Telegram, atau crawler).
  // Tanpa mengubah updatedAt (lastmod sitemap hanya berubah saat isi berubah).
  bumpViewCountSafe('DigitalCard', card.id)

  // Fetch top products for backlink section (fire-and-forget, cached)
  const products = await db.product.findMany({
    where: { isActive: true },
    take: 8,
    orderBy: { soldCount: 'desc' },
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      originalPrice: true,
      imageUrl: true,
      category: { select: { name: true } },
    },
  })

  // JSON-LD for SEO: Person schema + BreadcrumbList
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: card.name,
    jobTitle: card.position,
    worksFor: {
      '@type': 'Organization',
      name: card.companyName || 'PT. Smart Global Mandiri',
      url: card.website || 'https://smartglobalmandiri.com',
    },
    telephone: `+${card.whatsapp}`,
    email: card.email,
    url: card.website || 'https://smartglobalmandiri.com',
    address: card.address ? { '@type': 'PostalAddress', streetAddress: card.address } : undefined,
  }
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Kartu Nama Digital', item: `${siteUrl}/digital-card` },
      { '@type': 'ListItem', position: 3, name: card.name, item: `${siteUrl}/card/${card.slug}` },
    ],
  }

  // seoKeywordsList kartu bisa ratusan KB → hanya dikirim ke browser bila blok "Keywords Terkait"
  // tampil (cukup 24 keyword pertama).
  const { seoKeywordsList, ...cardLean } = card as any
  const clientCard = { ...cardLean, seoKeywordsList: clientKeywordsList(seoKeywordsList, card.seoKeywordsVisible) }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <DigitalCardClient card={JSON.parse(JSON.stringify(clientCard))} products={JSON.parse(JSON.stringify(products))} />
    </>
  )
}
