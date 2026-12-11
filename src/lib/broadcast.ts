/** Broadcast scheduling & dispatch logic. */
import { db } from './db'
import { sendTelegramMessage } from './platforms/telegram'
import { sendWhatsAppMessage } from './platforms/whatsapp'
import { postToFacebook } from './platforms/facebook'

export type Platform = 'telegram' | 'whatsapp' | 'facebook' | 'instagram'

export interface BroadcastInput {
  productId: string
  platform: Platform
  scheduledAt: string // ISO
  customMessage?: string
  targetChatId?: string // for telegram/whatsapp direct message
}

export function buildProductMessage(p: {
  name: string
  shortDesc: string | null
  price: number | bigint
  originalPrice?: number | bigint | null
  slug: string
  location?: string | null
  imageUrl?: string | null
}, siteUrl: string = 'https://smartglobalmandiri.com'): string {
  const lines: string[] = []
  lines.push(`🛍️ <b>${p.name}</b>`)
  lines.push('')
  if (p.shortDesc) lines.push(p.shortDesc.replace(/<[^>]+>/g, ''))
  lines.push('')
  const priceNum = Number(p.price)
  const coretNum = p.originalPrice != null ? Number(p.originalPrice) : 0
  lines.push(`💰 Harga: <b>Rp ${priceNum.toLocaleString('id-ID')}</b>`)
  if (coretNum && coretNum > priceNum) {
    const disc = Math.round(((coretNum - priceNum) / coretNum) * 100)
    lines.push(`  (Coret Rp ${coretNum.toLocaleString('id-ID')} · Hemat ${disc}%)`)
  }
  if (p.location) lines.push(`📍 ${p.location}`)
  lines.push('')
  lines.push(`🔗 Lihat detail: ${siteUrl}/?view=product&slug=${p.slug}`)
  lines.push('')
  lines.push(`💬 Chat langsung: https://wa.me/6282122154618?text=${encodeURIComponent(`Halo produk SGM..., saya tertarik dengan ${p.name} yang saya lihat di Produk SGM, link ${siteUrl}/?view=product&slug=${p.slug}. Apakah masih tersedia?`)}`)
  return lines.join('\n')
}

/**
 * Get "golden time" windows for a platform (returns array of [startHour, endHour]).
 */
export async function getGoldenTimes(platform: Platform): Promise<Array<[number, number]>> {
  const settingKey = `golden_time_${platform === 'instagram' ? 'facebook' : platform}`
  const setting = await db.setting.findUnique({ where: { key: settingKey } })
  if (!setting?.value) {
    // Defaults
    const defaults: Record<string, string> = {
      whatsapp: '19:00-21:00',
      facebook: '11:00-13:00,20:00-22:00',
      telegram: '07:00-09:00,18:00-20:00',
    }
    const val = defaults[platform] || '09:00-21:00'
    return val.split(',').map(s => {
      const [a, b] = s.trim().split('-')
      return [parseInt(a.split(':')[0]), parseInt(b.split(':')[0])] as [number, number]
    })
  }
  return setting.value.split(',').map(s => {
    const [a, b] = s.trim().split('-')
    return [parseInt(a.split(':')[0]), parseInt(b.split(':')[0])] as [number, number]
  })
}

/**
 * Find next "golden time" slot after a given date.
 * Returns the next time when broadcasts should fire for that platform.
 */
export async function nextGoldenTime(platform: Platform, from: Date = new Date()): Promise<Date> {
  const windows = await getGoldenTimes(platform)
  const now = new Date(from)
  // Try today's windows first
  for (const [start, end] of windows.sort((a, b) => a[0] - b[0])) {
    const todayStart = new Date(now)
    todayStart.setHours(start, 0, 0, 0)
    if (todayStart > now) return todayStart
  }
  // Tomorrow's first window
  const [firstStart] = windows.sort((a, b) => a[0] - b[0])[0]
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)
  tomorrow.setHours(firstStart, 0, 0, 0)
  return tomorrow
}

/**
 * Schedule a broadcast for a product to a platform, auto-picking next golden time.
 */
export async function scheduleBroadcast(input: BroadcastInput) {
  return db.broadcast.create({
    data: {
      productId: input.productId,
      platform: input.platform,
      message: input.customMessage || '',
      scheduledAt: new Date(input.scheduledAt),
      status: 'pending',
    },
    include: { product: true },
  })
}

/**
 * Process all pending broadcasts whose scheduledAt <= now.
 * Returns summary of what happened.
 */
export async function processPendingBroadcasts(): Promise<{
  processed: number
  sent: number
  failed: number
  details: Array<{ id: string; platform: string; status: string; error?: string }>
}> {
  const pending = await db.broadcast.findMany({
    where: {
      status: 'pending',
      scheduledAt: { lte: new Date() },
    },
    include: { product: true },
    take: 20,
  })

  const details: Array<{ id: string; platform: string; status: string; error?: string }> = []
  let sent = 0
  let failed = 0

  for (const b of pending) {
    const message = b.message || buildProductMessage(b.product)
    let result: { ok: boolean; error?: string }

    if (b.platform === 'telegram') {
      // Need a chat id — for broadcast mode, send to admin's saved chat_id
      const chatIdSetting = await db.setting.findUnique({ where: { key: 'telegram_chat_id' } })
      const chatId = chatIdSetting?.value || b.message // fallback
      if (!chatId) {
        result = { ok: false, error: 'No telegram chat_id configured' }
      } else {
        result = await sendTelegramMessage(chatId, message, b.product.imageUrl || undefined)
      }
    } else if (b.platform === 'whatsapp') {
      // Broadcast WhatsApp to admin's own number as a "test" or to a subscriber list.
      // In production, this would use a WhatsApp Broadcast List / template message.
      const waConfig = await import('./platforms/whatsapp').then(m => m.getWhatsAppConfig())
      if (!waConfig.enabled || !waConfig.number) {
        result = { ok: false, error: 'WhatsApp Cloud API not configured' }
      } else {
        result = await sendWhatsAppMessage(waConfig.number, message, b.product.imageUrl || undefined)
      }
    } else if (b.platform === 'facebook' || b.platform === 'instagram') {
      result = await postToFacebook(message, b.product.imageUrl || undefined)
    } else {
      result = { ok: false, error: 'Unknown platform' }
    }

    await db.broadcast.update({
      where: { id: b.id },
      data: {
        status: result.ok ? 'sent' : 'failed',
        sentAt: result.ok ? new Date() : null,
        errorLog: result.error || null,
      },
    })

    if (result.ok) sent++; else failed++
    details.push({
      id: b.id,
      platform: b.platform,
      status: result.ok ? 'sent' : 'failed',
      error: result.error,
    })
  }

  return { processed: pending.length, sent, failed, details }
}

/**
 * Get a snapshot of broadcast statistics for the dashboard.
 */
export async function getBroadcastStats() {
  const [pending, sent, failed, today] = await Promise.all([
    db.broadcast.count({ where: { status: 'pending' } }),
    db.broadcast.count({ where: { status: 'sent' } }),
    db.broadcast.count({ where: { status: 'failed' } }),
    db.broadcast.count({
      where: {
        createdAt: {
          gte: new Date(new Date().setHours(0, 0, 0, 0)),
        },
      },
    }),
  ])
  return { pending, sent, failed, today }
}
