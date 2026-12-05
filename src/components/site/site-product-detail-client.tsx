'use client'

/**
 * Detail produk sub-site — client component.
 * Gallery + info (harga/range/call, rating, lokasi, spek) + WA CTA per-site + share bar
 * (WhatsApp / Telegram / Facebook / X / Copy Link).
 * PURE client — import hanya dari sub-sites.ts + wa-message.ts (pure, no db).
 */
import { useState } from 'react'
import Link from 'next/link'
import { MessageCircle, Share2, Copy, Check, MapPin, Star, ChevronRight, BadgeCheck } from 'lucide-react'
import type { SubSiteTheme } from '@/lib/sub-sites'
import { waMeLink, subSiteItemUrl, PUBLIC_BASE_URL } from '@/lib/sub-sites'
import { waSiteText, ADMIN_WA } from '@/lib/wa-message'
import { formatIDR } from '@/lib/format'

export interface SiteProductDetailClient {
  id: string
  name: string
  slug: string
  shortDesc?: string | null
  description?: string | null
  price: number
  priceMin?: number | null
  priceMax?: number | null
  priceLabel?: string | null
  originalPrice?: number | null
  imageUrl?: string | null
  location?: string | null
  rating: number
  soldCount: number
  reviewCount: number
  keywords?: string | null
  seoH1?: string | null
  tipe?: string | null
  brand?: string | null
  spesifikasi?: string | null
  cpNama?: string | null
  cpWhatsapp?: string | null
  cpToko?: string | null
  cpLokasi?: string | null
  category?: { name: string } | null
}

function priceText(p: SiteProductDetailClient): string {
  if (p.priceLabel) return p.priceLabel
  if (p.priceMin && p.priceMax) return `${formatIDR(p.priceMin)} – ${formatIDR(p.priceMax)}`
  if (p.price === 0) return 'Call'
  return formatIDR(p.price)
}

export function SiteProductDetailClient({
  site,
  product: p,
}: {
  site: SubSiteTheme
  product: SiteProductDetailClient
}) {
  const [copied, setCopied] = useState(false)
  const url = subSiteItemUrl(site.slug, p.slug)
  const waText = waSiteText(site.slug, p.name, p.slug)
  const waTarget = p.cpWhatsapp || ADMIN_WA
  const h1 = p.seoH1 || p.name

  const shareLinks = {
    telegram: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(waText)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    x: `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(waText)}`,
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Themed top bar */}
      <div className={`bg-gradient-to-r ${site.gradientClass}`}>
        <div className="max-w-5xl mx-auto px-4 py-2.5 flex items-center gap-1.5 text-xs text-white/90">
          <Link href="/" className="hover:underline">Beranda</Link>
          <ChevronRight className="h-3 w-3" />
          <Link href={site.path} className="hover:underline">{site.name}</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="truncate text-white/70">{p.name}</span>
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gallery */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden aspect-square">
          {p.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
          ) : (
            <div className={`w-full h-full bg-gradient-to-br ${site.gradientClass} flex items-center justify-center text-white text-6xl font-black opacity-50`}>
              {site.monogram}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 flex flex-col">
          {p.category?.name && (
            <span className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: site.gradient[0] }}>
              {p.category.name}
            </span>
          )}
          <h1 className="text-xl sm:text-2xl font-black text-gray-900 mt-1">{h1}</h1>
          {p.shortDesc && <p className="text-sm text-gray-600 mt-1.5">{p.shortDesc}</p>}

          <div className="flex items-center gap-3 mt-3 text-xs text-gray-500">
            <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" /> {p.rating.toFixed(1)} ({p.reviewCount})</span>
            <span>•</span>
            <span>{p.soldCount} terjual</span>
            {p.location && (<><span>•</span><span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {p.location}</span></>)}
          </div>

          <div className="mt-4 p-3 rounded-lg bg-gray-50">
            <div className="text-[11px] text-gray-500">Harga</div>
            <div className="text-2xl font-black" style={{ color: site.gradient[0] }}>{priceText(p)}</div>
            {p.originalPrice && p.originalPrice > p.price && p.price > 0 && (
              <div className="text-xs text-gray-400 line-through mt-0.5">{formatIDR(p.originalPrice)}</div>
            )}
          </div>

          {(p.tipe || p.brand) && (
            <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
              {p.tipe && <span className="px-2 py-1 rounded bg-gray-100 text-gray-700">Tipe: {p.tipe}</span>}
              {p.brand && <span className="px-2 py-1 rounded bg-gray-100 text-gray-700">Brand: {p.brand}</span>}
            </div>
          )}

          {p.cpNama && (
            <div className="mt-3 text-xs text-gray-600">
              Penjual: <span className="font-semibold text-gray-900">{p.cpNama}</span>
              {p.cpToko && <> · {p.cpToko}</>}
            </div>
          )}

          {/* WA CTA */}
          <a
            href={waMeLink(waTarget, waText)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center justify-center gap-2 text-white font-semibold px-4 py-3 rounded-xl shadow hover:scale-[1.02] transition-transform"
            style={{ backgroundImage: `linear-gradient(135deg, ${site.gradient[0]}, ${site.gradient[1]})` }}
          >
            <MessageCircle className="h-5 w-5" /> Tanya via WhatsApp
          </a>
          <p className="mt-1.5 text-[10px] text-gray-400 flex items-center gap-1">
            <BadgeCheck className="h-3 w-3" /> Pesan langsung ke penjual — bagian dari {site.name} | Smart Global Mandiri.
          </p>

          {/* Share bar */}
          <div className="mt-5 pt-4 border-t border-gray-100">
            <div className="text-[11px] font-semibold text-gray-500 mb-2 flex items-center gap-1.5">
              <Share2 className="h-3.5 w-3.5" /> Bagikan
            </div>
            <div className="flex flex-wrap gap-2">
              <a href={waMeLink(waTarget, waText)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-green-500 text-white hover:bg-green-600">
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </a>
              <a href={shareLinks.telegram} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-sky-500 text-white hover:bg-sky-600">Telegram</a>
              <a href={shareLinks.facebook} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700">Facebook</a>
              <a href={shareLinks.x} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-gray-900 text-white hover:bg-black">X</a>
              <button onClick={copyLink} className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200">
                {copied ? <><Check className="h-3.5 w-3.5" /> Tersalin</> : <><Copy className="h-3.5 w-3.5" /> Salin Link</>}
              </button>
            </div>
          </div>
        </div>

        {/* Description + specs (full width below) */}
        {(p.description || p.spesifikasi) && (
          <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-5">
            {p.description && (
              <div>
                <h2 className="font-bold text-gray-900 mb-2">Deskripsi</h2>
                <div className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">{p.description}</div>
              </div>
            )}
            {p.spesifikasi && (
              <div className="mt-5 pt-4 border-t border-gray-100">
                <h2 className="font-bold text-gray-900 mb-2">Spesifikasi</h2>
                <div className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">{p.spesifikasi}</div>
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-gray-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 py-5 text-center text-xs text-gray-500">
          {p.name} — {site.name} | PT. Smart Global Mandiri. <Link href={site.path} className="underline">Lihat semua produk {site.name}</Link>.
        </div>
      </footer>
    </div>
  )
}
