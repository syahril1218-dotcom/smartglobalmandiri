import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { pingContentIndexNow } from '@/lib/seo-indexnow'
import { safePrice, safeBigIntField, updateProductSafe } from '@/lib/safe-price'
import { bumpViewCountSafe } from '@/lib/view-count'

export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  let product: any = null
  try {
    product = await db.product.findUnique({
      where: { id },
      include: { category: true },
    })
  } catch {
    // invalid cuid format
  }
  if (!product) {
    product = await db.product.findUnique({
      where: { slug: id },
      include: { category: true },
    })
  }
  if (!product) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  // Increment view count (fire-and-forget, don't block response) — tanpa mengubah updatedAt
  // (updatedAt = lastmod sitemap; view bukan perubahan isi)
  bumpViewCountSafe('Product', product.id)

  const related = await db.product.findMany({
    where: {
      categoryId: product.categoryId,
      isActive: true,
      id: { not: product.id },
    },
    take: 6,
    orderBy: { soldCount: 'desc' },
    select: {
      id: true, name: true, slug: true, price: true, originalPrice: true, priceLabel: true,
      imageUrl: true, rating: true, soldCount: true, location: true,
    },
  })

  return NextResponse.json({ product, related })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  try {
    const body = await req.json()

    // Keywords length cap (Batch 4): max 200000 char per keyword field.
    // Naik dari 5000 → 200000 supaya generate 5000 keyword (≈110k char) bisa di-save tanpa error.
    const KW_MAX = 200000
    for (const f of ['keywords', 'seoKeywords', 'seoKeywordsList'] as const) {
      const v = (body as any)[f]
      if (typeof v === 'string' && v.length > KW_MAX) {
        return NextResponse.json({ error: `Field ${f} melebihi ${KW_MAX} char (${v.length}). Potong dahulu.` }, { status: 400 })
      }
    }

    // Explicit field map (NO raw spread) — empty string → null untuk nullable (hindari FK/clean DB).
    const data: any = {}
    const NULLABLE_STR = ['description','shortDesc','imageUrl','images','keywords','location',
      'seoTitle','seoDescription','seoH1','seoH2','seoH3','seoKeywords','seoKeywordsList',
      'iklanHooked','floatingWaText','shareWaText','tipe','brand','spesifikasi','whatsappClosing',
      'videoUrl','cpNama','cpWhatsapp','cpEmail','cpToko','cpEcommerce','cpSosmed',
      'cpLokasi','cpCatatan','gambarTambahan','siteId']
    for (const f of NULLABLE_STR) {
      if (f in body) data[f] = body[f] === '' ? null : body[f]
    }
    // Numeric — parse hanya kalau non-empty non-null (NaN crash dihindari).
    // price/priceLabel/originalPrice/priceMin/priceMax ditangani terpisah via safePrice
    // (BigInt — cover harga sampai Rp 10 Triliun+ untuk properti/mobil mewah).
    for (const f of ['stock','categoryId']) {
      if (body[f] !== undefined && body[f] !== null && body[f] !== '') data[f] = Number(body[f])
    }
    // FIX bug harga null: EditFormModal selalu mengirim priceLabel (null untuk produk
    // normal). String(null) → "null" (STRING) tersimpan di DB → tampilan harga jadi
    // literal "null" + safePrice memaksa price=0 (harga yang diisi admin HILANG).
    // Bersihkan dulu: null/undefined/''/'null' → null, baru dipakai safePrice.
    const rawLabel = 'priceLabel' in body ? body.priceLabel : undefined
    const cleanedLabel = (rawLabel === null || rawLabel === undefined || String(rawLabel).trim() === '' || String(rawLabel).trim().toLowerCase() === 'null')
      ? null
      : String(rawLabel).trim()
    const safe = ('price' in body || 'priceLabel' in body) ? safePrice(body.price, cleanedLabel) : null
    if (safe) {
      if ('price' in body) data.price = safe.price
      if ('priceLabel' in body) {
        data.priceLabel = cleanedLabel
      }
    }
    if ('originalPrice' in body) data.originalPrice = safeBigIntField(body.originalPrice)
    if ('priceMin' in body) data.priceMin = safeBigIntField(body.priceMin)
    if ('priceMax' in body) data.priceMax = safeBigIntField(body.priceMax)
    // Boolean
    for (const f of ['isFeatured','isPremium','isActive','seoKeywordsVisible']) {
      if (f in body) data[f] = !!body[f]
    }

    // Ambil isActive lama sebelum update — untuk deteksi transisi → active (ping real-time
    // HANYA saat reaktivasi, supaya edit produk aktif tetap cepat. Cron harian safety net).
    const before = await db.product.findUnique({ where: { id }, select: { isActive: true } })

    const product = await updateProductSafe(db, id, data, safe ?? { overflowed: false, fallbackLabel: null })
    if (before && !before.isActive && product.isActive) {
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'
      await pingContentIndexNow(`${siteUrl}/produk/${product.slug}`, siteUrl)
    }
    return NextResponse.json(product)
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Gagal update produk' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  // Master-Slave antar website: hapus produk ini TIDAK boleh mengganggu data website lain.
  // 1) Kalau produk ini MASTER: UNLINK semua slave (Product + IklanProduk yang menunjuk
  //    masterId=id) → slave jadi standalone di website masing-masing (data produk website
  //    lain TETAP ADA — tidak terhapus, tidak berubah). Baru hapus master-nya.
  // 2) Kalau produk ini SLAVE: hapus hanya row ini — master + website lain tidak tersentuh.
  await db.product.updateMany({ where: { masterId: id }, data: { masterId: null } }).catch(() => {})
  await db.iklanProduk.updateMany({ where: { masterId: id }, data: { masterId: null } }).catch(() => {})
  await db.product.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
