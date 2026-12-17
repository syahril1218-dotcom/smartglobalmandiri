'use client'
import { useState, useMemo } from 'react'
import {
  Megaphone, Search, Smartphone, Shield, Rocket, Home, Shirt, Sparkles,
  Crown, Star, MapPin, ArrowRight, Tag, Package, Eye, ShoppingBag, FolderOpen
} from 'lucide-react'
import type { ShowcaseItem } from './dummy-products'
import { CardShare } from '@/components/card-share'
import { PageShareBar } from '@/components/share-links'
import { KndButton } from '@/components/shared/knd-button'
import { waRuangIklanGenericText } from '@/lib/wa-message'

// Fallback icon utk kategori dinamis (kalau nama kategori tidak cocok dgn preset di bawah).
// Icon default = FolderOpen (netral, cocok utk semua kategori).
const ICON_BY_KEYWORD: Array<{ keys: string[]; icon: any }> = [
  { keys: ['telepon', 'telephone', 'phone', 'pabx'], icon: Smartphone },
  { keys: ['nursecall', 'nurse', 'medis'], icon: Shield },
  { keys: ['reparasi', 'service', 'servis', 'jasa', 'otomotif', 'mobil', 'motor'], icon: Rocket },
  { keys: ['rumah', 'villa', 'kayu', 'properti', 'rumah kayu'], icon: Home },
  { keys: ['fashion', 'baju', 'kaos', 'sepatu', 'tas'], icon: Shirt },
  { keys: ['kecantikan', 'kosmetik', 'skincare', 'lipstik', 'beauty'], icon: Sparkles },
  { keys: ['makanan', 'makan', 'food', 'kuliner'], icon: ShoppingBag },
  { keys: ['elektronik', 'elektronik', 'gadget'], icon: Smartphone },
]

function pickIcon(label: string) {
  const l = label.toLowerCase()
  for (const { keys, icon } of ICON_BY_KEYWORD) {
    if (keys.some(k => l.includes(k))) return icon
  }
  return FolderOpen
}

// Default fallback kategori (kalau API categories kosong/gagal load) — supaya page tetap jalan.
const FALLBACK_KATEGORI = [
  { id: 'telepon', label: 'Telepon', icon: Smartphone, count: 0 },
  { id: 'nursecall', label: 'Nursecall', icon: Shield, count: 0 },
  { id: 'reparasi', label: 'Reparasi', icon: Rocket, count: 0 },
  { id: 'rumah', label: 'Rumah', icon: Home, count: 0 },
  { id: 'fashion', label: 'Fashion', icon: Shirt, count: 0 },
  { id: 'kecantikan', label: 'Kecantikan', icon: Sparkles, count: 0 },
  { id: 'lainlain', label: 'Lain-lain', icon: Package, count: 0 },
]

function formatRupiah(n: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n)
}

function fmtCount(n: number) {
  return new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
}

// URL share absolut per kartu, sesuai sumber produk.
function cardShareUrl(it: ShowcaseItem): string {
  const base = 'https://smartglobalmandiri.com'
  if (it.source === 'sgm') return `${base}/produk/${it.slug}`
  if (it.source === 'iklan') return `${base}/ruangiklan/${it.slug}`
  return `${base}/ruangiklan/contoh/${it.slug}`
}

