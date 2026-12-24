/**
 * Data awal beranda — diambil di server supaya HTML beranda SUDAH berisi daftar produk + artikel.
 *
 * Sebelumnya beranda komponen client: state produk kosong → skeleton, produk baru muncul setelah
 * browser fetch /api/products. HTML mentah beranda tidak punya produk, gambar, maupun tautan ke
 * halaman produk (cek live 24 Des 2026: 7 tautan, tanpa h1/gambar). Googlebot merender JS, tapi
 * lebih lambat & ternyata rentan gagal; Bing jauh lebih bergantung pada HTML mentah. Beranda
 * adalah halaman dengan otoritas terbesar — tautan dari sini ke produk = sinyal internal linking.
 *
 * SERVER-ONLY (import db). Bentuk data sengaja sama dgn /api/products?fields=basic supaya state
 * awal client kompatibel dgn hasil fetch berikutnya.
 */
import { db } from './db'

export interface HomeCategory {
  id: number
  name: string
  slug: string
  _count?: { products: number }
}

export interface HomeProduct {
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

export interface HomeArticle {
  id: string
  slug: string
  title: string
  excerpt?: string | null
  imageUrl?: string | null
  category?: string | null
  publishedAt: string
  viewCount?: number
}

export interface HomeInitial {
  categories: HomeCategory[]
  products: HomeProduct[]
  total: number
  articles: HomeArticle[]
}

/** Hanya kolom yg dipakai kartu produk. Baris lengkap membawa seoKeywordsList ±150 KB per produk. */
export const PRODUCT_BASIC_SELECT = {
  id: true,
  name: true,
  slug: true,
  description: true,
  shortDesc: true,
  price: true,
  originalPrice: true,
  imageUrl: true,
  stock: true,
  soldCount: true,
  rating: true,
  reviewCount: true,
  location: true,
  isFeatured: true,
  category: { select: { id: true, name: true, slug: true } },
} as const

/** Data awal beranda. Gagal query DB → objek kosong (client lalu mengambil sendiri lewat /api). */
export async function getHomeInitial(): Promise<HomeInitial> {
  const empty: HomeInitial = { categories: [], products: [], total: 0, articles: [] }
  try {
    const where = { isActive: true }
    const [categories, products, total, articles] = await Promise.all([
      db.category.findMany({
        where: { isActive: true, siteId: null },
        orderBy: { order: 'asc' },
        include: { _count: { select: { products: { where: { isActive: true } } } } },
      }),
      db.product.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 24,
        select: PRODUCT_BASIC_SELECT,
      }),
      db.product.count({ where }),
      db.article.findMany({
        where: { isPublished: true },
        orderBy: { publishedAt: 'desc' },
        take: 6,
        select: { id: true, slug: true, title: true, excerpt: true, imageUrl: true, category: true, publishedAt: true, viewCount: true },
      }),
    ])
    // BigInt → Number (db.ts): prop server→client harus bisa diserialisasi.
    return {
      categories: JSON.parse(JSON.stringify(categories)),
      products: JSON.parse(JSON.stringify(products)),
      total,
      articles: JSON.parse(JSON.stringify(articles)),
    }
  } catch (e) {
    console.error('getHomeInitial gagal (beranda fallback ke fetch client):', e)
    return empty
  }
}
