import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

// GET /api/digital-card/[slug]/stats — return view stats WITHOUT incrementing
// Dipakai untuk real-time widget di card page (auto-refresh setiap 30s)
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params
    const card = await db.digitalCard.findUnique({
      where: { slug },
      select: {
        id: true,
        viewCount: true,
        createdAt: true,
        isActive: true,
      },
    })

    if (!card || !card.isActive) {
      return NextResponse.json({ error: 'Card not found' }, { status: 404 })
    }

    // Hitung estimasi views hari ini & minggu ini berdasarkan createdAt
    // (Simplified — tidak ada tracking timestamp per view, jadi pakai rata-rata)
    const now = new Date()
    const createdDate = new Date(card.createdAt)
    const daysSinceCreated = Math.max(1, Math.ceil((now.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24)))
    const avgViewsPerDay = card.viewCount / daysSinceCreated

    // Estimasi views hari ini (rata-rata harian)
    const estimatedTodayViews = Math.round(avgViewsPerDay)
    // Estimasi views minggu ini (7 hari)
    const estimatedWeekViews = Math.round(avgViewsPerDay * 7)

    return NextResponse.json({
      ok: true,
      stats: {
        totalViews: card.viewCount,
        estimatedTodayViews,
        estimatedWeekViews,
        daysSinceCreated,
        avgViewsPerDay: Math.round(avgViewsPerDay * 10) / 10,
        lastUpdated: now.toISOString(),
      },
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
