import { db } from '@/lib/db'
import { type ShowcaseItem } from './dummy-products'

// sgm-store categoryId → ruang iklan category id (legacy mapping for SGM products).
// Untuk IklanProduk (iklan seller), kategori sekarang dipakai LANGSUNG (tidak di-remap via nama)
// supaya kategori yang admin pilih di dashboard == kategori yang tampil di /ruangiklan.
export const CAT_MAP: Record<number, string> = {
  1: 'telepon',     // Telephone
  9: 'nursecall',   // Nursecall
  64: 'reparasi',   // Reparasi
  73: 'rumah',      // Rumah Kayu
}

/**
 * mapIklanKat — map IklanProduk.kategori (string) → category id untuk filter di showcase.
 *
 * SEBELUM: hardcode name-matching (nama produk di-scan utk tebak kategori) →
 *          kategori di dashboard ≠ kategori di /ruangiklan. Mis. produk dgn kategori="Otomotif"
 *          tapi nama mengandung "jasa" → dipetakan ke 'reparasi' di public.
 *
 * SESUDAH: pakai nilai kategori LANGSUNG (slugified) supaya sinkron dgn dashboard admin.
 *          Fallback ke name-matching HANYA kalau kategori kosong/'lainnya'.
 *          Ini menjaga backward-compat dgn produk lama yg kategori-nya 'lainnya' atau kosong.
 */
export function mapIklanKat(k: string, name: string): string {
  // 1. Pakai kategori langsung (slugified) kalau ada & bukan 'lainnya'/'lain-lain'
  const kategori = (k || '').trim().toLowerCase()
  if (kategori && kategori !== 'lainnya' && kategori !== 'lain-lain' && kategori !== 'lainlain') {
    return kategori.replace(/\s+/g, '-')
  }
  // 2. Fallback: name-matching utk produk lama yg kategori-nya kosong/'lainnya'
  const n = (name || '').toLowerCase()
  if (n.includes('rumah') || n.includes('villa') || n.includes('pendopo') || n.includes('kayu')) return 'rumah'
  if (n.includes('telepon') || n.includes('panasonic') || n.includes('smartphone') || n.includes('handphone') || n.includes(' pabx')) return 'telepon'
  if (n.includes('reparasi') || n.includes('service') || n.includes('servis') || n.includes('jasa')) return 'reparasi'
  if (k === 'fashion' || n.includes('fashion') || n.includes('kaos') || n.includes('sepatu') || n.includes(' tas')) return 'fashion'
  if (k === 'kecantikan' || n.includes('kosmetik') || n.includes('skincare') || n.includes('lipstik')) return 'kecantikan'
  if (k === 'elektronik') return 'telepon'
  return 'lainlain'
}

/** Ambil daftar kategori dinamis (siteId='ruangiklan') utk filter di public page.
 *  Dipakai supaya kategori di /ruangiklan == kategori di dashboard admin. */
export async function getRuangIklanCategories(): Promise<Array<{ id: string; label: string; count: number }>> {
  const cats = await db.category.findMany({
    where: { siteId: 'ruangiklan', isActive: true },
    orderBy: [{ order: 'asc' }, { name: 'asc' }],
    select: { id: true, name: true },
  })
  // Hitung jumlah produk per kategori (IklanProduk approved)
  const counts: Array<{ kategori: string; cnt: number }> = await db.$queryRaw`
    SELECT kategori, COUNT(*)::int as cnt FROM "IklanProduk"
    WHERE status = 'approved' GROUP BY kategori
  `
  const countMap = new Map<string, number>()
  for (const c of counts) countMap.set((c.kategori || '').toLowerCase(), Number(c.cnt))
  return cats.map(c => ({
    id: (c.name || '').toLowerCase().replace(/\s+/g, '-'),
    label: c.name,
    count: countMap.get((c.name || '').toLowerCase()) || 0,
  }))
}

// Tier rank: Premium (0) → Featured (1) → Gratis (2). Sort stabil sehingga
// urutan internal tiap sumber (sgm by soldCount, iklan by createdAt, dummy) tetap.
const tierRank = (it: ShowcaseItem) => (it.isPremium ? 0 : it.isFeatured ? 1 : 2)

// Tier label
export function tierOf(it: { isPremium?: boolean; isFeatured?: boolean }): 'premium' | 'featured' | 'gratis' {
  return it.isPremium ? 'premium' : it.isFeatured ? 'featured' : 'gratis'
}

