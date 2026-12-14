'use client'

/**
 * Landing sub-site (CariRuang / OtoHub / Ruang Iklan + site dinamis) — client component.
 *
 * Visual parity dengan ruang-iklan-client.tsx (Ruang Iklan): sticky header, hero gradient,
 * category pills, active filter bar, product grid (kartu 140px spin-360 hover + badge + KND/share),
 * CTA, footer, floating WA. Dibedakan hanya corak (gradient per-site) + logo (SiteLogo3D 3D berputar).
 *
 * PURE client — import hanya dari sub-sites.ts + wa-message.ts + komponen pure (no db).
 */
import { useState, useMemo, useEffect } from 'react'
import {
  MessageCircle, MapPin, Search, Star, Crown, Eye, ShoppingBag,
  Megaphone, Package, ArrowRight, Tag, BadgeCheck,
} from 'lucide-react'
import Link from 'next/link'
import type { SubSiteTheme } from '@/lib/sub-sites'
import { waMeLink, PUBLIC_BASE_URL } from '@/lib/sub-sites'
import { waSiteText, ADMIN_WA } from '@/lib/wa-message'
import { formatIDR } from '@/lib/format'
import { CardShare } from '@/components/card-share'
import { PageShareBar } from '@/components/share-links'
import { SiteLogo3D } from './site-logo-3d'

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
  isPremium?: boolean | null
  rating: number
  soldCount: number
  viewCount?: number | null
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

function fmtCount(n: number) {
  return new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
}

