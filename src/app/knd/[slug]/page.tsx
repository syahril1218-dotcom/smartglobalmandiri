import { db } from '@/lib/db'
import IklanKndCard from './knd-client'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

// force-dynamic: render saat request (hindari query DB saat build)
export const dynamic = 'force-dynamic'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'

// KND tier diturunkan dari kombinasi isFeatured + isPremium (4 tier, seusai data CP):
//   !isFeatured + !isPremium → Basic
//   isFeatured  + !isPremium → Medium
//   !isFeatured + isPremium  → Premium
//   isFeatured  + isPremium  → VIP
function tierOf(isFeatured: boolean, isPremium: boolean): 'basic' | 'medium' | 'premium' | 'vip' {
  if (isPremium && isFeatured) return 'vip'
  if (isPremium) return 'premium'
  if (isFeatured) return 'medium'
  return 'basic'
}
const TIER_LABEL: Record<string, string> = { basic: 'Basic', medium: 'Medium', premium: 'Premium', vip: 'VIP' }

function parseImages(raw: string | null | undefined): string[] {
  if (!raw) return []
  try {
    const v = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (Array.isArray(v)) return v.filter((x) => typeof x === 'string' && x)
  } catch {}
  return []
}

// Ambil data KND berdasarkan slug — cari IklanProduk (approved) dulu, fallback ke Product
// (SGM katalog, isActive). Keduanya punya field CP + isFeatured/isPremium → tier 4-state.
type KndPayload = {
  slug: string; name: string; company: string; whatsapp: string; email: string
  ecommerce: string; sosmed: string; address: string; note: string
  productName: string; description: string; image: string; additionalImages: string[]
  tier: 'basic' | 'medium' | 'premium' | 'vip'; productUrl: string; source: 'iklan' | 'sgm'
}
async function getKndData(slug: string): Promise<KndPayload | null> {
  const iklan = await db.iklanProduk.findUnique({ where: { slug } })
  if (iklan && iklan.status === 'approved') {
    return {
      slug: iklan.slug,
      name: iklan.cpNama,
      company: iklan.cpToko || '',
      whatsapp: iklan.cpWhatsapp,
      email: iklan.cpEmail || '',
      ecommerce: iklan.cpEcommerce || '',
      sosmed: iklan.cpSosmed || '',
      address: iklan.cpLokasi || '',
      note: iklan.cpCatatan || '',
      productName: iklan.namaProduk,
      description: iklan.deskripsi,
      image: iklan.gambarUrl || '',
      additionalImages: parseImages(iklan.gambarTambahan),
      tier: tierOf(iklan.isFeatured, iklan.isPremium),
      productUrl: `/ruangiklan/${iklan.slug}`,
      source: 'iklan',
    }
  }
  // Fallback: Product (SGM katalog) — punya field CP (cpNama, cpWhatsapp, dst.) + isActive.
  const product = await db.product.findUnique({ where: { slug } })
  if (product && product.isActive) {
    return {
      slug: product.slug,
      name: product.cpNama || product.name,
      company: product.cpToko || product.brand || '',
      whatsapp: product.cpWhatsapp || '',
      email: product.cpEmail || '',
      ecommerce: product.cpEcommerce || '',
      sosmed: product.cpSosmed || '',
      address: product.cpLokasi || product.location || '',
      note: product.cpCatatan || '',
      productName: product.name,
      description: product.description || '',
      image: product.imageUrl || '',
      additionalImages: parseImages(product.gambarTambahan),
      tier: tierOf(product.isFeatured, product.isPremium),
      productUrl: `/produk/${product.slug}`,
      source: 'sgm',
    }
  }
  return null
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const data = await getKndData(slug)
  if (!data) {
    return { title: 'Kartu Nama Digital tidak ditemukan', robots: { index: false, follow: false } }
  }
  const name = data.name
  const company = data.company
  const title = `${name}${company ? ` — ${company}` : ''} | Kartu Nama Digital ${TIER_LABEL[data.tier]} SGM Store`
  const description = `Kartu Nama Digital ${TIER_LABEL[data.tier]} ${name}${company ? ` dari ${company}` : ''}. ${data.source === 'iklan' ? `Penjual iklan "${data.productName}" di Ruang Iklan` : `Produk "${data.productName}"`} SGM Store. Hubungi via WhatsApp.`
  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/knd/${slug}` },
    keywords: [name, company, 'kartu nama digital', 'digital card', 'ruang iklan', 'sgm store', data.productName, TIER_LABEL[data.tier].toLowerCase()],
    openGraph: {
      title, description,
      type: 'profile',
      url: `${SITE_URL}/knd/${slug}`,
      siteName: 'SGM Store',
      images: data.image ? [{ url: data.image, width: 1200, height: 1200, alt: `${name} — ${data.productName}` }] : undefined,
    },
    twitter: { card: 'summary_large_image', title, description },
  }
}

export default async function KndPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const data = await getKndData(slug)
  if (!data) notFound()
  return <IklanKndCard data={data} />
}
