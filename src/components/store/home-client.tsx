'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { X } from 'lucide-react'
import { Header } from '@/components/store/header'
import { Hero } from '@/components/store/hero'
import { CategoryPills } from '@/components/store/category-pills'
import { ProductGrid } from '@/components/store/product-grid'
import { Footer } from '@/components/store/footer'
import { ProductDetail } from '@/components/shared/product-detail'
import { waHomeText } from '@/lib/wa-message'
import { ChatWidget } from '@/components/shared/chat-widget'
import { TrafficWidget } from '@/components/shared/traffic-widget'
import { AdminLogin } from '@/components/admin/admin-login'
import { AdminDashboard } from '@/components/admin/admin-dashboard'
import { useTrafficTracker } from '@/lib/use-traffic-tracker'
import type { HomeArticle, HomeInitial } from '@/lib/home-initial'

type View = 'store' | 'admin'

interface Category {
  id: number
  name: string
  slug: string
  _count?: { products: number }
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
  isFeatured?: boolean
  category?: { id: number; name: string; slug: string } | null
}

/**
 * Beranda (UI interaktif). `initial` = data awal dari server (src/app/page.tsx): HTML beranda sudah
 * berisi produk + tautan saat dikirim, bukan skeleton. Tanpa `initial` (mis. DB gagal) perilaku lama
 * tetap jalan — fetch sendiri lewat /api setelah halaman terbuka.
 */