// SEO indexability info untuk gambar. Google TIDAK bisa meng-index gambar base64 (data: URI)
// maupun gambar tanpa URL — hanya http/https URL yang bisa di-crawl & masuk Google Images / GSC.
export function seoImageInfo(url: string | null): {
  imageType: 'url' | 'base64' | 'none' | 'other'
  indexable: boolean
  note: string
} {
  if (!url) return { imageType: 'none', indexable: false, note: 'Tidak ada gambar' }
  if (url.startsWith('data:')) return { imageType: 'base64', indexable: false, note: 'Base64 — Google TIDAK bisa index (harus upload jadi URL)' }
  if (/^https?:\/\//i.test(url)) return { imageType: 'url', indexable: true, note: 'URL — Google bisa index' }
  return { imageType: 'other', indexable: false, note: 'URL tidak valid — Google tidak bisa index' }
}

// Bangun daftar showcase lengkap (sgm katalog + iklan seller, termasuk ex-CONTOH
// yang sudah dimigrasi ke IklanProduk jadi iklan editable),
// sudah diurutkan per tier: Premium → Featured → Gratis.
// Dipakai oleh /ruangiklan (page.tsx) dan /api/ruangiklan/showcase (admin SEO inspection).
export async function getShowcaseItems(): Promise<ShowcaseItem[]> {
  const [sgmProducts, iklan] = await Promise.all([
    db.product.findMany({
      where: { isActive: true, categoryId: { in: [1, 9, 64, 73] } },
      orderBy: [{ isPremium: 'desc' }, { isFeatured: 'desc' }, { soldCount: 'desc' }],
      take: 100,
      select: {
        id: true, name: true, slug: true, price: true, originalPrice: true,
        imageUrl: true, categoryId: true, location: true, isFeatured: true, isPremium: true, soldCount: true, viewCount: true, createdAt: true, priceLabel: true,
        gscSubmittedAt: true,
        masterId: true,
      },
    }),
    db.iklanProduk.findMany({
      where: { status: 'approved' },
      orderBy: [{ isPremium: 'desc' }, { isFeatured: 'desc' }, { createdAt: 'desc' }],
      take: 100,
      select: {
        id: true, slug: true, namaProduk: true, kategori: true, harga: true, hargaCoret: true,
        gambarUrl: true, cpToko: true, cpNama: true, cpLokasi: true, seoH1: true,
        isFeatured: true, isPremium: true, viewCount: true, createdAt: true, priceLabel: true,
        gscSubmittedAt: true,
        masterId: true,
      },
    }),
  ])

  const items: ShowcaseItem[] = [
    ...sgmProducts.map(p => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: Number(p.price),
      originalPrice: p.originalPrice !== null ? Number(p.originalPrice) : null,
      imageUrl: p.imageUrl,
      category: CAT_MAP[p.categoryId] || 'lainlain',
      toko: 'SGM Store',
      lokasi: p.location || 'Bekasi',
      isFeatured: p.isFeatured,
      isPremium: p.isPremium,
      source: 'sgm' as const,
      link: `/produk/${p.slug}`,
      sold: p.soldCount,
      views: p.viewCount,
      createdAt: p.createdAt,
      priceLabel: p.priceLabel,
      gscSubmittedAt: p.gscSubmittedAt,
      masterId: p.masterId,
    })),
    ...iklan.map(it => ({
      id: it.id,
      name: it.seoH1 || it.namaProduk,
      slug: it.slug,
      price: Number(it.harga),
      originalPrice: it.hargaCoret !== null ? Number(it.hargaCoret) : null,
      imageUrl: it.gambarUrl,
      category: mapIklanKat(it.kategori, it.namaProduk),
      toko: it.cpToko || it.cpNama,
      lokasi: it.cpLokasi || '',
      isFeatured: it.isFeatured,
      isPremium: it.isPremium,
      source: 'iklan' as const,
      link: `/ruangiklan/${it.slug}`,
      views: it.viewCount,
      sold: null,
      createdAt: it.createdAt,
      priceLabel: it.priceLabel,
      gscSubmittedAt: it.gscSubmittedAt,
      masterId: it.masterId,
    })),
  ]

  items.sort((a, b) => tierRank(a) - tierRank(b))
  return items
}
