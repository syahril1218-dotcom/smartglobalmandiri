import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { pingContentIndexNow } from '@/lib/seo-indexnow'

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
  const body = await req.json()

  const data: any = { ...body }
  if (data.price != null) data.price = parseInt(data.price)
  if (data.originalPrice != null) data.originalPrice = parseInt(data.originalPrice)
  if (data.stock != null) data.stock = parseInt(data.stock)
  if (data.categoryId != null) data.categoryId = parseInt(data.categoryId)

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
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  await db.product.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
