import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

/** GET /api/traffic/public — public traffic stats for widget */
export async function GET() {
  const now = new Date()
  const todayStart = new Date(now)
  todayStart.setHours(0, 0, 0, 0)
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

  const [today, week, month, total] = await Promise.all([
    db.trafficEvent.groupBy({ by: ['sessionId'], where: { createdAt: { gte: todayStart } } }),
    db.trafficEvent.groupBy({ by: ['sessionId'], where: { createdAt: { gte: weekAgo } } }),
    db.trafficEvent.groupBy({ by: ['sessionId'], where: { createdAt: { gte: monthAgo } } }),
    db.trafficEvent.groupBy({ by: ['sessionId'] }),
  ])

  return NextResponse.json({
    today: today.length,
    week: week.length,
    month: month.length,
    total: total.length,
  })
}