export default function RuangIklanClient({ items, categories }: { items: ShowcaseItem[]; categories?: Array<{ id: string; label: string; count: number }> }) {
  const [activeKat, setActiveKat] = useState<string>('all')
  const [search, setSearch] = useState('')

  // Build kategori list dari dynamic API (sync dgn dashboard admin) + fallback kalau kosong.
  const KATEGORI = useMemo(() => {
    const dyn = (categories && categories.length > 0 ? categories : FALLBACK_KATEGORI).map(c => ({
      id: c.id,
      label: c.label,
      icon: pickIcon(c.label),
      count: c.count,
    }))
    return dyn
  }, [categories])

  const filtered = useMemo(() => items.filter(it => {
    const matchKat = activeKat === 'all' || it.category === activeKat
    const q = search.toLowerCase()
    const matchSearch = !search ||
      it.name.toLowerCase().includes(q) ||
      it.toko.toLowerCase().includes(q)
    return matchKat && matchSearch
  }), [items, activeKat, search])

  // hitung per kategori dari items (real-time count dari produk yg tampil)
  const countByKat = (kat: string) => items.filter(it => it.category === kat).length

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* === HEADER === */}
      <header className="sticky top-0 z-30 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-2 flex items-center justify-between gap-3">
          <a href="/ruangiklan" className="flex items-center gap-2 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center text-white font-black flex-shrink-0 text-sm">R</div>
            <div className="min-w-0">
              <div className="font-black text-gray-900 text-sm sm:text-base leading-tight truncate">Ruang Iklan</div>
              <div className="text-[10px] text-gray-500 leading-tight">SGM Store Marketplace</div>
            </div>
          </a>
          <div className="flex items-center gap-2">
            <a href="/" className="hidden sm:inline-flex text-xs text-gray-600 hover:text-indigo-600 px-3 py-2">Beranda</a>
            <a
              href="/ruangiklan/pasang-iklan"
              className="inline-flex items-center gap-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs sm:text-sm font-bold px-3 sm:px-4 py-2 rounded-full hover:scale-105 transition-transform shadow"
            >
              <Megaphone className="h-4 w-4" /> Pasang Iklan Gratis
            </a>
          </div>
        </div>
      </header>

      {/* === HERO BANNER (compact — agar kategori + produk terlihat saat first load) === */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-700 via-purple-700 to-pink-700 text-white">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-3 left-8 w-48 h-48 bg-purple-500 rounded-full blur-3xl"></div>
          <div className="absolute bottom-3 right-8 w-64 h-64 bg-pink-500 rounded-full blur-3xl"></div>
        </div>
        <div className="relative max-w-6xl mx-auto px-4 py-3 sm:py-5 text-center">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight mb-1">
            Ruang <span className="bg-gradient-to-r from-yellow-300 to-orange-400 bg-clip-text text-transparent">Iklan</span>
          </h1>
          <p className="text-xs sm:text-sm text-white/85 mb-3 max-w-2xl mx-auto">
            Temukan semua produk kebutuhan anda, dan dapatkan kualitas serta harga terbaik menanti anda
          </p>

          {/* Search */}
          <div className="relative max-w-md mx-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Cari produk atau toko..."
              className="w-full pl-10 pr-4 py-2 rounded-full border border-white/30 bg-white text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-300"
            />
          </div>

          {/* Share halaman ke medsos */}
          <div className="mt-3">
            <PageShareBar
              url="https://smartglobalmandiri.com/ruangiklan"
              text="Ruang Iklan SGM Store — Marketplace produk terlengkap. Pasang iklan GRATIS akan muncul di halaman Google ( SEO ) dan medsos anda, untuk dicari banyak Customer dan peluang CLOSING jauh lebih besar... pasang iklan sekarang juga link : https://smartglobalmandiri.com/ruangiklan"
              light
            />
          </div>
        </div>
      </section>

      {/* === CATEGORY PILLS === */}
      <section className="sticky top-[49px] z-20 bg-white/95 backdrop-blur border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-2">
          <div className="flex flex-wrap justify-center gap-2">
            <FilterBtn active={activeKat === 'all'} onClick={() => setActiveKat('all')}>Semua ({items.length})</FilterBtn>
            {KATEGORI.map(k => (
              <FilterBtn key={k.id} active={activeKat === k.id} onClick={() => setActiveKat(k.id)}>
                <k.icon className="h-3.5 w-3.5" /> {k.label} ({countByKat(k.id)})
              </FilterBtn>
            ))}
          </div>
        </div>
      </section>

      {/* === ACTIVE FILTER BAR === */}
      {(search || activeKat !== 'all') && (
        <div className="max-w-6xl mx-auto px-4 pt-3">
          <div className="bg-white rounded-lg px-3 py-2 flex items-center gap-2 text-xs border border-gray-200">
            <span className="text-gray-500">Filter aktif:</span>
            {search && (
              <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded">"{search}" <button onClick={() => setSearch('')} className="ml-1 font-bold">×</button></span>
            )}
            {activeKat !== 'all' && (
              <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded">
                {KATEGORI.find(k => k.id === activeKat)?.label}
                <button onClick={() => setActiveKat('all')} className="ml-1 font-bold">×</button>
              </span>
            )}
            <button onClick={() => { setSearch(''); setActiveKat('all') }} className="ml-auto text-gray-500 hover:text-indigo-600">Reset</button>
          </div>
        </div>
      )}

      {/* === PRODUCT GRID === */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg sm:text-xl font-black text-gray-900">
            {activeKat !== 'all' ? KATEGORI.find(k => k.id === activeKat)?.label : 'Semua Produk'}
          </h2>
          <span className="text-xs text-gray-500">{filtered.length} produk</span>
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-300">
            <Package className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 mb-4">Tidak ada produk untuk filter ini.</p>
            <button onClick={() => { setSearch(''); setActiveKat('all') }} className="text-indigo-600 font-bold text-sm">Reset filter</button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-3">
            {filtered.map(item => {
              const disc = item.originalPrice && item.originalPrice > item.price ? Math.round((1 - item.price / item.originalPrice) * 100) : 0
              return (
              <div
                key={item.id}
                className="group relative flex flex-col overflow-hidden rounded-lg bg-white border border-gray-200 transition-all duration-300 hover:border-brand hover:shadow-xl hover:-translate-y-0.5"
              >
                <a href={item.link} className="flex flex-col flex-1">
                {/* Image — 140px fixed, 360° Y-axis spin on hover (match sgm-store product-card) */}
                <div className="relative overflow-hidden bg-gray-50" style={{ height: '140px' }}>
                  {item.imageUrl ? (
                    <div className="flex items-center justify-center h-full w-full">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-contain spin-360-paused"
                        style={{ imageRendering: 'auto', transformStyle: 'preserve-3d', backfaceVisibility: 'visible' }}
                        onError={(e) => { ;(e.target as HTMLImageElement).src = `https://placehold.co/200x200/ee4d2d/white?text=${encodeURIComponent(item.name.slice(0, 20))}` }}
                      />
                    </div>
                  ) : (
                    <div className="flex h-full items-center justify-center text-gray-400 p-2">
                      <Package className="h-10 w-10" />
                    </div>
                  )}
                  {/* Shine effect on hover */}
                  <div className="absolute inset-0 bg-gradient-to-br from-white/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
                  {/* Discount badge top-left */}
                  {disc > 0 && (
                    <div className="absolute top-0 left-0 bg-brand text-white text-xs font-bold px-1.5 py-0.5 rounded-br-md">-{disc}%</div>
                  )}
                  {/* Featured/Premium badge top-right */}
                  {item.isPremium ? (
                    <div className="absolute top-0 right-0 bg-gradient-to-r from-yellow-500 to-orange-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-bl-md flex items-center gap-0.5">
                      <Crown className="h-2.5 w-2.5" /> PREMIUM
                    </div>
                  ) : item.isFeatured ? (
                    <div className="absolute top-0 right-0 bg-yellow-400 text-yellow-900 text-xs font-bold px-1.5 py-0.5 rounded-bl-md flex items-center gap-0.5">
                      <Star className="h-2.5 w-2.5 fill-yellow-900" /> FEATURED
                    </div>
                  ) : null}
                  {/* Source badge bottom-left */}
                  <span className={`absolute bottom-1 left-1 text-[8px] font-bold px-1.5 py-0.5 rounded ${item.source === 'sgm' ? 'bg-blue-600 text-white' : item.source === 'iklan' ? 'bg-indigo-600 text-white' : 'bg-gray-700 text-white'}`}>
                    {item.source === 'sgm' ? 'SGM' : item.source === 'iklan' ? 'SELLER' : 'CONTOH'}
                  </span>
                </div>
                {/* Content */}
                <div className="flex flex-1 flex-col p-2">
                  <div className="text-[10px] text-gray-500 mb-0.5 truncate flex items-center gap-0.5">
                    <Tag className="h-2.5 w-2.5 flex-shrink-0" /> {item.toko}
                  </div>
                  <h3 className="text-xs text-gray-700 line-clamp-2 min-h-[2rem] leading-tight mb-1.5">
                    {item.name}
                  </h3>
                  <div className="flex items-baseline gap-1 mb-1 mt-auto">
                    <span className="text-brand text-sm font-bold">{formatRupiah(item.price)}</span>
                    {disc > 0 && (
                      <span className="text-gray-400 text-[10px] line-through">{formatRupiah(item.originalPrice!)}</span>
                    )}
                  </div>
                  {item.lokasi && (
                    <div className="flex items-center gap-0.5 text-[10px] text-gray-400 mt-0.5 pl-12 pr-12">
                      <MapPin className="h-2.5 w-2.5" /> <span className="truncate">{item.lokasi.split(',')[0]}</span>
                    </div>
                  )}
                  {/* Views / engagement — iklan: viewCount real · sgm: soldCount real · dummy: Contoh */}
                  <div className="flex items-center gap-0.5 text-[9px] text-gray-400 mt-0.5 pl-12 pr-12">
                    {item.views != null ? (
                      <><Eye className="h-2.5 w-2.5" /> {fmtCount(item.views)} dilihat</>
                    ) : item.sold != null ? (
                      <><ShoppingBag className="h-2.5 w-2.5" /> {fmtCount(item.sold)} terjual</>
                    ) : (
                      <><Eye className="h-2.5 w-2.5" /> Contoh</>
                    )}
                  </div>
                </div>
                </a>
                {/* Share ke medsos — ditempatkan sebagai SAUDARA <a> (bukan di dalamnya)
                    supaya klik share tidak memicu navigasi kartu & HTML valid (no nested interactive). */}
                <div className="absolute bottom-1.5 left-1.5 z-10">
                  <KndButton size="sm" variant="outline" href={`/knd/${item.slug}`} label="KND" title="Lihat Kartu Nama Digital penjual" />
                </div>
                <div className="absolute bottom-1.5 right-1.5 z-10">
                  <CardShare
                    url={cardShareUrl(item)}
                    text={`${item.name} — ${formatRupiah(item.price)} | Ruang Iklan SGM Store`}
                  />
                </div>
              </div>
              )
            })}
          </div>
        )}
      </main>

      {/* === CTA: link ke pasang-iklan (TERPISAH, bukan form inline) === */}
      <section className="bg-gradient-to-r from-indigo-600 to-purple-600 py-10">
        <div className="max-w-4xl mx-auto px-4 text-center text-white">
          <h2 className="text-xl sm:text-2xl font-black mb-2">
            Mau produk Anda tampil di sini?
          </h2>
          <p className="text-white/85 mb-5 text-sm sm:text-base">
            Pasang iklan produk Anda <strong className="text-yellow-300">GRATIS</strong>. Paket Gratis, Featured 50K, atau Premium 100K.
          </p>
          <a
            href="/ruangiklan/pasang-iklan"
            className="inline-flex items-center gap-2 bg-white text-indigo-900 font-bold px-6 py-3 rounded-full hover:scale-105 transition-transform shadow-xl text-sm sm:text-base"
          >
            <Megaphone className="h-5 w-5" /> Promo Gratis Pasang Iklan <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </section>

      {/* === FOOTER === */}
      <footer className="bg-gray-900 text-gray-400 py-6 text-center text-xs">
        <div className="max-w-6xl mx-auto px-4">
          <p className="mb-1">Ruang Iklan SGM Store · PT. Smart Global Mandiri</p>
          <p>Marketplace produk · <a href="/ruangiklan/pasang-iklan" className="text-indigo-400 hover:underline">Pasang Iklan Gratis</a> · <a href="/" className="text-indigo-400 hover:underline">Beranda SGM Store</a></p>
        </div>
      </footer>

      {/* Floating WhatsApp */}
      <a
        href={`https://wa.me/6282122154618?text=${encodeURIComponent(waRuangIklanGenericText())}`}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-5 right-5 z-40 h-14 w-14 bg-green-500 hover:bg-green-600 rounded-full shadow-2xl flex items-center justify-center text-white transition-transform hover:scale-110"
        aria-label="Chat WhatsApp"
      >
        <svg viewBox="0 0 24 24" className="h-7 w-7 fill-current">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
        </svg>
        <span className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 rounded-full animate-ping" />
        <span className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 rounded-full" />
      </a>
    </div>
  )
}

// === Sub-components ===
function FilterBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
        active ? 'bg-indigo-600 text-white border-indigo-600 shadow' : 'bg-white text-gray-700 border-gray-300 hover:border-indigo-400'
      }`}
    >
      {children}
    </button>
  )
}
