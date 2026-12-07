'use client'

import { useEffect, useState } from 'react'
import { X, Star, MapPin, ShoppingCart, MessageCircle, Share2, Check, Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatIDR, discountPercent } from '@/lib/format'
import { ProductCard } from './product-card'
import { shareProdukText } from '@/lib/share-text'
import { KndButton } from '@/components/shared/knd-button'

interface Product {
  id: string
  name: string
  slug: string
  description?: string | null
  shortDesc?: string | null
  price: number
  originalPrice?: number | null
  imageUrl?: string | null
  images?: string | null
  stock: number
  soldCount: number
  rating: number
  reviewCount: number
  location?: string | null
  keywords?: string | null
  category?: { id: number; name: string; slug: string } | null
}

interface ProductDetailProps {
  product: Product | null
  related: Product[]
  onClose: () => void
  onRelatedClick: (slug: string) => void
}

export function ProductDetail({ product, related, onClose, onRelatedClick }: ProductDetailProps) {
  useEffect(() => {
    if (product) {
      document.body.style.overflow = 'hidden'
      // Update URL hash
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href)
        url.searchParams.set('view', 'product')
        url.searchParams.set('slug', product.slug)
        window.history.replaceState({}, '', url.toString())
      }
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [product])

  if (!product) return null

  const disc = discountPercent(product.price, product.originalPrice)
  const waLink = `https://wa.me/6282122154618?text=Halo%20Ka,%20saya%20mau%20info%20detail%20${encodeURIComponent(product.name)}%20(${formatIDR(product.price)})`

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center overflow-y-auto p-2 sm:p-4 animate-slide-up" style={{ WebkitOverflowScrolling: 'touch' }}>
      <div className="relative w-full max-w-5xl my-4 mb-20 bg-white rounded-xl shadow-2xl overflow-hidden">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-10 h-9 w-9 rounded-full bg-white/90 hover:bg-white shadow flex items-center justify-center"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid md:grid-cols-2 gap-0">
          {/* Image — proporsional, lebih kecil, 360° rotation on hover */}
          <div className="bg-gray-50 relative group/detail flex items-center justify-center p-4 rotate-3d-container" style={{ maxHeight: '350px', minHeight: '280px' }}>
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                className="max-h-[300px] w-auto max-w-full object-contain rounded-lg spin-360-paused"
                style={{ imageRendering: 'auto', transformStyle: 'preserve-3d', backfaceVisibility: 'visible' }}
                onError={(e) => {
                  ;(e.target as HTMLImageElement).src = `https://placehold.co/400x400/ee4d2d/white?text=${encodeURIComponent(product.name.slice(0, 30))}`
                }}
              />
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400 p-8 text-center">
                {product.name}
              </div>
            )}
            {disc > 0 && (
              <div className="absolute top-3 left-3 bg-brand text-white px-3 py-1 rounded-md text-sm font-bold">
                -{disc}%
              </div>
            )}
          </div>

          {/* Info */}
          <div className="p-4 sm:p-6 overflow-y-auto max-h-[90vh] md:max-h-[600px] scrollbar-thin">
            {product.category && (
              <span className="inline-block text-xs text-brand font-semibold uppercase tracking-wider mb-1">
                {product.category.name}
              </span>
            )}
            <h1 className="text-lg sm:text-xl font-bold text-gray-900 mb-3 leading-snug">
              {product.name}
            </h1>

            {/* Rating + Sold */}
            <div className="flex items-center gap-3 text-sm text-gray-500 mb-3 pb-3 border-b">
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
                <span>{(product as any).viewCount || 0} views</span>
              </span>
              <span className="text-gray-300">|</span>
              <span className={product.stock > 0 ? 'text-green-600' : 'text-red-600'}>
                {product.stock > 0 ? `Stok: ${product.stock}` : 'Stok Habis'}
              </span>
            </div>

            {/* Price */}
            <div className="bg-gray-50 p-3 rounded-lg mb-4">
              {product.price === 0 ? (
                <div className="flex items-center gap-2">
                  <span className="text-2xl sm:text-3xl font-bold text-orange-500">
                    📞 Call for Price
                  </span>
                  <span className="text-sm text-gray-500">Hubungi kami untuk harga terbaik</span>
                </div>
              ) : (
                <div className="flex items-baseline gap-3 flex-wrap">
                  <span className="text-2xl sm:text-3xl font-bold text-brand">
                    {formatIDR(product.price)}
                  </span>
                  {disc > 0 && product.originalPrice && (
                    <>
                      <span className="text-gray-400 line-through text-base">
                        {formatIDR(product.originalPrice)}
                      </span>
                      <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded animate-pulse">
                        -{disc}% OFF
                      </span>
                      <span className="text-green-600 text-sm font-semibold">
                        Hemat {formatIDR(product.originalPrice - product.price)}
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Short desc */}
            {product.shortDesc && (
              <p className="text-sm text-gray-600 mb-4">{product.shortDesc}</p>
            )}

            {/* Location */}
            {product.location && (
              <div className="flex items-center gap-1 text-xs text-gray-500 mb-4">
                <MapPin className="h-3.5 w-3.5" />
                <span>Dikirim dari {product.location}</span>
              </div>
            )}

            {/* CTAs */}
            <div className="space-y-2 mb-4">
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white font-bold py-3 rounded-lg transition-colors"
              >
                <MessageCircle className="h-5 w-5" />
                Chat via WhatsApp · Pesan Sekarang
              </a>

              {/* Share WhatsApp — dengan gambar + tag hooked + link produk */}
              <button
                type="button"
                onClick={async () => {
                  const shareText = shareProdukText(product)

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
                <Share2 className="h-4 w-4" />
                Share ke WhatsApp (dengan gambar + link)
              </button>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`https://smartglobalmandiri.com/?view=product&slug=${product.slug}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 text-sm py-2 rounded-lg transition-colors"
                >
                  <Share2 className="h-4 w-4" /> Facebook
                </a>
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(`https://smartglobalmandiri.com/?view=product&slug=${product.slug}`)}&text=${encodeURIComponent(product.name)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 bg-sky-50 hover:bg-sky-100 text-sky-600 text-sm py-2 rounded-lg transition-colors"
                >
                  <Share2 className="h-4 w-4" /> Telegram
                </a>
              </div>
              <KndButton className="w-full" />
            </div>

            {/* Description */}
            {product.description && (
              <div className="border-t pt-4">
                <h3 className="font-bold text-sm uppercase text-gray-700 mb-2">Deskripsi Produk</h3>
                <div className="prose prose-sm max-w-none text-gray-600 whitespace-pre-wrap leading-relaxed">
                  {product.description}
                </div>
              </div>
            )}

            {/* Video Produk — LAZY LOAD (cuma load saat user klik) */}
            {(product as any).videoUrl && (
              <div className="border-t pt-4">
                <h3 className="font-bold text-sm uppercase text-gray-700 mb-2">📹 Video Produk</h3>
                <LazyVideo videoUrl={(product as any).videoUrl} />
              </div>
            )}

            {/* Trust badges */}
            <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t">
              <div className="text-center text-xs text-gray-600">
                <Check className="h-5 w-5 mx-auto text-green-500 mb-1" />
                Produk Original
              </div>
              <div className="text-center text-xs text-gray-600">
                <Check className="h-5 w-5 mx-auto text-green-500 mb-1" />
                Kirim Se-Indonesia
              </div>
              <div className="text-center text-xs text-gray-600">
                <Check className="h-5 w-5 mx-auto text-green-500 mb-1" />
                Garansi Resmi
              </div>
            </div>
          </div>
        </div>

        {/* Related */}
        {related.length > 0 && (
          <div className="border-t p-4 sm:p-6 bg-gray-50">
            <h3 className="font-bold text-base text-gray-900 mb-3">Produk Serupa</h3>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
              {related.slice(0, 6).map((p) => (
                <ProductCard key={p.id} product={p} onClick={() => onRelatedClick(p.slug)} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Floating WhatsApp Button — muncul saat product detail terbuka */}
      <a
        href={waLink}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-[60] flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white rounded-full shadow-2xl px-5 py-4 transition-all duration-300 hover:scale-110 animate-slide-up group"
        style={{ boxShadow: '0 8px 24px rgba(34, 197, 94, 0.5)' }}
        aria-label="Chat WhatsApp"
      >
        {/* Pulse animation */}
        <span className="absolute inset-0 rounded-full bg-green-400 animate-ping opacity-30"></span>
        
        {/* WhatsApp Icon */}
        <svg viewBox="0 0 24 24" className="relative h-7 w-7 fill-current">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
        </svg>
        
        {/* Text — tampil di desktop, hidden di mobile */}
        <span className="relative font-bold text-sm hidden sm:block">
          Chat WhatsApp
        </span>
        
        {/* Badge "Pesan Sekarang" */}
        <span className="absolute -top-2 -right-1 bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full whitespace-nowrap animate-bounce">
          PESAN!
        </span>
      </a>
    </div>
  )
}

// ============= LAZY VIDEO — load thumbnail, baru iframe saat klik =============
function LazyVideo({ videoUrl }: { videoUrl: string }) {
  const [clicked, setClicked] = useState(false)

  // Extract YouTube video ID
  function getYouTubeId(url: string): string | null {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    ]
    for (const p of patterns) {
      const m = url.match(p)
      if (m) return m[1]
    }
    return null
  }

  // Extract Vimeo ID
  function getVimeoId(url: string): string | null {
    const m = url.match(/vimeo\.com\/(\d+)/)
    return m ? m[1] : null
  }

  const ytId = getYouTubeId(videoUrl)
  const vimeoId = getVimeoId(videoUrl)

  if (!ytId && !vimeoId) {
    // Bukan YouTube/Vimeo → tampilkan link biasa
    return (
      <a href={videoUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline text-sm">
        🔗 Tonton Video di sini
      </a>
    )
  }

  if (clicked) {
    // User sudah klik → load iframe
    const embedUrl = ytId
      ? `https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0`
      : `https://player.vimeo.com/video/${vimeoId}?autoplay=1`
    return (
      <div className="relative w-full overflow-hidden rounded-lg" style={{ paddingBottom: '56.25%' }}>
        <iframe
          src={embedUrl}
          className="absolute top-0 left-0 w-full h-full"
          frameBorder="0"
          allow="autoplay; fullscreen; encrypted-media"
          allowFullScreen
          title="Video Produk"
        />
      </div>
    )
  }

  // Belum klik → tampilkan thumbnail + play button (TIDAK load iframe)
  const thumbUrl = ytId
    ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`
    : `https://vumbnail.com/${vimeoId}.jpg`

  return (
    <button
      onClick={() => setClicked(true)}
      className="relative w-full overflow-hidden rounded-lg group"
      style={{ paddingBottom: '56.25%' }}
    >
      {/* Thumbnail */}
      <img
        src={thumbUrl}
        alt="Video Produk"
        className="absolute top-0 left-0 w-full h-full object-cover"
        loading="lazy"
      />
      {/* Dark overlay */}
      <div className="absolute inset-0 bg-black/30 group-hover:bg-black/20 transition-colors" />
      {/* Play button */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="h-16 w-16 rounded-full bg-red-600/90 group-hover:bg-red-600 flex items-center justify-center transition-all group-hover:scale-110">
          <svg viewBox="0 0 24 24" className="h-8 w-8 fill-white ml-1">
            <path d="M8 5v14l11-7z" />
          </svg>
        </div>
      </div>
      <p className="absolute bottom-2 left-3 text-white text-xs font-semibold drop-shadow-lg">
        ▶ Klik untuk menonton
      </p>
    </button>
  )
}
