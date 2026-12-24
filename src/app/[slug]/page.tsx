import { db } from '@/lib/db'
import { notFound } from 'next/navigation'
import { bumpViewCountSafe } from '@/lib/view-count'
import { clientKeywordsList } from '@/lib/seo-text'
import { DigitalCardClient } from '../card/[slug]/card-client'
import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'
export const dynamicParams = true

// Reserved slugs yang TIDAK boleh dipakai sebagai short URL kartu nama
const RESERVED_SLUGS = [
  'produk', 'artikel', 'card', 'digital-card', 'api', 'redirect',
  'robots.txt', 'sitemap.xml', 'admin', 'login', 'logout',
  '_next', 'favicon.ico', 'sgm-logo',
]

/** Generate SEO metadata — same as /card/[slug] */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params

  if (RESERVED_SLUGS.includes(slug)) {
    return { robots: { index: false, follow: false } }
  }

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

export default async function ShortCardPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params

  // Skip reserved slugs → 404
  if (RESERVED_SLUGS.includes(slug)) {
    notFound()
  }

  const card = await db.digitalCard.findUnique({ where: { slug } })

  if (!card || !card.isActive) {
    notFound()
  }

  // === SERVER-SIDE VIEW TRACKING ===
  // Increment viewCount server-side supaya terhitung meski JS tidak jalan
  // (e.g., di in-app browser WhatsApp/Telegram, atau crawler).
  // Tanpa mengubah updatedAt (lastmod sitemap hanya berubah saat isi berubah).
  bumpViewCountSafe('DigitalCard', card.id)

  // Fetch top products for backlink section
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

  // seoKeywordsList kartu bisa ratusan KB → hanya dikirim ke browser bila blok "Keywords Terkait"
  // tampil (cukup 24 keyword pertama).
  const { seoKeywordsList, ...cardLean } = card as any
  const clientCard = { ...cardLean, seoKeywordsList: clientKeywordsList(seoKeywordsList, card.seoKeywordsVisible) }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <DigitalCardClient card={JSON.parse(JSON.stringify(clientCard))} products={JSON.parse(JSON.stringify(products))} />
    </>
  )
}
