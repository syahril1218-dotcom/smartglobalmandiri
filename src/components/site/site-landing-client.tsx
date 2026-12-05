'use client'

/**
 * Landing sub-site (CariRuang / OtoHub / dst) — client component.
 * Hero themed gradient + monogram crest, grid produk responsif, WA CTA per-site.
 * PURE client — import hanya dari sub-sites.ts + wa-message.ts (pure, no db).
 */
import { useState } from 'react'
import { MessageCircle, MapPin, Search, Star, BadgeCheck } from 'lucide-react'
import type { SubSiteTheme } from '@/lib/sub-sites'
import { waMeLink, PUBLIC_BASE_URL } from '@/lib/sub-sites'
import { waSiteText, ADMIN_WA } from '@/lib/wa-message'
import { formatIDR } from '@/lib/format'
import Link from 'next/link'

export interface SiteProductClient {
  id: string
  name: string
  slug: string
  shortDesc?: string | null
  price: number
  priceMin?: number | null
  priceMax?: number | null
  priceLabel?: string | null
  originalPrice?: number | null
  imageUrl?: string | null
  location?: string | null
  isFeatured: boolean
  rating: number
  soldCount: number
  cpNama?: string | null
  cpWhatsapp?: string | null
  cpToko?: string | null
  category?: { name: string } | null
}

function priceText(p: SiteProductClient): string {
  if (p.priceLabel) return p.priceLabel
  if (p.priceMin && p.priceMax) return `${formatIDR(p.priceMin)} – ${formatIDR(p.priceMax)}`
  if (p.price === 0) return 'Call'
  return formatIDR(p.price)
}

export function SiteLandingClient({
  site,
  products,
}: {
  site: SubSiteTheme
  products: SiteProductClient[]
}) {
  const [q, setQ] = useState('')
  const landingUrl = `${PUBLIC_BASE_URL}${site.path}`
  const heroWaText = `${site.greeting}, saya mau tanya produk di ${site.name}, link ${landingUrl}. Apakah tersedia?`

  const filtered = q.trim()
    ? products.filter((p) => {
        const t = `${p.name} ${p.shortDesc ?? ''} ${p.cpToko ?? ''} ${p.category?.name ?? ''}`.toLowerCase()
        return t.includes(q.trim().toLowerCase())
      })
    : products

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero — themed gradient + monogram crest */}
      <section className={`relative overflow-hidden bg-gradient-to-br ${site.gradientClass}`}>
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, white 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
        <div className="relative max-w-6xl mx-auto px-4 py-10 sm:py-16 flex flex-col sm:flex-row items-center gap-6">
          <div
            className="flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white/15 backdrop-blur ring-2 ring-white/40 text-white text-4xl sm:text-5xl font-black shadow-lg shrink-0"
            style={{ backgroundImage: `linear-gradient(135deg, ${site.gradient[0]}, ${site.gradient[1]})` }}
            aria-hidden
          >
            {site.monogram}
          </div>
          <div className="text-center sm:text-left flex-1">
            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight drop-shadow">{site.name}</h1>
            <p className="mt-2 text-white/90 text-sm sm:text-lg max-w-2xl">{site.tagline}</p>
            <div className="mt-4 flex flex-wrap gap-2 justify-center sm:justify-start">
              <a
                href={waMeLink(ADMIN_WA, heroWaText)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-white text-gray-900 font-semibold px-4 py-2.5 rounded-xl shadow hover:scale-105 transition-transform text-sm"
              >
                <MessageCircle className="h-4 w-4" /> Tanya via WhatsApp
              </a>
              <span className="inline-flex items-center gap-1.5 bg-white/15 text-white px-3 py-2 rounded-xl text-xs font-medium">
                <BadgeCheck className="h-4 w-4" /> Smart Global Mandiri
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Search + product grid */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between gap-3 mb-5">
          <h2 className="text-lg sm:text-xl font-bold text-gray-900">
            Produk {site.name} <span className="text-gray-400 font-normal">({filtered.length})</span>
          </h2>
          <div className="relative w-48 sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari produk…"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <p className="text-sm">Belum ada produk di {site.name}.</p>
            <p className="text-xs mt-1">Admin tambahkan produk via dashboard → Website Marketplace.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map((p) => {
              const waText = waSiteText(site.slug, p.name, p.slug)
              const waTarget = p.cpWhatsapp || ADMIN_WA
              return (
                <div key={p.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden flex flex-col hover:shadow-md transition-shadow">
                  <Link href={`/${site.slug}/${p.slug}`} className="block aspect-square bg-gray-100 overflow-hidden">
                    {p.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className={`w-full h-full bg-gradient-to-br ${site.gradientClass} flex items-center justify-center text-white text-3xl font-black opacity-60`}>
                        {site.monogram}
                      </div>
                    )}
                  </Link>
                  <div className="p-3 flex flex-col flex-1">
                    {p.isFeatured && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 mb-1">
                        <Star className="h-3 w-3 fill-amber-500 text-amber-500" /> UNGGULAN
                      </span>
                    )}
                    <Link href={`/${site.slug}/${p.slug}`} className="font-semibold text-sm text-gray-900 line-clamp-2 hover:underline">
                      {p.name}
                    </Link>
                    {p.category?.name && <span className="text-[10px] text-gray-400 mt-0.5">{p.category.name}</span>}
                    <div className="mt-1.5 text-sm font-bold" style={{ color: site.gradient[0] }}>{priceText(p)}</div>
                    {p.location && (
                      <div className="flex items-center gap-1 text-[11px] text-gray-500 mt-1">
                        <MapPin className="h-3 w-3" /> {p.location}
                      </div>
                    )}
                    <a
                      href={waMeLink(waTarget, waText)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2.5 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white px-3 py-2 rounded-lg"
                      style={{ backgroundImage: `linear-gradient(135deg, ${site.gradient[0]}, ${site.gradient[1]})` }}
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> Tanya via WA
                    </a>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>

      <footer className="border-t border-gray-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 py-6 text-center text-xs text-gray-500">
          {site.name} — bagian dari <span className="font-semibold text-gray-700">PT. Smart Global Mandiri</span>. Hubungi admin: <a href={waMeLink(ADMIN_WA, heroWaText)} target="_blank" rel="noopener noreferrer" className="underline">0821-2215-4618</a>.
        </div>
      </footer>
    </div>
  )
}
