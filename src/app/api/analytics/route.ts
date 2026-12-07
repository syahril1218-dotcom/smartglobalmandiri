import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export const dynamic = 'force-dynamic'

/**
 * GET /api/analytics
 * Returns analytics data:
 *  - Broadcast stats per platform (sent, failed, pending)
 *  - Traffic last 7 days
 *  - Top products by sold count
 *  - Customer growth (last 30 days)
 */
export async function GET(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const now = new Date()
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

  // Broadcast stats per platform
  const broadcasts = await db.broadcast.groupBy({
    by: ['platform', 'status'],
    _count: true,
  })
  const broadcastStats: Record<string, { sent: number; failed: number; pending: number }> = {}
  for (const b of broadcasts) {
    if (!broadcastStats[b.platform]) broadcastStats[b.platform] = { sent: 0, failed: 0, pending: 0 }
    broadcastStats[b.platform][b.status as 'sent' | 'failed' | 'pending'] = b._count
  }

  // Traffic last 7 days (daily breakdown)
  const trafficEvents = await db.trafficEvent.findMany({
    where: { createdAt: { gte: sevenDaysAgo } },
    select: { createdAt: true, sessionId: true },
  })
  const dailyTraffic: Array<{ date: string; visitors: number; pageViews: number }> = []
  for (let i = 6; i >= 0; i--) {
    const day = new Date(now)
    day.setDate(day.getDate() - i)
    day.setHours(0, 0, 0, 0)
    const nextDay = new Date(day)
    nextDay.setDate(nextDay.getDate() + 1)
    const dayEvents = trafficEvents.filter(e => e.createdAt >= day && e.createdAt < nextDay)
    const uniqueSessions = new Set(dayEvents.map(e => e.sessionId))
    dailyTraffic.push({
      date: day.toISOString().slice(0, 10),
      visitors: uniqueSessions.size,
      pageViews: dayEvents.length,
    })
  }

  // Top products
  const topProducts = await db.product.findMany({
    orderBy: { soldCount: 'desc' },
    take: 10,
    select: {
      id: true, name: true, slug: true, price: true,
      soldCount: true, rating: true, reviewCount: true,
      imageUrl: true,
      category: { select: { name: true } },
    },
  })

  // Customer growth last 30 days
  const customers = await db.customer.findMany({
    where: { createdAt: { gte: thirtyDaysAgo } },
    select: { createdAt: true, status: true, source: true },
  })
  const customerGrowth: Array<{ date: string; newCustomers: number }> = []
  for (let i = 29; i >= 0; i--) {
    const day = new Date(now)
    day.setDate(day.getDate() - i)
    day.setHours(0, 0, 0, 0)
    const nextDay = new Date(day)
    nextDay.setDate(nextDay.getDate() + 1)
    const dayCustomers = customers.filter(c => c.createdAt >= day && c.createdAt < nextDay)
    customerGrowth.push({
      date: day.toISOString().slice(0, 10),
      newCustomers: dayCustomers.length,
    })
  }

  // Customer status breakdown
  const customerStatus = await db.customer.groupBy({
    by: ['status'],
    _count: true,
  })

  // Customer source breakdown
  const customerSource = await db.customer.groupBy({
    by: ['source'],
    _count: true,
  })

  // Recent broadcasts
  const recentBroadcasts = await db.broadcast.findMany({
    take: 10,
    orderBy: { createdAt: 'desc' },
    include: { product: { select: { name: true, slug: true, imageUrl: true } } },
  })

  // Conversion funnel: visitors → customers → handled
  const totalVisitors = await db.trafficEvent.groupBy({
    by: ['sessionId'],
    where: { createdAt: { gte: thirtyDaysAgo } },
  })
  const totalCustomers = customers.length
  const handledCustomers = customers.filter(c => c.status === 'handled').length

  return NextResponse.json({
    broadcastStats: Object.entries(broadcastStats).map(([platform, stats]) => ({
      platform,
      ...stats,
      total: stats.sent + stats.failed + stats.pending,
      successRate: stats.sent + stats.failed > 0
        ? Math.round((stats.sent / (stats.sent + stats.failed)) * 100)
        : 0,
    })),
    dailyTraffic,
    topProducts,
    customerGrowth,
    customerStatus: customerStatus.map(c => ({ status: c.status, count: c._count })),
    customerSource: customerSource.map(c => ({ source: c.source, count: c._count })),
    recentBroadcasts: recentBroadcasts.map(b => ({
      id: b.id,
      platform: b.platform,
      status: b.status,
      productName: b.product?.name,
      scheduledAt: b.scheduledAt,
      sentAt: b.sentAt,
    })),
    funnel: {
      visitors: totalVisitors.length,
      customers: totalCustomers,
      handled: handledCustomers,
      conversionRate: totalVisitors.length > 0
        ? ((totalCustomers / totalVisitors.length) * 100).toFixed(2) + '%'
        : '0%',
      closeRate: totalCustomers > 0
        ? ((handledCustomers / totalCustomers) * 100).toFixed(2) + '%'
        : '0%',
    },
  })
}
