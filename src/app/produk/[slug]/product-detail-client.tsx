'use client'

import { useState } from 'react'
import { Star, MapPin, MessageCircle, Share2, Check, Eye, X, Sparkles, Truck, ShieldCheck, Clock, Award } from 'lucide-react'
import { formatIDR, discountPercent } from '@/lib/format'
import { waProdukText } from '@/lib/wa-message'
import { shareProdukText } from '@/lib/share-text'
import { MAX_VISIBLE_KEYWORDS } from '@/lib/seo-text'
import { KndButton } from '@/components/shared/knd-button'

// Render deskripsi dgn parser ringan: "## " → H2, "### " → H3, "•"/"- " → bullet,
// baris kapital / berakhir ":" → heading. Bikin struktur visual menarik (besar-kecil font)
// tanpa dependency markdown renderer.
function DescriptionBody({ text }: { text: string }) {
  const lines = text.split('\n')
  return (
    <div className="space-y-1.5">
      {lines.map((line, i) => {
        const t = line.trim()
        if (!t) return <div key={i} className="h-1.5" />
        if (t.startsWith('## ')) return <h3 key={i} className="font-bold text-base text-gray-900 mt-3 mb-1">{t.slice(3)}</h3>
        if (t.startsWith('### ')) return <h4 key={i} className="font-bold text-sm text-gray-800 mt-2 mb-0.5">{t.slice(4)}</h4>
        if (t.startsWith('•') || t.startsWith('- ')) return <div key={i} className="flex gap-1.5 text-sm text-gray-600 pl-1"><span className="text-indigo-600 flex-shrink-0">•</span><span>{t.replace(/^[•-]\s*/, '')}</span></div>
        if (/^[A-Z0-9].{0,55}:$/.test(t) || /^[A-Z][A-Z\s&]{2,40}$/.test(t)) return <h3 key={i} className="font-bold text-sm text-gray-900 mt-3 uppercase tracking-wide">{t.replace(/:$/, '')}</h3>
        if (/^\d+\./.test(t)) return <div key={i} className="text-sm text-gray-600 pl-1">{t}</div>
        return <p key={i} className="text-sm text-gray-600 leading-relaxed">{t}</p>
      })}
    </div>
  )
}

interface Product {
  id: string
  name: string
  slug: string
  description?: string | null
  shortDesc?: string | null
  price: number
  originalPrice?: number | null
  imageUrl?: string | null
  stock: number
  soldCount: number
  rating: number
  reviewCount: number
  location?: string | null
  tipe?: string | null
  brand?: string | null
  seoH1?: string | null
  seoH2?: string | null
  seoH3?: string | null
  iklanHooked?: string | null
  seoKeywordsList?: string | null
  seoKeywordsVisible?: boolean
  spesifikasi?: string | null
  whatsappClosing?: string | null
  videoUrl?: string | null
  viewCount?: number
  category?: { id: number; name: string; slug: string } | null
}

interface RelatedProduct {
  id: string
  name: string
  slug: string
  price: number
  originalPrice?: number | null
  imageUrl?: string | null
  rating: number
  soldCount: number
  location?: string | null
  viewCount?: number
}

