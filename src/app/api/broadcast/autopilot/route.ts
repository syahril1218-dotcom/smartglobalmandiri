import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { nextGoldenTime, buildProductMessage } from '@/lib/broadcast'

export const dynamic = 'force-dynamic'

/**
 * POST /api/broadcast/autopilot
 * Auto-schedule broadcasts for the next N days to all configured platforms.
 * Picks random featured/active products for each golden time slot.
 *
 * Body: { days?: number, platforms?: string[], productIds?: string[] }
 */
export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const days = body.days || 7
  const platforms = body.platforms || ['telegram', 'whatsapp', 'facebook']
  const productIds = body.productIds as string[] | undefined

  // Get products to broadcast
  let products
  if (productIds && productIds.length > 0) {
    products = await db.product.findMany({
      where: { id: { in: productIds }, isActive: true },
    })
  } else {
    // Pick random featured + active products
    products = await db.product.findMany({
      where: { isActive: true },
      orderBy: { soldCount: 'desc' },
      take: days * platforms.length, // enough for each slot
    })
  }

  if (products.length === 0) {
    return NextResponse.json({ ok: false, message: 'Tidak ada produk aktif untuk di-broadcast' })
  }

  // Get configured platforms
  const settings = await db.setting.findMany()
  const map: Record<string, string> = {}
  for (const s of settings) map[s.key] = s.value

  const configuredPlatforms = platforms.filter(p => {
    if (p === 'telegram') return !!map.telegram_bot_token
    if (p === 'whatsapp') return !!map.whatsapp_api_token && !!map.whatsapp_phone_id
    if (p === 'facebook' || p === 'instagram') return !!map.facebook_page_token
    return false
  })

  if (configuredPlatforms.length === 0) {
    return NextResponse.json({
      ok: false,
      message: 'Belum ada platform yang dikonfigurasi. Setup dulu di menu Platform Setup.',
    })
  }

  // Schedule broadcasts for each day, each platform, each golden time
  const scheduled: any[] = []
  let productIndex = 0
  const now = new Date()

  for (let day = 0; day < days; day++) {
    for (const platform of configuredPlatforms) {
      // Get next golden time for this platform starting from this day
      const dayStart = new Date(now)
      dayStart.setDate(dayStart.getDate() + day)
      dayStart.setHours(0, 0, 0, 0)

      const nextSlot = await nextGoldenTime(platform, dayStart)
      // Only schedule if it's in the future
      if (nextSlot > now) {
        const product = products[productIndex % products.length]
        productIndex++

        // Custom message based on platform
        const message = buildProductMessage(product)
        const finalMessage = platform === 'telegram'
          ? message
          : platform === 'whatsapp'
          ? message.replace(/<\/?b>/g, '*').replace(/<[^>]+>/g, '')
          : message.replace(/<\/?b>/g, '').replace(/<[^>]+>/g, '')

        const broadcast = await db.broadcast.create({
          data: {
            productId: product.id,
            platform,
            message: finalMessage,
            scheduledAt: nextSlot,
            status: 'pending',
          },
          include: { product: { select: { name: true, slug: true } } },
        })
        scheduled.push({
          id: broadcast.id,
          platform,
          productName: broadcast.product.name,
          scheduledAt: nextSlot.toISOString(),
        })
      }
    }
  }

  return NextResponse.json({
    ok: true,
    message: `${scheduled.length} broadcast dijadwalkan untuk ${days} hari ke depan ke ${configuredPlatforms.length} platform`,
    scheduled,
    stats: {
      days,
      platforms: configuredPlatforms,
      totalScheduled: scheduled.length,
    },
  })
}

/**
 * DELETE /api/broadcast/autopilot
 * Cancel all pending broadcasts (auto-pilot reset).
 */
export async function DELETE() {
  const result = await db.broadcast.deleteMany({
    where: { status: 'pending' },
  })
  return NextResponse.json({
    ok: true,
    deleted: result.count,
    message: `${result.count} broadcast pending dibatalkan`,
  })
}
