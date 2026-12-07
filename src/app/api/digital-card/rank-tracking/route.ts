import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { db } from '@/lib/db'
import { detectGoogleIndex, buildGscLinks } from '@/lib/google-detect'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const SITE_BASE = 'https://smartglobalmandiri.com'

/**
 * POST /api/digital-card/rank-tracking
 * Body: { slug?, action }
 * action: 'check-index' (perlu slug) | 'check-all' (batch semua kartu aktif)
 * Auto-detect Google index/rank untuk Kartu Nama Digital. Tidak simpan ke DB (DigitalCard belum punya field rank),
 * return hasil ke client untuk ditampilkan.
 */
export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const { slug, action } = body

    // === BATCH: Auto-Detect Semua Kartu ===
    if (action === 'check-all') {
      const cards = await db.digitalCard.findMany({
        where: { isActive: true },
        select: { slug: true, name: true, companyName: true, position: true },
        take: 50,
      })
      let indexedCount = 0, notIndexedCount = 0, unknownCount = 0
      const results: any[] = []
      for (const c of cards) {
        const cardUrl = `${SITE_BASE}/${c.slug}`
        const query = `${c.name} ${c.companyName || ''} ${c.position}`.trim()
        const { indexed, rank } = await detectGoogleIndex(cardUrl, query)
        if (indexed === true) indexedCount++
        else if (indexed === false) notIndexedCount++
        else unknownCount++
        results.push({ slug: c.slug, name: c.name, indexed, rank })
      }
      return NextResponse.json({
        ok: true,
        total: cards.length,
        indexed: indexedCount,
        notIndexed: notIndexedCount,
        unknown: unknownCount,
        results,
      })
    }

    // === PER KARTU ===
    if (action === 'check-index') {
      if (!slug) return NextResponse.json({ error: 'slug wajib' }, { status: 400 })
      const card = await db.digitalCard.findUnique({ where: { slug }, select: { slug: true, name: true, companyName: true, position: true } })
      if (!card) return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 })
      const cardUrl = `${SITE_BASE}/${card.slug}`
      const query = `${card.name} ${card.companyName || ''} ${card.position}`.trim()
      const { indexed, rank } = await detectGoogleIndex(cardUrl, query)
      return NextResponse.json({
        ok: true,
        indexed,
        rank,
        cardUrl,
        cardUrlFull: `${SITE_BASE}/card/${card.slug}`,
        gscLinks: buildGscLinks(cardUrl, query),
      })
    }

    return NextResponse.json({ error: 'action tidak dikenal' }, { status: 400 })
  } catch (e: any) {
    console.error('KND rank tracking error:', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

/** GET ?slug=xxx → return cardUrl + GSC links untuk kartu */
export async function GET(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const slug = req.nextUrl.searchParams.get('slug')
    if (!slug) return NextResponse.json({ error: 'slug wajib' }, { status: 400 })
    const card = await db.digitalCard.findUnique({ where: { slug }, select: { slug: true, name: true, companyName: true, position: true, viewCount: true } })
    if (!card) return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 })

    const cardUrl = `${SITE_BASE}/${card.slug}`
    const query = `${card.name} ${card.companyName || ''} ${card.position}`.trim()
    return NextResponse.json({
      ok: true,
      cardUrl,
      cardUrlFull: `${SITE_BASE}/card/${card.slug}`,
      viewCount: card.viewCount,
      gscLinks: buildGscLinks(cardUrl, query),
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
