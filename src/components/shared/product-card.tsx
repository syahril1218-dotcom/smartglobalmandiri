'use client'

/**
 * ProductCard — kartu produk SGM Store (main page).
 *
 * Visual parity dengan Ruang Iklan card (ruang-iklan-client.tsx):
 * - 140px image + spin-360 Y on hover + discount/featured badge + source badge (SGM) bottom-left.
 * - KND button bottom-left + CardShare bottom-right (saudara <button>, HTML valid).
 * - Location + engagement row dapat pl-12 pr-12 supaya KND (kiri) & CardShare (kanan) tidak menutupi text.
 *
 * Card body = <a href="/produk/{slug}"> (tautan nyata — bisa di-crawl & dibuka di tab baru).
 * Sebelumnya <button onClick> saja → kartu produk bukan tautan; mesin pencari tidak menemukan
 * halaman produk lewat kartu di beranda/listing. onClick (navigasi dgn JS ke URL yg sama) tidak
 * dipakai lagi — navigasi mengikuti tautan, termasuk ctrl/klik-tengah (buka di tab baru).
 * KND & CardShare = sibling <a> (target _blank).
 */
import { Star, MapPin, Eye } from 'lucide-react'
import { formatIDR, formatNumber, discountPercent } from '@/lib/format'
import { cn } from '@/lib/utils'
import { KndButton } from '@/components/shared/knd-button'
import { CardShare } from '@/components/card-share'
import { PUBLIC_BASE_URL } from '@/lib/sub-sites'

interface ProductCardProps {
  product: {
    id: string
    name: string
    slug: string
    price: number
    originalPrice?: number | null
    imageUrl?: string | null
    rating: number
    soldCount: number
    location?: string | null
    isFeatured?: boolean
    stock?: number
    viewCount?: number
  }
  /** Tidak dipakai lagi — kartu kini <a> (navigasi mengikuti tautan). Diterima utk kompatibilitas pemanggil. */
  onClick?: () => void
  className?: string
}

export function ProductCard({ product, className }: ProductCardProps) {
  const disc = discountPercent(product.price, product.originalPrice)
  const soldOut = (product.stock ?? 1) <= 0

  return (
    <div
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-lg bg-white',
        'border border-gray-200 transition-all duration-300',
        'hover:border-brand hover:shadow-xl hover:-translate-y-0.5',
        className
      )}
    >
      {/* Produk sub-site (CariRuang/OtoHub) yg ikut tampil di beranda: /produk/{slug} diteruskan 308
          ke /{siteId}/{slug} — jadi satu tautan utk semua produk. */}
      <a href={`/produk/${product.slug}`} className="flex flex-col flex-1 w-full text-left">
        {/* Image — 140px, 360° Y-axis spin on hover (match Ruang Iklan + sub-sites) */}
        <div className="relative overflow-hidden bg-gray-50 rotate-3d-container" style={{ height: '140px' }}>
          {product.imageUrl ? (
            <div className="flex items-center justify-center h-full w-full">
              <img
                src={product.imageUrl}
                alt={product.name}
                loading="lazy"
                className="h-full w-full object-contain spin-360-paused transition-opacity duration-300"
                style={{ imageRendering: 'auto', transformStyle: 'preserve-3d', backfaceVisibility: 'visible' }}
                onError={(e) => {
                  ;(e.target as HTMLImageElement).src = `https://placehold.co/200x200/ee4d2d/white?text=${encodeURIComponent(product.name.slice(0, 20))}`
                }}
              />
            </div>
          ) : (
            <div className="flex h-full items-center justify-center text-gray-400 text-xs p-2 text-center">
              {product.name}
            </div>
          )}

          {/* Shine effect on hover */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

          {/* Discount badge top-left */}
          {disc > 0 && (
            <div className="absolute top-0 left-0 bg-brand text-white text-xs font-bold px-1.5 py-0.5 rounded-br-md">
              -{disc}%
            </div>
          )}

          {/* Featured badge top-right */}
          {product.isFeatured && (
            <div className="absolute top-0 right-0 bg-yellow-400 text-yellow-900 text-xs font-bold px-1.5 py-0.5 rounded-bl-md">
              ⭐
            </div>
          )}

          {/* Source badge bottom-left (match Ruang Iklan — SGM blue) */}
          <span className="absolute bottom-1 left-1 bg-blue-600 text-white text-[8px] font-bold px-1.5 py-0.5 rounded">
            SGM
          </span>

          {/* Sold out overlay */}
          {soldOut && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <span className="text-white font-bold text-sm uppercase tracking-wider border-2 border-white px-3 py-1">
                Stok Habis
              </span>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex flex-1 flex-col p-2">
          <h3 className="text-xs text-gray-700 line-clamp-2 min-h-[2rem] leading-tight mb-1.5">
            {product.name}
          </h3>

          <div className="flex items-baseline gap-1 mb-1 mt-auto">
            <span className="text-brand text-sm font-bold">
              {product.price === 0 ? '📞 Call' : formatIDR(product.price)}
            </span>
            {disc > 0 && product.originalPrice && (
              <span className="text-gray-400 text-[10px] line-through">
                {formatIDR(product.originalPrice)}
              </span>
            )}
          </div>

          {/* Rating / sold / views — pr-12 supaya CardShare (kanan-bawah) tidak menutupi */}
          <div className="flex items-center gap-0.5 text-[10px] text-gray-500 mt-0.5 pr-12">
            <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
            <span>{product.rating.toFixed(1)}</span>
            <span className="text-gray-300">|</span>
            <span>Terjual {formatNumber(product.soldCount)}</span>
            {(product.viewCount ?? 0) > 0 && (
              <>
                <span className="text-gray-300">|</span>
                <span className="flex items-center gap-0.5 text-blue-500" title="Jumlah dilihat (views)">
                  <Eye className="h-2.5 w-2.5" />
                  {formatNumber(product.viewCount || 0)} dilihat
                </span>
              </>
            )}
          </div>

          {/* Location — pl-12 pr-12 supaya KND (kiri-bawah) & CardShare (kanan-bawah) tidak menutupi */}
          {product.location && (
            <div className="flex items-center gap-0.5 text-[10px] text-gray-400 mt-0.5 pl-12 pr-12">
              <MapPin className="h-2.5 w-2.5" />
              <span className="truncate">{product.location.split(',')[0]}</span>
            </div>
          )}
        </div>
      </a>

      {/* KND + Share — saudara <a> (HTML valid, match Ruang Iklan layout) */}
      <div className="absolute bottom-1.5 left-1.5 z-10">
        <KndButton size="sm" variant="outline" href={`/knd/${product.slug}`} label="KND" title="Lihat Kartu Nama Digital penjual" />
      </div>
      <div className="absolute bottom-1.5 right-1.5 z-10">
        <CardShare url={`${PUBLIC_BASE_URL}/produk/${product.slug}`} text={`${product.name} | SGM Store`} />
      </div>
    </div>
  )
}
