import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { pingContentIndexNow } from '@/lib/seo-indexnow'
import { safePrice, safeIntField } from '@/lib/safe-price'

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

  // Increment view count (fire-and-forget, don't block response)
  db.product.update({
    where: { id: product.id },
    data: { viewCount: { increment: 1 } },
  }).catch(() => {})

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
    // (Int overflow untuk harga properti/mobil mewah > Rp 2,147 Miliar → priceLabel string).
    for (const f of ['stock','categoryId']) {
      if (body[f] !== undefined && body[f] !== null && body[f] !== '') data[f] = Number(body[f])
    }
    if ('price' in body || 'priceLabel' in body) {
      const safe = safePrice(body.price, body.priceLabel)
      if ('price' in body) data.price = safe.price
      if ('priceLabel' in body) {
        data.priceLabel = body.priceLabel === '' ? null : (String(body.priceLabel).trim() || null)
      } else if (safe.overflowed) {
        data.priceLabel = safe.priceLabel  // auto-set label saat price overflow (admin edit harga saja)
      }
    }
    if ('originalPrice' in body) data.originalPrice = safeIntField(body.originalPrice)
    if ('priceMin' in body) data.priceMin = safeIntField(body.priceMin)
    if ('priceMax' in body) data.priceMax = safeIntField(body.priceMax)
    // Boolean
    for (const f of ['isFeatured','isPremium','isActive','seoKeywordsVisible']) {
      if (f in body) data[f] = !!body[f]
    }

    // Ambil isActive lama sebelum update — untuk deteksi transisi → active (ping real-time
    // HANYA saat reaktivasi, supaya edit produk aktif tetap cepat. Cron harian safety net).
    const before = await db.product.findUnique({ where: { id }, select: { isActive: true } })

    const product = await db.product.update({
      where: { id },
      data,
      include: { category: true },
    })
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
  await db.product.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
