'use client'

import { useEffect, useState } from 'react'
import { ChevronRight, ChevronDown, Flame, X } from 'lucide-react'

interface Slide {
  title: string
  subtitle: string
  cta: string
  bg: string
  emoji: string
}

interface PromoConfig {
  flashSale?: {
    title: string
    subtitle: string
    productIds: string[]
    isActive: boolean
  }
  gratisOngkir?: {
    title: string
    subtitle: string
    minPurchase: number
    isActive: boolean
  }
}

const DEFAULT_SLIDES: Slide[] = [
  {
    title: 'PT. SMART GLOBAL MANDIRI',
    subtitle: 'Solusi Lengkap Kebutuhan Rumah, Kantor & Bisnis Anda',
    cta: 'Jelajahi Produk',
    bg: 'from-cyan-500 via-blue-600 to-purple-600',
    emoji: '🚀',
  },
  {
    title: 'SMART SECURITY & COMMUNICATION',
    subtitle: 'CCTV, Smart Door Lock, PABX, Intercom, Nursecall — Garansi Resmi',
    cta: 'Lihat Produk',
    bg: 'from-indigo-600 via-blue-600 to-cyan-500',
    emoji: '🛡️',
  },
  {
    title: 'PRODUK UNGGULAN LOKAL',
    subtitle: 'Ina Cookies, Rendang Padang, Gamis Premium — Kualitas Terjamin',
    cta: 'Belanja Sekarang',
    bg: 'from-purple-600 via-pink-500 to-orange-400',
    emoji: '🌿',
  },
]