export default function Home({ initial }: { initial?: HomeInitial } = {}) {
  // View state
  const [view, setView] = useState<View>('store')
  const [authed, setAuthed] = useState(false)

  // Traffic tracker (only tracks on store view, not admin)
  useTrafficTracker(view === 'store')

  // Store state — mulai dari data server bila ada
  const [categories, setCategories] = useState<Category[]>(initial?.categories ?? [])
  const [products, setProducts] = useState<Product[]>(initial?.products ?? [])
  const [total, setTotal] = useState(initial?.total ?? 0)
  const [loading, setLoading] = useState(!initial?.products)
  // Data server sudah lengkap → fetch pertama (on mount) dilewati supaya daftar tidak berkedip
  const skipFirstFetch = useRef(!!initial?.products)
  const [search, setSearch] = useState('')
  const [selectedCat, setSelectedCat] = useState<number | 'all'>('all')
  const [sort, setSort] = useState('newest')
  const [offset, setOffset] = useState(0)
  const [cartCount] = useState(0)

  // Product detail state
  const [detailProduct, setDetailProduct] = useState<Product | null>(null)
  const [detailRelated, setDetailRelated] = useState<Product[]>([])
  const [detailLoading, setDetailLoading] = useState(false)

  // Initial sync with URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const v = params.get('view')
    if (v === 'admin') {
      // SECURITY: Require secret key to access admin login page
      // Without correct key, redirect to store (customer can't see admin)
      const key = params.get('key')
      const ADMIN_KEY = '4a35de7a16f6766e67043cde158a058d' // public-safe: client-side check
      if (key !== ADMIN_KEY) {
        // Wrong/no key → redirect to store (pretend admin doesn't exist)
        window.location.href = '/'
        return
      }
      // Use setTimeout to avoid cascading renders
      setTimeout(() => {
        setView('admin')
        fetch('/api/auth/me').then(r => r.json()).then(d => {
          if (d.authenticated) setAuthed(true)
        })
      }, 0)
    } else if (v === 'product') {
      const slug = params.get('slug')
      if (slug) {
        // Redirect ke SSR page
        window.location.href = `/produk/${slug}`
      }
    }
  }, [])

  // Fetch categories once
  useEffect(() => {
    fetch('/api/categories').then(r => r.json()).then(d => {
      setCategories(d.categories || [])
    })
  }, [])

  // Fetch products
  const fetchProducts = useCallback(async (resetOffset = false) => {
    setLoading(true)
    const newOffset = resetOffset ? 0 : offset
    if (resetOffset) setOffset(0)

    const params = new URLSearchParams()
    if (search) params.set('q', search)
    if (selectedCat !== 'all') params.set('category', String(selectedCat))
    params.set('sort', sort)
    params.set('limit', '24')
    params.set('offset', String(newOffset))

    // fields=basic: hanya kolom kartu produk. Baris lengkap membawa seoKeywordsList ±150 KB per
    // produk → 24 produk = ±3,6 MB JSON tiap buka beranda.
    const res = await fetch(`/api/products?${params}&fields=basic`)
    const data = await res.json()
    if (resetOffset) {
      setProducts(data.products || [])
    } else {
      setProducts(prev => [...prev, ...(data.products || [])])
    }
    setTotal(data.total || 0)
    setLoading(false)
  }, [search, selectedCat, sort, offset])

  useEffect(() => {
    if (skipFirstFetch.current) {
      skipFirstFetch.current = false
      return
    }
    const t = setTimeout(() => fetchProducts(true), 250)
    return () => clearTimeout(t)
  }, [search, selectedCat, sort])

  // Product detail — REDIRECT ke SSR page untuk SEO
  const openProduct = useCallback(async (slug: string) => {
    // Redirect ke /produk/slug (SSR page — Google bisa index)
    window.location.href = `/produk/${slug}`
  }, [])

  const closeProduct = useCallback(() => {
    setDetailProduct(null)
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href)
      url.searchParams.delete('view')
      url.searchParams.delete('slug')
      window.history.replaceState({}, '', url.toString())
    }
  }, [])

  // Navigate to admin
  const goAdmin = () => {
    // SECURITY: Admin button removed from public UI
    // Admin must access via direct URL with secret key:
    // https://smartglobalmandiri.com/?view=admin&key=4a35de7a16f6766e67043cde158a058d
    // This function kept for backwards compat but does nothing on public UI
    window.location.href = '/'
  }

  const exitAdmin = () => {
    setView('store')
    const url = new URL(window.location.href)
    url.searchParams.delete('view')
    window.history.replaceState({}, '', url.toString())
  }

  // Featured products for hero section
  const featuredProducts = products.filter(p => p.isFeatured).slice(0, 12)

  if (view === 'admin') {
    if (!authed) {
      return <AdminLogin onSuccess={() => setAuthed(true)} onBack={exitAdmin} />
    }
    return <AdminDashboard onExit={() => { window.location.href = '/ruangiklan' }} onLogout={() => { setAuthed(false); exitAdmin() }} />
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header
        onSearch={setSearch}
        onCategoryClick={setSelectedCat}
        categories={categories}
        selectedCategory={selectedCat}
        searchQuery={search}
        onAdminClick={goAdmin}
        cartCount={cartCount}
      />

      <main className="flex-1">
        {/* Hero only when no search/filter active */}
        {!search && selectedCat === 'all' && (
          <>
            <Hero />
            <CategoryPills
              categories={categories}
              selected={selectedCat}
              onSelect={setSelectedCat}
            />
          </>
        )}

        {/* Active filters bar */}
        {(search || selectedCat !== 'all') && (
          <div className="container mx-auto px-4 pt-3">
            <div className="bg-white rounded-lg px-3 py-2 flex items-center gap-2 text-xs">
              <span className="text-gray-500">Filter aktif:</span>
              {search && (
                <span className="bg-brand/10 text-brand px-2 py-0.5 rounded">
                  "{search}" <button onClick={() => setSearch('')} className="ml-1 font-bold">×</button>
                </span>
              )}
              {selectedCat !== 'all' && (
                <span className="bg-brand/10 text-brand px-2 py-0.5 rounded">
                  {categories.find(c => c.id === selectedCat)?.name}
                  <button onClick={() => setSelectedCat('all')} className="ml-1 font-bold">×</button>
                </span>
              )}
              <button
                onClick={() => { setSearch(''); setSelectedCat('all') }}
                className="ml-auto text-gray-500 hover:text-brand"
              >
                Reset semua
              </button>
            </div>
          </div>
        )}

        {/* Featured section */}
        {!search && selectedCat === 'all' && featuredProducts.length > 0 && (
          <ProductGrid
            products={featuredProducts}
            total={featuredProducts.length}
            loading={loading}
            onProductClick={openProduct}
            sort={sort}
            onSortChange={setSort}
            title="⭐ Produk Pilihan"
            showLoadMore={false}
          />
        )}

        {/* Main grid */}
        <ProductGrid
          products={search || selectedCat !== 'all' ? products : products.slice(0, 24)}
          total={total}
          loading={loading}
          onProductClick={openProduct}
          sort={sort}
          onSortChange={setSort}
          title={search ? `Hasil pencarian: "${search}"` : selectedCat !== 'all' ? `Kategori: ${categories.find(c => c.id === selectedCat)?.name || ''}` : 'Semua Produk'}
          showLoadMore={products.length < total}
          onLoadMore={() => { setOffset(o => o + 24); setTimeout(fetchProducts, 0) }}
        />

        {/* Traffic Widget + Articles — only on homepage without search/filter */}
        {!search && selectedCat === 'all' && (
          <>
            <TrafficWidget />
            <ArticleSection initialArticles={initial?.articles} />
          </>
        )}
      </main>

      <Footer />

      {/* Floating widgets */}
      <ChatWidget />

      {/* WhatsApp floating button */}
      <a
        href={`https://wa.me/6282122154618?text=${encodeURIComponent(waHomeText())}`}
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

      {/* Product detail modal */}
      <ProductDetail
        product={detailProduct}
        related={detailRelated}
        onClose={closeProduct}
        onRelatedClick={openProduct}
      />

      {/* Loading overlay for product detail */}
      {detailLoading && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center">
          <div className="bg-white rounded-xl p-6 flex flex-col items-center gap-3">
            <div className="h-10 w-10 border-4 border-brand border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-gray-600">Memuat produk...</p>
          </div>
        </div>
      )}
    </div>
  )
}

