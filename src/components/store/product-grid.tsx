'use client'

import { Loader2, PackageSearch, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { ProductCard } from '@/components/shared/product-card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface Product {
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
}

interface ProductGridProps {
  products: Product[]
  total: number
  loading: boolean
  onProductClick: (slug: string) => void
  sort: string
  onSortChange: (s: string) => void
  title?: string
  showLoadMore?: boolean
  onLoadMore?: () => void
  pageSize?: number
}

export function ProductGrid({
  products, total, loading, onProductClick, sort, onSortChange, title = 'Produk', showLoadMore, onLoadMore
}: ProductGridProps) {
  return (
    <section className="container mx-auto px-4 py-4">
      <div className="bg-white rounded-xl p-3 sm:p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-base sm:text-lg text-gray-900">
            {title}
            <span className="ml-2 text-xs font-normal text-gray-500">({total} produk)</span>
          </h2>
          <Select value={sort} onValueChange={onSortChange}>
            <SelectTrigger className="w-32 sm:w-40 text-xs h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Terbaru</SelectItem>
              <SelectItem value="popular">Terlaris</SelectItem>
              <SelectItem value="price_low">Harga Terendah</SelectItem>
              <SelectItem value="price_high">Harga Tertinggi</SelectItem>
              <SelectItem value="rating">Rating Tertinggi</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-3">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="rounded-lg overflow-hidden bg-gray-100">
                <div className="aspect-square shimmer" />
                <div className="p-2 space-y-2">
                  <div className="h-3 bg-gray-200 rounded shimmer" />
                  <div className="h-3 w-2/3 bg-gray-200 rounded shimmer" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <PackageSearch className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p className="font-medium">Tidak ada produk ditemukan</p>
            <p className="text-sm mt-1">Coba kata kunci lain atau pilih kategori berbeda</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-3">
              {products.map(p => (
                <ProductCard key={p.id} product={p} onClick={() => onProductClick(p.slug)} />
              ))}
            </div>
            {showLoadMore && onLoadMore && (
              <div className="text-center mt-6">
                <Button
                  onClick={onLoadMore}
                  variant="outline"
                  className="border-brand text-brand hover:bg-brand hover:text-white"
                >
                  Muat Lebih Banyak ({total - products.length} lagi)
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}