export function Hero() {
  const [idx, setIdx] = useState(0)
  const [slides, setSlides] = useState<Slide[]>(DEFAULT_SLIDES)
  const [promo, setPromo] = useState<PromoConfig>({})
  const [expanded, setExpanded] = useState<'flash' | 'ongkir' | null>(null)
  const [flashProducts, setFlashProducts] = useState<any[]>([])

  // Load slides + promo config from site_content
  useEffect(() => {
    fetch('/api/site-content?section=hero').then(async r => {
      if (r.ok) {
        const data = await r.json()
        if (data.data?.slides?.length) setSlides(data.data.slides)
      }
    }).catch(() => {})
    fetch('/api/site-content?section=promo').then(async r => {
      if (r.ok) {
        const data = await r.json()
        if (data.data) setPromo(data.data)
      }
    }).catch(() => {})
  }, [])

  // Auto-rotate slides
  useEffect(() => {
    const t = setInterval(() => {
      setIdx(i => (i + 1) % slides.length)
    }, 5000)
    return () => clearInterval(t)
  }, [slides.length])

  // Load flash sale products when expanded
  useEffect(() => {
    if (expanded === 'flash' && promo.flashSale?.productIds?.length && flashProducts.length === 0) {
      fetch('/api/products?limit=200').then(async r => {
        const data = await r.json()
        const filtered = (data.products || []).filter((p: any) =>
          promo.flashSale!.productIds.includes(p.id)
        )
        setFlashProducts(filtered)
      }).catch(() => {})
    }
  }, [expanded, promo.flashSale?.productIds])

  const slide = slides[idx] || DEFAULT_SLIDES[0]
  const flashActive = promo.flashSale?.isActive !== false
  const ongkirActive = promo.gratisOngkir?.isActive !== false

  return (
    <section className="container mx-auto px-4 py-2">
      <div className="grid lg:grid-cols-4 gap-2">
        {/* Main banner — ramping */}
        <div className={`lg:col-span-3 relative overflow-hidden rounded-lg bg-gradient-to-br ${slide.bg} text-white p-4 sm:p-6 min-h-[120px] sm:min-h-[180px] transition-all duration-500`}>
          <div className="relative z-10 max-w-md">
            <div className="text-2xl sm:text-3xl mb-1">{slide.emoji}</div>
            <h2 className="text-base sm:text-xl font-bold mb-1 leading-tight">{slide.title}</h2>
            <p className="text-[11px] sm:text-sm opacity-90 mb-2 line-clamp-2">{slide.subtitle}</p>
            <button className="bg-white text-gray-900 font-bold text-[11px] sm:text-xs px-3 py-1.5 rounded-full hover:bg-yellow-300 transition-colors inline-flex items-center gap-1">
              {slide.cta} <ChevronRight className="h-3 w-3" />
            </button>
          </div>
          {/* Dots */}
          <div className="absolute bottom-3 left-4 sm:left-6 flex gap-1 z-10">
            {slides.map((_, i) => (
              <button
                key={i}
                onClick={() => setIdx(i)}
                className={`h-1 rounded-full transition-all ${i === idx ? 'w-5 bg-white' : 'w-1 bg-white/50'}`}
                aria-label={`Slide ${i+1}`}
              />
            ))}
          </div>
        </div>

        {/* Side promo — ramping + clickable */}
        <div className="hidden lg:flex flex-col gap-2">
          <button
            onClick={() => setExpanded(expanded === 'flash' ? null : 'flash')}
            className={`flex-1 bg-gradient-to-br from-green-500 to-emerald-600 text-white rounded-lg p-3 flex flex-col justify-between min-h-[85px] text-left transition-all hover:scale-[1.02] ${!flashActive ? 'opacity-50' : ''}`}
          >
            <div>
              <div className="text-xl mb-0.5">⚡</div>
              <h3 className="font-bold text-xs leading-tight">{promo.flashSale?.title || 'Flash Sale'}</h3>
              <p className="text-[10px] opacity-90 mt-0.5 line-clamp-1">{promo.flashSale?.subtitle || 'Promo jam terbatas setiap hari'}</p>
            </div>
            <div className="bg-white/20 rounded px-2 py-0.5 text-center text-[10px] font-bold flex items-center justify-center gap-1">
              {expanded === 'flash' ? (
                <>Tutup <ChevronDown className="h-3 w-3" /></>
              ) : (
                <>Lihat Produk <ChevronRight className="h-3 w-3" /></>
              )}
            </div>
          </button>
          <button
            onClick={() => setExpanded(expanded === 'ongkir' ? null : 'ongkir')}
            className={`flex-1 bg-gradient-to-br from-yellow-400 to-orange-500 text-white rounded-lg p-3 flex flex-col justify-between min-h-[85px] text-left transition-all hover:scale-[1.02] ${!ongkirActive ? 'opacity-50' : ''}`}
          >
            <div>
              <div className="text-xl mb-0.5">🚚</div>
              <h3 className="font-bold text-xs leading-tight">{promo.gratisOngkir?.title || 'Gratis Ongkir'}</h3>
              <p className="text-[10px] opacity-90 mt-0.5 line-clamp-1">
                Min. belanja Rp {(promo.gratisOngkir?.minPurchase || 500000).toLocaleString('id-ID')}
              </p>
            </div>
            <div className="bg-white/20 rounded px-2 py-0.5 text-center text-[10px] font-bold flex items-center justify-center gap-1">
              {expanded === 'ongkir' ? (
                <>Tutup <ChevronDown className="h-3 w-3" /></>
              ) : (
                <>Detail <ChevronRight className="h-3 w-3" /></>
              )}
            </div>
          </button>
        </div>
      </div>

      {/* Flash Sale strip (mobile + desktop) — ramping */}
      <button
        onClick={() => setExpanded(expanded === 'flash' ? null : 'flash')}
        className="mt-2 w-full bg-gradient-to-r from-cyan-600 via-blue-600 to-purple-600 text-white rounded-lg p-2 flex items-center justify-between hover:scale-[1.005] transition-transform"
      >
        <div className="flex items-center gap-2">
          <Flame className="h-4 w-4 animate-pulse" />
          <span className="font-bold text-xs sm:text-sm">⚡ FLASH SALE</span>
          <span className="text-[10px] hidden sm:inline opacity-90">· Berakhir dalam</span>
        </div>
        <div className="flex items-center gap-2">
          <CountdownTimer />
          <ChevronDown className={`h-3 w-3 transition-transform ${expanded === 'flash' ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {/* Mobile buttons for Flash Sale & Gratis Ongkir */}
      <div className="lg:hidden grid grid-cols-2 gap-2 mt-2">
        <button
          onClick={() => setExpanded(expanded === 'flash' ? null : 'flash')}
          className="bg-gradient-to-br from-green-500 to-emerald-600 text-white rounded-lg p-2 text-left"
        >
          <div className="font-bold text-xs">⚡ Flash Sale</div>
          <div className="text-[9px] opacity-90 line-clamp-1">Klik untuk lihat produk</div>
        </button>
        <button
          onClick={() => setExpanded(expanded === 'ongkir' ? null : 'ongkir')}
          className="bg-gradient-to-br from-yellow-400 to-orange-500 text-white rounded-lg p-2 text-left"
        >
          <div className="font-bold text-xs">🚚 Gratis Ongkir</div>
          <div className="text-[9px] opacity-90 line-clamp-1">Min. Rp {(promo.gratisOngkir?.minPurchase || 500000).toLocaleString('id-ID')}</div>
        </button>
      </div>

      {/* Expandable Flash Sale panel */}
      {expanded === 'flash' && (
        <div className="mt-2 bg-white rounded-lg border-2 border-green-300 shadow-lg overflow-hidden animate-slide-up">
          <div className="bg-gradient-to-r from-green-500 to-emerald-600 text-white p-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4" />
              <span className="font-bold text-xs">{promo.flashSale?.title || '⚡ Flash Sale Products'}</span>
            </div>
            <button onClick={() => setExpanded(null)} className="hover:bg-white/20 rounded p-1">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="p-2 max-h-[280px] overflow-y-auto">
            {flashActive && flashProducts.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                {flashProducts.map(p => (
                  <a
                    key={p.id}
                    href={`/produk/${p.slug}`}
                    className="block bg-white border border-gray-100 rounded-lg overflow-hidden hover:shadow-md transition-shadow"
                  >
                    <div className="aspect-square bg-gray-50 overflow-hidden">
                      {p.imageUrl ? (
                        <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-2xl">📦</div>
                      )}
                    </div>
                    <div className="p-1.5">
                      <div className="text-[10px] font-semibold text-gray-900 line-clamp-2 leading-tight min-h-[28px]">{p.name}</div>
                      <div className="text-[10px] font-bold text-red-600 mt-0.5">
                        Rp {p.price.toLocaleString('id-ID')}
                      </div>
                      {p.originalPrice && p.originalPrice > p.price && (
                        <div className="text-[9px] text-gray-400 line-through">
                          Rp {p.originalPrice.toLocaleString('id-ID')}
                        </div>
                      )}
                    </div>
                  </a>
                ))}
              </div>
            ) : flashActive && promo.flashSale?.productIds?.length === 0 ? (
              <div className="text-center py-6 text-xs text-gray-500">
                <Flame className="h-6 w-6 mx-auto mb-1 opacity-30" />
                Belum ada produk dipilih untuk Flash Sale.<br/>
                <span className="text-[10px]">Admin → Konten Website → Promo Produk untuk pilih produk.</span>
              </div>
            ) : flashActive && flashProducts.length === 0 ? (
              <div className="text-center py-6 text-xs text-gray-500">
                <div className="animate-pulse">Memuat produk Flash Sale...</div>
              </div>
            ) : (
              <div className="text-center py-6 text-xs text-gray-500">
                Flash Sale sedang nonaktif. Aktifkan di Admin → Konten Website → Promo Produk.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Expandable Gratis Ongkir panel */}
      {expanded === 'ongkir' && (
        <div className="mt-2 bg-white rounded-lg border-2 border-yellow-300 shadow-lg overflow-hidden animate-slide-up">
          <div className="bg-gradient-to-r from-yellow-400 to-orange-500 text-white p-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-base">🚚</span>
              <span className="font-bold text-xs">{promo.gratisOngkir?.title || 'Gratis Ongkir'}</span>
            </div>
            <button onClick={() => setExpanded(null)} className="hover:bg-white/20 rounded p-1">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="p-3 text-xs space-y-2">
            <div className="bg-yellow-50 rounded p-2">
              <div className="font-bold text-yellow-800">{promo.gratisOngkir?.subtitle || 'Gratis ongkir untuk pembelian minimal:'}</div>
              <div className="text-lg font-bold text-orange-600 mt-1">
                Rp {(promo.gratisOngkir?.minPurchase || 500000).toLocaleString('id-ID')}
              </div>
            </div>
            <ul className="text-gray-700 space-y-1 text-[11px]">
              <li>✅ Berlaku untuk semua kategori produk</li>
              <li>✅ Estimasi 1-3 hari kerja (Jabodetabek)</li>
              <li>✅ Estimasi 3-7 hari kerja (luar kota)</li>
              <li>✅ Otomatis dihitung saat checkout</li>
            </ul>
            <a
              href="#products"
              onClick={() => setExpanded(null)}
              className="block text-center bg-orange-500 text-white text-xs font-bold py-2 rounded hover:bg-orange-600 mt-2"
            >
              🛒 Belanja Sekarang
            </a>
          </div>
        </div>
      )}
    </section>
  )
}

function CountdownTimer() {
  const [s, setS] = useState(0)
  useEffect(() => {
    const target = new Date()
    target.setHours(23, 59, 59, 0)
    const t = setInterval(() => {
      const diff = Math.max(0, Math.floor((target.getTime() - Date.now()) / 1000))
      setS(diff)
    }, 1000)
    return () => clearInterval(t)
  }, [])

  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const fmt = (n: number) => String(n).padStart(2, '0')

  return (
    <div className="flex items-center gap-0.5">
      {[h, m, sec].map((v, i) => (
        <div key={i} className="flex items-center gap-0.5">
          <span className="bg-black/30 rounded px-1 py-0.5 font-mono font-bold text-[10px] sm:text-xs min-w-[22px] text-center">
            {fmt(v)}
          </span>
          {i < 2 && <span className="font-bold text-[10px]">:</span>}
        </div>
      ))}
    </div>
  )
}