// ============= ARTICLE SECTION =============
function ArticleSection({ initialArticles }: { initialArticles?: HomeArticle[] }) {
  const [articles, setArticles] = useState<any[]>(initialArticles ?? [])
  // Data server sudah ada → tidak fetch ulang (artikel sudah ada di HTML)
  const [loading, setLoading] = useState(!initialArticles)
  const [selectedArticle, setSelectedArticle] = useState<any | null>(null)
  const [articleDetail, setArticleDetail] = useState<any | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  useEffect(() => {
    if (initialArticles) return
    fetch('/api/articles?limit=6&published=true').then(r => r.json()).then(d => {
      setArticles(d.articles || [])
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  const openArticle = useCallback((slug: string) => {
    if (typeof window !== 'undefined') {
      window.location.href = `/artikel/${slug}`
    }
  }, [])

  const closeArticle = () => {
    setSelectedArticle(null)
    setArticleDetail(null)
  }

  if (loading || articles.length === 0) return null

  return (
    <>
      <section className="container mx-auto px-4 py-4">
        <div className="bg-white rounded-xl p-4 shadow-sm">
          <h2 className="font-bold text-base sm:text-lg text-gray-900 mb-3 flex items-center gap-2">
            📰 Artikel & Berita Terbaru
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {articles.map((a: any) => (
              <article
                key={a.id}
                onClick={() => openArticle(a.slug)}
                className="bg-gray-50 rounded-lg p-3 hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer border border-gray-200 hover:border-blue-400"
              >
                {a.imageUrl && (
                  <div className="w-full h-40 bg-gray-50 flex items-center justify-center rounded mb-2 overflow-hidden">
                    <img src={a.imageUrl} alt={a.title} className="max-h-[150px] w-auto max-w-full object-contain" loading="lazy" />
                  </div>
                )}
                <span className="inline-block text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded mb-1">{a.category}</span>
                {/* Tautan nyata (bukan hanya onClick) — tautan ke artikel harus bisa di-crawl */}
                <h3 className="font-semibold text-sm text-gray-900 line-clamp-2 mb-1">
                  <a href={`/artikel/${a.slug}`} className="hover:text-blue-700">{a.title}</a>
                </h3>
                <p className="text-[11px] text-gray-500 line-clamp-2">{a.excerpt || a.content?.slice(0, 100)}</p>
                <div className="flex items-center gap-2 mt-2 text-[10px] text-gray-400">
                  <span>{new Date(a.publishedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span>
                  <span>·</span>
                  <span>{a.viewCount || 0} views</span>
                  <span className="ml-auto text-blue-600 font-semibold">Baca →</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Article Detail Modal */}
      {selectedArticle && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center overflow-y-auto p-2 sm:p-4 animate-slide-up"
          style={{ WebkitOverflowScrolling: 'touch' }}
          onClick={closeArticle}
        >
          <div
            className="relative w-full max-w-3xl my-4 mb-20 bg-white rounded-xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              onClick={closeArticle}
              className="absolute top-3 right-3 z-10 h-9 w-9 rounded-full bg-white/90 hover:bg-white shadow flex items-center justify-center"
            >
              <X className="h-5 w-5" />
            </button>

            {detailLoading ? (
              <div className="text-center py-20">
                <div className="h-10 w-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                <p className="text-sm text-gray-500">Memuat artikel...</p>
              </div>
            ) : articleDetail ? (
              <>
                {/* Article image */}
                {articleDetail.imageUrl && (
                  <div className="w-full h-48 sm:h-64 bg-gray-100 overflow-hidden">
                    <img src={articleDetail.imageUrl} alt={articleDetail.title} className="w-full h-full object-cover" />
                  </div>
                )}

                <div className="p-4 sm:p-6">
                  {/* Category badge */}
                  <span className="inline-block text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded mb-2">{articleDetail.category}</span>

                  {/* Title */}
                  <h1 className="text-lg sm:text-2xl font-bold text-gray-900 mb-2">{articleDetail.title}</h1>

                  {/* Meta */}
                  <div className="flex items-center gap-3 text-xs text-gray-500 mb-4 pb-4 border-b">
                    <span>{new Date(articleDetail.publishedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                    <span>·</span>
                    <span>{articleDetail.viewCount || 0} views</span>
                    {articleDetail.tags && (
                      <>
                        <span>·</span>
                        <span className="truncate max-w-[200px]">{articleDetail.tags}</span>
                      </>
                    )}
                  </div>

                  {/* Content — render markdown-like */}
                  <div className="prose prose-sm max-w-none text-gray-700 whitespace-pre-wrap leading-relaxed">
                    {articleDetail.content.split('\n').map((line: string, i: number) => {
                      // Render ## as heading
                      if (line.startsWith('## ')) {
                        return <h2 key={i} className="text-base font-bold text-gray-900 mt-4 mb-2">{line.replace('## ', '')}</h2>
                      }
                      // Render - as bullet
                      if (line.startsWith('- ')) {
                        return <p key={i} className="ml-4 text-sm">• {line.replace('- ', '')}</p>
                      }
                      // Render **bold**
                      if (line.includes('**')) {
                        const parts = line.split('**')
                        return <p key={i} className="text-sm mb-2">{parts.map((part: string, j: number) => j % 2 === 1 ? <strong key={j}>{part}</strong> : part)}</p>
                      }
                      // Empty line
                      if (line.trim() === '') {
                        return <div key={i} className="h-2" />
                      }
                      // Normal paragraph
                      return <p key={i} className="text-sm mb-2">{line}</p>
                    })}
                  </div>

                  {/* CTA WhatsApp */}
                  <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg text-center">
                    <p className="text-sm text-gray-700 mb-2">Tertarik dengan produk kami? Chat sekarang!</p>
                    <a
                      href={`https://wa.me/6282122154618?text=${encodeURIComponent(waHomeText())}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white font-bold px-6 py-2.5 rounded-full text-sm transition-colors"
                    >
                      💬 Chat WhatsApp 082122154618
                    </a>
                  </div>

                  {/* Back to articles */}
                  <div className="mt-4 text-center">
                    <button
                      onClick={closeArticle}
                      className="text-sm text-blue-600 hover:underline"
                    >
                      ← Kembali ke daftar artikel
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-20 text-gray-500">
                <p>Artikel tidak ditemukan</p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
