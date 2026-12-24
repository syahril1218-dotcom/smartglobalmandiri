import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { bumpCounter, bumpViewCountSafe } from '@/lib/view-count'

export const dynamic = 'force-dynamic'
export const maxDuration = 10

// GET — detail by slug (public, approved only)
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params
    const item = await db.iklanProduk.findUnique({ where: { slug } })
    if (!item || item.status !== 'approved') {
      return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 })
    }
    // Increment view count (fire-and-forget) — tanpa mengubah updatedAt (lastmod sitemap)
    bumpViewCountSafe('IklanProduk', item.id)
    return NextResponse.json({ item })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// POST — track action: view | klikWa | klikProduk | share
export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params
    const body = await req.json()
    const action = body.action || 'view'
    const item = await db.iklanProduk.findUnique({ where: { slug } })
    if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const field = action === 'klikWa' ? 'klikWaCount'
      : action === 'klikProduk' ? 'klikProdukCount'
      : action === 'share' ? 'shareCount'
      : 'viewCount'

    // Counter interaksi (bukan perubahan isi) — jangan ikut menggeser updatedAt/lastmod sitemap
    await bumpCounter('IklanProduk', field, item.id)
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
