import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const now = new Date()
  const fiveMinAgo = new Date(now.getTime() - 5 * 60 * 1000)
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000)
  const todayStart = new Date(now)
  todayStart.setHours(0, 0, 0, 0)

  const [
    activeVisitors,
    activeSessions,
    todayVisitors,
    todayPageViews,
    recentEvents,
    topPages,
    deviceBreakdown,
    browserBreakdown,
    referrerBreakdown,
  ] = await Promise.all([
    db.trafficEvent.count({ where: { createdAt: { gte: fiveMinAgo } } }),
    db.trafficEvent.groupBy({
      by: ['sessionId'],
      where: { createdAt: { gte: fiveMinAgo } },
      _count: true,
    }),
    db.trafficEvent.groupBy({
      by: ['sessionId'],
      where: { createdAt: { gte: todayStart } },
      _count: true,
    }),
    db.trafficEvent.count({ where: { createdAt: { gte: todayStart } } }),
    db.trafficEvent.findMany({
      where: { createdAt: { gte: oneHourAgo } },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
    db.trafficEvent.groupBy({
      by: ['path'],
      where: { createdAt: { gte: todayStart } },
      _count: true,
      orderBy: { _count: { path: 'desc' } },
      take: 10,
    }),
    db.trafficEvent.groupBy({
      by: ['device'],
      where: { createdAt: { gte: todayStart } },
      _count: true,
    }),
    db.trafficEvent.groupBy({
      by: ['browser'],
      where: { createdAt: { gte: todayStart } },
      _count: true,
    }),
    db.trafficEvent.groupBy({
      by: ['referrer'],
      where: { createdAt: { gte: todayStart }, referrer: { not: null } },
      _count: true,
      orderBy: { _count: { referrer: 'desc' } },
      take: 5,
    }),
  ])

  return NextResponse.json({
    activeVisitors: activeSessions.length,
    activePageViews: activeVisitors,
    todayUniqueVisitors: todayVisitors.length,
    todayPageViews,
    recentEvents: recentEvents.map(e => ({
      id: e.id,
      path: e.path,
      device: e.device,
      browser: e.browser,
      referrer: e.referrer,
      time: e.createdAt,
    })),
    topPages: topPages.map(p => ({ path: p.path, count: p._count })),
    devices: deviceBreakdown.map(d => ({ name: d.device, count: d._count })),
    browsers: browserBreakdown.map(b => ({ name: b.browser, count: b._count })),
    referrers: referrerBreakdown.map(r => ({ name: r.referrer, count: r._count })),
    timestamp: now.toISOString(),
  })
}

export async function DELETE() {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  const result = await db.trafficEvent.deleteMany({
    where: { createdAt: { lt: thirtyDaysAgo } },
  })
  return NextResponse.json({ deleted: result.count })
}
