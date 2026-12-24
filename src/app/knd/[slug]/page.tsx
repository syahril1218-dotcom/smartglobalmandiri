import { db } from '@/lib/db'
import IklanKndCard from './knd-client'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { clipWords } from '@/lib/seo-text'
import { httpImageUrl } from '@/lib/seo-jsonld'
import { productPublicPath } from '@/lib/sub-sites'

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

const norm = (s: unknown): string => String(s ?? '').replace(/\s+/g, ' ').trim()

/**
 * Judul <title> unik & maks 60 karakter, urut pilihan terbaik:
 *   "Nama — Toko · Produk | Kartu Nama Digital" → "Nama — Toko · Produk" → potong di batas kata.
 * Sebelumnya "Nama — Toko | Kartu Nama Digital {tier} SGM Store" (83 karakter, Google memotong) dan
 * banyak kartu punya judul persis sama (nama+toko sama) → Google menganggapnya halaman kembar.
 */
function buildKndTitle(name: string, company: string, productName: string): string {
  const who = company ? `${name} — ${company}` : name
  const full = `${who} · ${productName} | Kartu Nama Digital`
  if (Array.from(full).length <= 60) return full
  const short = `${who} · ${productName}`
  return Array.from(short).length <= 60 ? short : clipWords(short, 60)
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
      // URL resmi produk (sub-site → /{siteId}/{slug}; SGM utama → /produk/{slug}) — aturan sama dgn sitemap.
      productUrl: productPublicPath(product),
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
  const name = norm(data.name)
  const company = norm(data.company)
  // absolute: tanpa itu root layout menambah " | PT. Smart Global Mandiri" → judul terpotong Google.
  const title = buildKndTitle(name, company, data.productName)
  const description = clipWords(
    `Kartu Nama Digital ${TIER_LABEL[data.tier]} — ${name}${company ? ` dari ${company}` : ''}, kontak ${data.source === 'iklan' ? `penjual iklan "${data.productName}" di Ruang Iklan` : `produk "${data.productName}"`} SGM Store. Hubungi via WhatsApp${data.address ? `, ${data.address}` : ''}.`,
    160,
  )
  const pageUrl = `${SITE_URL}/knd/${slug}`
  const image = httpImageUrl(data.image)
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: pageUrl },
    keywords: [name, company, 'kartu nama digital', 'digital card', 'ruang iklan', 'sgm store', data.productName, TIER_LABEL[data.tier].toLowerCase()],
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
    },
    openGraph: {
      title, description,
      type: 'profile',
      url: pageUrl,
      siteName: 'SGM Store',
      ...(image ? { images: [{ url: image, alt: `${name} — ${data.productName}` }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title, description,
      ...(image ? { images: [image] } : {}),
    },
  }
}

export default async function KndPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const data = await getKndData(slug)
  if (!data) notFound()

  const name = norm(data.name)
  const company = norm(data.company)
  const title = buildKndTitle(name, company, data.productName)
  const pageUrl = `${SITE_URL}/knd/${slug}`
  const waDigits = String(data.whatsapp || '').replace(/\D/g, '')

  // Kalimat pembuka yg terlihat pengunjung (bukan hanya utk mesin pencari): menjelaskan siapa yang
  // di kartu ini + iklan/produk yg diwakilinya + lokasi. Sebelumnya isi halaman hanya nama, toko
  // dan nama produk → 113 kartu dgn nama&toko sama nyaris identik.
  const who = name + (company ? ` dari ${company}` : '')
  const about = clipWords(
    data.source === 'iklan'
      ? `${who} adalah penjual iklan "${data.productName}" di Ruang Iklan SGM Store.`
      : `${who} adalah kontak untuk produk "${data.productName}" di katalog SGM Store.`,
    400,
  ) + (data.address ? ` Lokasi: ${data.address}.` : '')

  // Data terstruktur sesuai isi halaman: kartu profil seseorang (bukan Product — tidak ada harga).
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      '@id': pageUrl,
      url: pageUrl,
      name: title,
      isPartOf: { '@type': 'WebSite', name: 'PT. Smart Global Mandiri', url: SITE_URL },
      mainEntity: {
        '@type': 'Person',
        name,
        worksFor: { '@type': 'Organization', name: company || 'PT. Smart Global Mandiri' },
        ...(waDigits ? { telephone: `+${waDigits}` } : {}),
        ...(data.address ? { address: { '@type': 'PostalAddress', streetAddress: data.address, addressCountry: 'ID' } } : {}),
        ...(httpImageUrl(data.image) ? { image: httpImageUrl(data.image) } : {}),
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Kartu Nama Digital', item: `${SITE_URL}/digital-card` },
        { '@type': 'ListItem', position: 3, name: title, item: pageUrl },
      ],
    },
  ]

  return (
    <>
      {jsonLd.map((ld, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      ))}
      <IklanKndCard data={data} />
      {/* Teks + tautan internal terlihat pengunjung: halaman kartu dulu hanya punya 3 tautan */}
      <section className="bg-white border-t border-gray-200">
        <div className="max-w-2xl mx-auto px-4 py-6 text-sm leading-relaxed text-gray-700">
          <h2 className="text-base font-bold text-gray-900 mb-2">
            Kartu Nama Digital {name}{company ? ` — ${company}` : ''}
          </h2>
          <p>{about} Hubungi langsung lewat tombol WhatsApp di kartu.</p>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 font-semibold text-blue-700">
            <a href={data.productUrl} className="hover:underline">
              Lihat {data.source === 'iklan' ? 'iklan' : 'produk'}: {data.productName}
            </a>
            <a href="/ruangiklan" className="hover:underline">Ruang Iklan SGM Store</a>
            <a href="/digital-card" className="hover:underline">Buat Kartu Nama Digital Anda</a>
          </p>
        </div>
      </section>
    </>
  )
}