export function ProductDetailClient({ product, related }: { product: Product; related: RelatedProduct[] }) {
  const [videoClicked, setVideoClicked] = useState(false)
  const disc = discountPercent(product.price, product.originalPrice)
  const waText = waProdukText(product.name, product.slug)
  const waLink = `https://wa.me/6282122154618?text=${encodeURIComponent(waText)}`
  const shareText = shareProdukText(product)

  // Extract YouTube ID
  function getYouTubeId(url: string): string | null {
    const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/)
    return m ? m[1] : null
  }
  const ytId = product.videoUrl ? getYouTubeId(product.videoUrl) : null

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-cyan-600 via-blue-600 to-purple-600 text-white shadow-md sticky top-0 z-30">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2">
            <div className="h-8 w-8 bg-white rounded-lg flex items-center justify-center text-blue-600 font-bold">S</div>
            <div className="hidden sm:block">
              <div className="font-bold text-sm">SGM Store</div>
              <div className="text-[9px] opacity-90">PT. Smart Global Mandiri</div>
            </div>
          </a>
          <a href="/" className="text-xs bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-full transition-colors">
            ← Beranda
          </a>
        </div>
      </header>

      {/* Breadcrumb */}
      <div className="container mx-auto px-4 py-2 text-xs text-gray-500">
        <a href="/" className="hover:underline">Beranda</a>
        <span className="mx-1">/</span>
        {product.category && (
          <>
            <span>{product.category.name}</span>
            <span className="mx-1">/</span>
          </>
        )}
        <span className="text-gray-700">{product.name}</span>
      </div>

      {/* Product Detail */}
      <div className="container mx-auto px-4 py-4">
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="grid md:grid-cols-2 gap-0">
            {/* Image — tampilkan gambar ASLI ke customer (data URL OK untuk display) */}
            <div className="bg-gray-50 flex items-center justify-center p-4" style={{ maxHeight: '400px', minHeight: '300px' }}>
              {product.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="max-h-[350px] w-auto max-w-full object-contain rounded-lg"
                />
              ) : (
                <div className="text-gray-400 text-center p-8">{product.name}</div>
              )}
            </div>

            {/* Info */}
            <div className="p-4 sm:p-6 overflow-y-auto" style={{ maxHeight: '600px' }}>
              {product.category && (
                <span className="inline-block text-xs text-blue-600 font-semibold uppercase tracking-wider mb-1">
                  {product.category.name}
                </span>
              )}
              <h1 className="text-xl sm:text-2xl font-black text-gray-900 mb-3 leading-tight">
                {product.seoH1 || product.name}
              </h1>

              {/* Rating + Stats */}
              <div className="flex items-center gap-3 text-sm text-gray-500 mb-3 pb-3 border-b flex-wrap">
                <div className="flex items-center gap-1">
                  <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  <span className="font-bold text-gray-700">{product.rating.toFixed(1)}</span>
                  <span>({product.reviewCount} ulasan)</span>
                </div>
                <span className="text-gray-300">|</span>
                <span>Terjual {product.soldCount}</span>
                <span className="text-gray-300">|</span>
                <span className="flex items-center gap-0.5">
                  <Eye className="h-3.5 w-3.5 text-blue-500" />
                  {product.viewCount || 0} views
                </span>
                <span className="text-gray-300">|</span>
                <span className={product.stock > 0 ? 'text-green-600' : 'text-red-600'}>
                  {product.stock > 0 ? `Stok: ${product.stock}` : 'Stok Habis'}
                </span>
              </div>

              {/* Price */}
              <div className="bg-gray-50 p-3 rounded-lg mb-4">
                {(product as any).priceLabel || product.price === 0 ? (
                  <div className="flex items-center gap-2">
                    <span className="text-2xl sm:text-3xl font-bold text-orange-500">📞 {(product as any).priceLabel || 'Call for Price'}</span>
                    <span className="text-sm text-gray-500">Hubungi kami untuk harga terbaik</span>
                  </div>
                ) : (
                  <div className="flex items-baseline gap-3 flex-wrap">
                    <span className="text-2xl sm:text-3xl font-bold text-blue-600">{formatIDR(product.price)}</span>
                    {disc > 0 && product.originalPrice && (
                      <>
                        <span className="text-gray-400 line-through text-base">{formatIDR(product.originalPrice)}</span>
                        <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded animate-pulse">-{disc}% OFF</span>
                        <span className="text-green-600 text-sm font-semibold">Hemat {formatIDR(product.originalPrice - product.price)}</span>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Tipe & Brand */}
              {(product.tipe || product.brand) && (
                <div className="flex gap-4 mb-3 text-sm">
                  {product.tipe && <div><span className="text-gray-500">Tipe:</span> <span className="font-semibold text-gray-900">{product.tipe}</span></div>}
                  {product.brand && <div><span className="text-gray-500">Brand:</span> <span className="font-semibold text-gray-900">{product.brand}</span></div>}
                </div>
              )}

              {/* Short desc */}
              {product.shortDesc && <p className="text-sm text-gray-600 mb-4">{product.shortDesc}</p>}

              {/* Location */}
              {product.location && (
                <div className="flex items-center gap-1 text-xs text-gray-500 mb-4">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>Dikirim dari {product.location}</span>
                </div>
              )}

              {/* CTAs */}
              <div className="space-y-2 mb-4">
                <a href={waLink} target="_blank" rel="noopener noreferrer" className="flex w-full items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white font-bold py-3 rounded-lg transition-colors">
                  <MessageCircle className="h-5 w-5" /> Chat via WhatsApp · Pesan Sekarang
                </a>
                <button
                  type="button"
                  onClick={async () => {
                    const url = `https://smartglobalmandiri.com/produk/${product.slug}`
                    if (navigator.share) {
                      try {
                        await navigator.share({ title: product.name, text: shareText, url })
                        return
                      } catch { return }
                    }
                    window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank')
                  }}
                  className="flex w-full items-center justify-center gap-2 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white font-bold py-2.5 rounded-lg transition-all hover:shadow-lg text-sm"
                >
                  <Share2 className="h-4 w-4" /> Share ke WhatsApp
                </button>
                <KndButton href={`/knd/${product.slug}`} title="Lihat Kartu Nama Digital penjual (Basic/Medium/Premium/VIP)" className="w-full" />
              </div>

              {/* Iklan Hooked — promo mid-page (jika ada) */}
              {product.iklanHooked && (
                <div className="my-4 rounded-xl bg-gradient-to-r from-indigo-50 via-purple-50 to-pink-50 border border-indigo-200 p-4">
                  <div className="flex items-start gap-2">
                    <Sparkles className="h-5 w-5 text-indigo-600 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-gray-700 font-medium leading-relaxed whitespace-pre-wrap">{product.iklanHooked}</p>
                  </div>
                </div>
              )}

              {/* Description — heading pakai seoH2 (jika ada), body dgn parser H2/H3/bullet */}
              {product.description && (
                <div className="border-t pt-4">
                  <h2 className="font-bold text-base text-gray-900 mb-3 flex items-center gap-1.5">
                    <span className="w-1 h-4 bg-indigo-500 rounded-full" />
                    {product.seoH2 || 'Deskripsi Produk'}
                  </h2>
                  <DescriptionBody text={product.description} />
                </div>
              )}

              {/* WhatsApp Closing — CTA card (jika ada) */}
              {product.whatsappClosing && (
                <div className="my-4 rounded-xl bg-green-50 border border-green-200 p-4">
                  <div className="flex items-start gap-2">
                    <MessageCircle className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-gray-700 font-medium leading-relaxed whitespace-pre-wrap">{product.whatsappClosing}</p>
                  </div>
                </div>
              )}

              {/* Trust badges — seoH3 heading + ikon (besar-kecil font, visual card) */}
              {product.seoH3 && (
                <div className="border-t pt-4 mt-4">
                  <h3 className="font-bold text-sm text-gray-900 mb-3 flex items-center gap-1.5">
                    <Award className="h-4 w-4 text-amber-500" /> {product.seoH3}
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex items-center gap-1.5 text-xs text-gray-600 bg-gray-50 rounded px-2 py-1.5"><ShieldCheck className="h-3.5 w-3.5 text-green-600" /> 100% Original</div>
                    <div className="flex items-center gap-1.5 text-xs text-gray-600 bg-gray-50 rounded px-2 py-1.5"><Clock className="h-3.5 w-3.5 text-blue-600" /> CS Responsif</div>
                    <div className="flex items-center gap-1.5 text-xs text-gray-600 bg-gray-50 rounded px-2 py-1.5"><Truck className="h-3.5 w-3.5 text-indigo-600" /> Kirim Se-Indonesia</div>
                    <div className="flex items-center gap-1.5 text-xs text-gray-600 bg-gray-50 rounded px-2 py-1.5"><Award className="h-3.5 w-3.5 text-amber-600" /> 4+ Tahun</div>
                  </div>
                </div>
              )}

              {/* Spesifikasi Teknis */}
              {product.spesifikasi && (
                <div className="border-t pt-4 mt-4">
                  <h2 className="font-bold text-base text-gray-900 mb-3 flex items-center gap-1.5">
                    <span className="w-1 h-4 bg-indigo-500 rounded-full" />
                    Spesifikasi Teknis
                  </h2>
                  <div className="prose prose-sm max-w-none text-gray-600 whitespace-pre-wrap leading-relaxed font-mono text-xs">
                    {product.spesifikasi}
                  </div>
                </div>
              )}

              {/* Video — lazy load */}
              {product.videoUrl && (
                <div className="border-t pt-4 mt-4">
                  <h2 className="font-bold text-sm uppercase text-gray-700 mb-2">📹 Video Produk</h2>
                  {ytId ? (
                    videoClicked ? (
                      <div className="relative w-full overflow-hidden rounded-lg" style={{ paddingBottom: '56.25%' }}>
                        <iframe src={`https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0`} className="absolute top-0 left-0 w-full h-full" frameBorder="0" allow="autoplay; fullscreen; encrypted-media" allowFullScreen title="Video Produk" />
                      </div>
                    ) : (
                      <button onClick={() => setVideoClicked(true)} className="relative w-full overflow-hidden rounded-lg group" style={{ paddingBottom: '56.25%' }}>
                        <img src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`} alt="Video Produk" className="absolute top-0 left-0 w-full h-full object-cover" loading="lazy" />
                        <div className="absolute inset-0 bg-black/30 group-hover:bg-black/20 transition-colors" />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="h-16 w-16 rounded-full bg-red-600/90 group-hover:bg-red-600 flex items-center justify-center transition-all group-hover:scale-110">
                            <svg viewBox="0 0 24 24" className="h-8 w-8 fill-white ml-1"><path d="M8 5v14l11-7z" /></svg>
                          </div>
                        </div>
                      </button>
                    )
                  ) : (
                    <a href={product.videoUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline text-sm">🔗 Tonton Video</a>
                  )}
                </div>
              )}

              {/* Trust badges */}
              <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t">
                <div className="text-center text-xs text-gray-600">
                  <Check className="h-5 w-5 mx-auto text-green-500 mb-1" /> Produk Original
                </div>
                <div className="text-center text-xs text-gray-600">
                  <Check className="h-5 w-5 mx-auto text-green-500 mb-1" /> Kirim Se-Indonesia
                </div>
                <div className="text-center text-xs text-gray-600">
                  <Check className="h-5 w-5 mx-auto text-green-500 mb-1" /> Garansi Resmi
                </div>
              </div>
            </div>
          </div>

          {/* Related Products */}
          {related.length > 0 && (
            <div className="border-t p-4 sm:p-6 bg-gray-50">
              <h2 className="font-bold text-base text-gray-900 mb-3">Produk Serupa</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                {related.slice(0, 6).map(p => (
                  <a key={p.id} href={`/produk/${p.slug}`} className="group bg-white rounded-lg overflow-hidden border border-gray-200 hover:shadow-lg hover:-translate-y-0.5 transition-all">
                    <div className="bg-gray-50 h-28 flex items-center justify-center">
                      {p.imageUrl ? (
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="h-full w-full object-contain p-1"
                          loading="lazy"
                        />
                      ) : (
                        <div className="text-xs text-gray-400 p-2 text-center">{p.name}</div>
                      )}
                    </div>
                    <div className="p-2">
                      <div className="text-xs text-gray-700 line-clamp-2 mb-1">{p.name}</div>
                      <div className="text-sm font-bold text-blue-600">{(p as any).priceLabel ? `📞 ${(p as any).priceLabel}` : (p.price === 0 ? '📞 Call' : formatIDR(p.price))}</div>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Keywords Terkait — ratusan keyword SEO (toggle hide/unhide dari admin) */}
          {product.seoKeywordsVisible && product.seoKeywordsList && (
            <div className="border-t p-4 sm:p-6 bg-gray-50">
              <h2 className="font-bold text-base text-gray-900 mb-3">Keywords Terkait</h2>
              <div className="flex flex-wrap gap-1.5">
                {/* Maks 24 keyword: daftar 5000 keyword = keyword stuffing menurut Google */}
                {product.seoKeywordsList.split(',').map(k => k.trim()).filter(Boolean).slice(0, MAX_VISIBLE_KEYWORDS).map((kw, i) => (
                  <span key={i} className="text-[11px] text-gray-600 bg-white border border-gray-200 px-2 py-0.5 rounded">{kw}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Floating WhatsApp */}
      <a
        href={waLink}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white rounded-full shadow-2xl px-5 py-4 transition-all duration-300 hover:scale-110"
        style={{ boxShadow: '0 8px 24px rgba(34, 197, 94, 0.5)' }}
        aria-label="Chat WhatsApp"
      >
        <span className="absolute inset-0 rounded-full bg-green-400 animate-ping opacity-30"></span>
        <svg viewBox="0 0 24 24" className="relative h-7 w-7 fill-current">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
        </svg>
        <span className="relative font-bold text-sm hidden sm:block">Chat WhatsApp</span>
        <span className="absolute -top-2 -right-1 bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full whitespace-nowrap animate-bounce">PESAN!</span>
      </a>
    </div>
  )
}