export function SiteLandingClient({
  site,
  products,
}: {
  site: SubSiteTheme
  products: SiteProductClient[]
}) {
  const [allProducts, setAllProducts] = useState<SiteProductClient[]>(products)
  const [total, setTotal] = useState<number>(products.length)
  const [loadingMore, setLoadingMore] = useState(false)
  const [q, setQ] = useState('')
  const [activeKat, setActiveKat] = useState<string>('all')
  const landingUrl = `${PUBLIC_BASE_URL}${site.path}`
  const heroWaText = `${site.greeting}, saya mau tanya produk di ${site.name}, link ${landingUrl}. Apakah tersedia?`

  // Fetch total produk (untuk tombol "Load More" — tampilkan kalau allProducts < total).
  // sort=featured → orderBy isFeatured desc, createdAt desc (match fetchSiteProducts server-side).
  useEffect(() => {
    fetch(`/api/products?siteId=${encodeURIComponent(site.slug)}&sort=featured&limit=1`)
      .then(r => r.json())
      .then(d => { if (typeof d.total === 'number') setTotal(d.total) })
      .catch(() => {})
  }, [site.slug])

  // Load More — append 24 produk berikutnya (page 2, 3, 4...). Pakai API sort=featured
  // supaya urutan konsisten dgn initial server-side fetch (isFeatured dulu, lalu createdAt).
  const loadMore = async () => {
    setLoadingMore(true)
    try {
      const res = await fetch(`/api/products?siteId=${encodeURIComponent(site.slug)}&sort=featured&limit=24&offset=${allProducts.length}`)
      const d = await res.json()
      if (Array.isArray(d.products) && d.products.length > 0) {
        setAllProducts(prev => [...prev, ...d.products])
      }
      if (typeof d.total === 'number') setTotal(d.total)
    } catch { /* ignore — tombol tetap ada untuk retry */ }
    setLoadingMore(false)
  }

  // Kategori dinamis dari produk (group by category.name, skip null).
  const kategori = useMemo(() => {
    const map = new Map<string, number>()
    for (const p of allProducts) {
      const k = p.category?.name
      if (!k) continue
      map.set(k, (map.get(k) || 0) + 1)
    }
    return Array.from(map.entries()).map(([name, count]) => ({ id: name, label: name, count }))
  }, [allProducts])

  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase()
    return allProducts.filter((p) => {
      const matchKat = activeKat === 'all' || p.category?.name === activeKat
      const matchSearch = !ql || `${p.name} ${p.cpToko ?? ''} ${p.shortDesc ?? ''} ${p.category?.name ?? ''}`.toLowerCase().includes(ql)
      return matchKat && matchSearch
    })
  }, [allProducts, q, activeKat])

  const shareText = `${site.name} — ${site.tagline} | Smart Global Mandiri. Lihat produk di ${landingUrl}`

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* === HEADER (sticky — match Ruang Iklan) === */}
      <header className="sticky top-0 z-30 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-2 flex items-center justify-between gap-3">
          <a href={site.path} className="flex items-center gap-2 min-w-0">
            <SiteLogo3D site={site} size={32} />
            <div className="min-w-0">
              <div className="font-black text-gray-900 text-sm sm:text-base leading-tight truncate">{site.name}</div>
              <div className="text-[10px] text-gray-500 leading-tight">SGM Store Marketplace</div>
            </div>
          </a>
          <div className="flex items-center gap-2">
            <a href="/" className="hidden sm:inline-flex text-xs text-gray-600 hover:text-gray-900 px-3 py-2">Beranda</a>
            <a
              href={`${site.path}/pasang-iklan`}
              className="inline-flex items-center gap-1.5 text-white text-xs sm:text-sm font-bold px-3 sm:px-4 py-2 rounded-full hover:scale-105 transition-transform shadow"
              style={{ backgroundImage: `linear-gradient(135deg, ${site.gradient[0]}, ${site.gradient[1]})` }}
            >
              <Megaphone className="h-4 w-4" /> Pasang Iklan
            </a>
          </div>
        </div>
      </header>

      {/* === HERO BANNER (gradient per-site + logo 3D berputar) === */}
      <section className={`relative overflow-hidden bg-gradient-to-br ${site.gradientClass} text-white`}>
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-3 left-8 w-48 h-48 rounded-full blur-3xl" style={{ background: site.gradient[0] }} />
          <div className="absolute bottom-3 right-8 w-64 h-64 rounded-full blur-3xl" style={{ background: site.gradient[1] }} />
        </div>
        <div className="relative max-w-6xl mx-auto px-4 py-4 sm:py-6 flex flex-col sm:flex-row items-center gap-5">
          {/* Logo 3D berputar 360° (kiri→kanan) */}
          <SiteLogo3D site={site} size={88} className="shrink-0 drop-shadow-2xl" />
          <div className="text-center sm:text-left flex-1">
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight mb-1 drop-shadow">{site.name}</h1>
            <p className="text-xs sm:text-sm text-white/85 mb-3 max-w-2xl">{site.tagline}</p>
            <div className="relative max-w-md mx-auto sm:mx-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Cari produk atau toko..."
                className="w-full pl-10 pr-4 py-2 rounded-full border border-white/30 bg-white text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-white/70"
              />
            </div>
            <div className="mt-3 flex justify-center sm:justify-start">
              <PageShareBar url={landingUrl} text={shareText} light />
            </div>
          </div>
        </div>
      </section>

      {/* === CATEGORY PILLS (sticky — match Ruang Iklan) === */}
      {kategori.length > 0 && (
        <section className="sticky top-[49px] z-20 bg-white/95 backdrop-blur border-b border-gray-200">
          <div className="max-w-6xl mx-auto px-4 py-2">
            <div className="flex flex-wrap justify-center gap-2">
              <FilterBtn active={activeKat === 'all'} onClick={() => setActiveKat('all')} theme={site.gradient[0]}>
                Semua ({allProducts.length})
              </FilterBtn>
              {kategori.map((k) => (
                <FilterBtn key={k.id} active={activeKat === k.id} onClick={() => setActiveKat(k.id)} theme={site.gradient[0]}>
                  {k.label} ({k.count})
                </FilterBtn>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* === ACTIVE FILTER BAR === */}
      {(q || activeKat !== 'all') && (
        <div className="max-w-6xl mx-auto px-4 pt-3">
          <div className="bg-white rounded-lg px-3 py-2 flex items-center gap-2 text-xs border border-gray-200">
            <span className="text-gray-500">Filter aktif:</span>
            {q && (
              <span className="px-2 py-0.5 rounded" style={{ background: `${site.gradient[0]}1a`, color: site.gradient[0] }}>
                &ldquo;{q}&rdquo; <button onClick={() => setQ('')} className="ml-1 font-bold">×</button>
              </span>
            )}
            {activeKat !== 'all' && (
              <span className="px-2 py-0.5 rounded" style={{ background: `${site.gradient[0]}1a`, color: site.gradient[0] }}>
                {activeKat} <button onClick={() => setActiveKat('all')} className="ml-1 font-bold">×</button>
              </span>
            )}
            <button onClick={() => { setQ(''); setActiveKat('all') }} className="ml-auto text-gray-500 hover:text-gray-900">Reset</button>
          </div>
        </div>
      )}

      {/* === PRODUCT GRID (match Ruang Iklan card design) === */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg sm:text-xl font-black text-gray-900">
            {activeKat !== 'all' ? activeKat : `Produk ${site.name}`}
          </h2>
          <span className="text-xs text-gray-500">{filtered.length} produk</span>
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-300">
            <Package className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 mb-1">Tidak ada produk untuk filter ini.</p>
            <p className="text-xs text-gray-400 mb-4">Belum ada produk di {site.name}.</p>
            <button onClick={() => { setQ(''); setActiveKat('all') }} className="font-bold text-sm" style={{ color: site.gradient[0] }}>Reset filter</button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-3">
            {filtered.map((p) => {
              const disc = p.originalPrice && p.originalPrice > p.price ? Math.round((1 - p.price / p.originalPrice) * 100) : 0
              const waText = waSiteText(site.slug, p.name, p.slug)
              const waTarget = p.cpWhatsapp || ADMIN_WA
              const toko = p.cpToko || site.name
              const link = `/${site.slug}/${p.slug}`
              return (
                <div
                  key={p.id}
                  className="group relative flex flex-col overflow-hidden rounded-lg bg-white border border-gray-200 transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5"
                  style={{ ['--brand' as string]: site.gradient[0] }}
                >
                  <a href={link} className="flex flex-col flex-1">
                    {/* Image — 140px, spin-360 Y on hover (match Ruang Iklan + sgm-store) */}
                    <div className="relative overflow-hidden bg-gray-50" style={{ height: '140px' }}>
                      {p.imageUrl ? (
                        <div className="flex items-center justify-center h-full w-full">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            loading="lazy"
                            className="h-full w-full object-contain spin-360-paused"
                            style={{ imageRendering: 'auto', transformStyle: 'preserve-3d', backfaceVisibility: 'visible' }}
                            onError={(e) => { ;(e.target as HTMLImageElement).src = `https://placehold.co/200x200/ee4d2d/white?text=${encodeURIComponent(p.name.slice(0, 20))}` }}
                          />
                        </div>
                      ) : (
                        <div className={`flex h-full items-center justify-center text-white/70 bg-gradient-to-br ${site.gradientClass}`}>
                          <span className="text-3xl font-black opacity-50">{site.monogram}</span>
                        </div>
                      )}
                      {/* Shine on hover */}
                      <div className="absolute inset-0 bg-gradient-to-br from-white/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
                      {/* Discount badge */}
                      {disc > 0 && (
                        <div className="absolute top-0 left-0 text-white text-xs font-bold px-1.5 py-0.5 rounded-br-md" style={{ background: site.gradient[0] }}>-{disc}%</div>
                      )}
                      {/* Featured/Premium badge */}
                      {p.isPremium ? (
                        <div className="absolute top-0 right-0 bg-gradient-to-r from-yellow-500 to-orange-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-bl-md flex items-center gap-0.5">
                          <Crown className="h-2.5 w-2.5" /> PREMIUM
                        </div>
                      ) : p.isFeatured ? (
                        <div className="absolute top-0 right-0 bg-yellow-400 text-yellow-900 text-xs font-bold px-1.5 py-0.5 rounded-bl-md flex items-center gap-0.5">
                          <Star className="h-2.5 w-2.5 fill-yellow-900" /> FEATURED
                        </div>
                      ) : null}
                      {/* Toko badge bottom-left */}
                      <span className="absolute bottom-1 left-1 text-[8px] font-bold px-1.5 py-0.5 rounded text-white" style={{ background: site.gradient[1] }}>
                        {toko.slice(0, 12)}
                      </span>
                    </div>
                    {/* Content */}
                    <div className="flex flex-1 flex-col p-2">
                      <div className="text-[10px] text-gray-500 mb-0.5 truncate flex items-center gap-0.5">
                        <Tag className="h-2.5 w-2.5 flex-shrink-0" /> {toko}
                      </div>
                      <h3 className="text-xs text-gray-700 line-clamp-2 min-h-[2rem] leading-tight mb-1.5">{p.name}</h3>
                      <div className="flex items-baseline gap-1 mb-1 mt-auto">
                        <span className="text-sm font-bold" style={{ color: site.gradient[0] }}>{priceText(p)}</span>
                        {disc > 0 && <span className="text-gray-400 text-[10px] line-through">{formatIDR(p.originalPrice!)}</span>}
                      </div>
                      {p.location && (
                        <div className="flex items-center gap-0.5 text-[10px] text-gray-400 mt-0.5 pr-12">
                          <MapPin className="h-2.5 w-2.5" /> <span className="truncate">{p.location.split(',')[0]}</span>
                        </div>
                      )}
                      {/* Engagement — viewCount real · soldCount fallback */}
                      <div className="flex items-center gap-0.5 text-[9px] text-gray-400 mt-0.5 pr-12">
                        {p.viewCount != null && p.viewCount > 0 ? (
                          <><Eye className="h-2.5 w-2.5" /> {fmtCount(p.viewCount)} dilihat</>
                        ) : p.soldCount > 0 ? (
                          <><ShoppingBag className="h-2.5 w-2.5" /> {fmtCount(p.soldCount)} terjual</>
                        ) : (
                          <><BadgeCheck className="h-2.5 w-2.5" /> {site.name}</>
                        )}
                      </div>
                    </div>
                  </a>
                  {/* KND + Share (saudara <a>, HTML valid) */}
                  <div className="absolute bottom-1.5 left-1.5 z-10">
                    <a
                      href={waMeLink(waTarget, waText)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-white px-2 py-1 rounded-md hover:scale-105 transition-transform"
                      style={{ backgroundImage: `linear-gradient(135deg, ${site.gradient[0]}, ${site.gradient[1]})` }}
                      title={`Tanya ${p.name} via WhatsApp`}
                    >
                      <MessageCircle className="h-3 w-3" /> WA
                    </a>
                  </div>
                  <div className="absolute bottom-1.5 right-1.5 z-10">
                    <CardShare url={`${PUBLIC_BASE_URL}${link}`} text={`${p.name} — ${priceText(p)} | ${site.name}`} />
                  </div>
                </div>
              )
            })}
          </div>
        )}
        {/* Load More — tampilkan semua produk (page 2, 3, 4...). Hidden saat filter/search aktif
            (saat filter, user lihat subset dari produk yg sudah di-load; Load More tetap load semua kategori). */}
        {activeKat === 'all' && !q.trim() && allProducts.length < total && (
          <div className="flex justify-center mt-6 mb-2">
            <button
              onClick={loadMore}
              disabled={loadingMore}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-bold text-white shadow-lg hover:scale-105 transition-transform disabled:opacity-60"
              style={{ backgroundImage: `linear-gradient(135deg, ${site.gradient[0]}, ${site.gradient[1]})` }}
            >
              {loadingMore ? 'Memuat...' : `Tampilkan lebih banyak (${total - allProducts.length} produk lagi)`}
            </button>
          </div>
        )}
      </main>

      {/* === CTA: pasang iklan / tanya admin === */}
      <section className="py-10" style={{ backgroundImage: `linear-gradient(135deg, ${site.gradient[0]}, ${site.gradient[1]})` }}>
        <div className="max-w-4xl mx-auto px-4 text-center text-white">
          <h2 className="text-xl sm:text-2xl font-black mb-2">Mau produk Anda tampil di {site.name}?</h2>
          <p className="text-white/85 mb-5 text-sm sm:text-base">
            Pasang iklan produk Anda sendiri secara GRATIS — isi form online 5 menit, admin akan approve. Marketplace {site.category} — SEO optimal, WA langsung ke penjual.
          </p>
          <a
            href={`${site.path}/pasang-iklan`}
            className="inline-flex items-center gap-2 bg-white font-bold px-6 py-3 rounded-full hover:scale-105 transition-transform shadow-xl text-sm sm:text-base"
            style={{ color: site.gradient[0] }}
          >
            <Megaphone className="h-5 w-5" /> Pasang Iklan GRATIS <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </section>

      {/* === FOOTER === */}
      <footer className="bg-gray-900 text-gray-400 py-6 text-center text-xs">
        <div className="max-w-6xl mx-auto px-4">
          <p className="mb-1">{site.name} · PT. Smart Global Mandiri</p>
          <p>Marketplace {site.category} · <a href={waMeLink(ADMIN_WA, heroWaText)} target="_blank" rel="noopener noreferrer" className="hover:underline" style={{ color: site.gradient[0] }}>Hubungi Admin</a> · <a href="/" className="hover:underline">Beranda SGM Store</a></p>
        </div>
      </footer>

      {/* Floating WhatsApp */}
      <a
        href={waMeLink(ADMIN_WA, heroWaText)}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-5 right-5 z-40 h-14 w-14 bg-green-500 hover:bg-green-600 rounded-full shadow-2xl flex items-center justify-center text-white transition-transform hover:scale-110"
        aria-label="Chat WhatsApp"
      >
        <svg viewBox="0 0 24 24" className="h-7 w-7 fill-current">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
        <span className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 rounded-full animate-ping" />
        <span className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 rounded-full" />
      </a>
    </div>
  )
}

// === Sub-components ===
function FilterBtn({ active, onClick, children, theme }: { active: boolean; onClick: () => void; children: React.ReactNode; theme: string }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
        active ? 'text-white border-transparent shadow' : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400'
      }`}
      style={active ? { background: theme, borderColor: theme } : undefined}
    >
      {children}
    </button>
  )
}
