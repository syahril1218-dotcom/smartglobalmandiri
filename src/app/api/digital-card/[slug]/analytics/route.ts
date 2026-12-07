import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// GET /api/digital-card/[slug]/analytics — return analytics detail (admin only)
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const session = getSession(req.headers.get('cookie'))
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { slug } = await params
    const card = await db.digitalCard.findUnique({ where: { slug }, select: { id: true } })
    if (!card) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    // Get total logs
    const totalLogs = await db.visitorLog.count({ where: { cardId: card.id } })

    // Get logs from last 7 days
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
    const weekLogs = await db.visitorLog.count({
      where: { cardId: card.id, createdAt: { gte: sevenDaysAgo } },
    })

    // Get logs from today
    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)
    const todayLogs = await db.visitorLog.count({
      where: { cardId: card.id, createdAt: { gte: todayStart } },
    })

    // Aggregate by device
    const byDevice = await db.visitorLog.groupBy({
      by: ['device'],
      where: { cardId: card.id },
      _count: true,
    })

    // Aggregate by browser
    const byBrowser = await db.visitorLog.groupBy({
      by: ['browser'],
      where: { cardId: card.id },
      _count: true,
    })

    // Aggregate by OS
    const byOS = await db.visitorLog.groupBy({
      by: ['os'],
      where: { cardId: card.id },
      _count: true,
    })

    // Aggregate by country
    const byCountry = await db.visitorLog.groupBy({
      by: ['country'],
      where: { cardId: card.id, country: { not: null } },
      _count: true,
      orderBy: { _count: { country: 'desc' } },
      take: 10,
    })

    // Aggregate by city
    const byCity = await db.visitorLog.groupBy({
      by: ['city'],
      where: { cardId: card.id, city: { not: null } },
      _count: true,
      orderBy: { _count: { city: 'desc' } },
      take: 10,
    })

    // Daily views for last 7 days
    const dailyViews: { date: string; count: number }[] = []
    for (let i = 6; i >= 0; i--) {
      const dayStart = new Date()
      dayStart.setDate(dayStart.getDate() - i)
      dayStart.setHours(0, 0, 0, 0)
      const dayEnd = new Date(dayStart)
      dayEnd.setDate(dayEnd.getDate() + 1)
      const count = await db.visitorLog.count({
        where: { cardId: card.id, createdAt: { gte: dayStart, lt: dayEnd } },
      })
      dailyViews.push({
        date: dayStart.toISOString().split('T')[0],
        count,
      })
    }

    // Recent visitors (last 20)
    const recentVisitors = await db.visitorLog.findMany({
      where: { cardId: card.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: {
        device: true,
        browser: true,
        os: true,
        country: true,
        city: true,
        referrer: true,
        createdAt: true,
      },
    })

    return NextResponse.json({
      ok: true,
      analytics: {
        totalViews: totalLogs,
        todayViews: todayLogs,
        weekViews: weekLogs,
        byDevice: byDevice.map((d: any) => ({ name: d.device || 'unknown', count: d._count })),
        byBrowser: byBrowser.map((b: any) => ({ name: b.browser || 'unknown', count: b._count })),
        byOS: byOS.map((o: any) => ({ name: o.os || 'unknown', count: o._count })),
        byCountry: byCountry.map((c: any) => ({ name: c.country || 'unknown', count: c._count })),
        byCity: byCity.map((c: any) => ({ name: c.city || 'unknown', count: c._count })),
        dailyViews,
        recentVisitors: recentVisitors.map((v: any) => ({
          device: v.device,
          browser: v.browser,
          os: v.os,
          country: v.country,
          city: v.city,
          referrer: v.referrer,
          time: v.createdAt.toISOString(),
        })),
      },
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
