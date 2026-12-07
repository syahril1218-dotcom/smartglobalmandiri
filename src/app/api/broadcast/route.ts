import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const url = new URL(req.url)
  const status = url.searchParams.get('status')
  const platform = url.searchParams.get('platform')
  const limit = parseInt(url.searchParams.get('limit') || '50')

  const where: any = {}
  if (status) where.status = status
  if (platform) where.platform = platform

  const broadcasts = await db.broadcast.findMany({
    where,
    include: { product: { select: { id: true, name: true, slug: true, imageUrl: true, price: true } } },
    orderBy: { scheduledAt: 'desc' },
    take: limit,
  })
  return NextResponse.json({ broadcasts })
}

export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { productId, platform, scheduledAt, customMessage, autoGoldenTime } = body

  if (!productId || !platform) {
    return NextResponse.json({ error: 'productId dan platform wajib diisi' }, { status: 400 })
  }

  let finalScheduledAt = scheduledAt
  if (autoGoldenTime || !scheduledAt) {
    const { nextGoldenTime } = await import('@/lib/broadcast')
    const next = await nextGoldenTime(platform, new Date())
    finalScheduledAt = next.toISOString()
  }

  const { scheduleBroadcast } = await import('@/lib/broadcast')
  const broadcast = await scheduleBroadcast({
    productId,
    platform,
    scheduledAt: finalScheduledAt,
    customMessage,
  })
  return NextResponse.json(broadcast)
}
