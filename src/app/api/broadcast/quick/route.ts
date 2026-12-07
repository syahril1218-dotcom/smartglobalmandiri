import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { buildProductMessage } from '@/lib/broadcast'
import { sendTelegramMessage } from '@/lib/platforms/telegram'
import { sendWhatsAppMessage } from '@/lib/platforms/whatsapp'
import { postToFacebook } from '@/lib/platforms/facebook'

export const dynamic = 'force-dynamic'

/**
 * POST /api/broadcast/quick
 * Quick broadcast: send ONE product to ALL configured platforms immediately.
 *
 * Body: { productId, platforms?: string[] }
 */
export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { productId, platforms } = await req.json()
  if (!productId) return NextResponse.json({ error: 'productId wajib diisi' }, { status: 400 })

  const product = await db.product.findUnique({
    where: { id: productId },
    include: { category: true },
  })
  if (!product) return NextResponse.json({ error: 'Produk tidak ditemukan' }, { status: 404 })

  // Get settings
  const settings = await db.setting.findMany()
  const map: Record<string, string> = {}
  for (const s of settings) map[s.key] = s.value

  // Determine which platforms are configured
  const targetPlatforms = platforms || ['telegram', 'whatsapp', 'facebook']
  const configured: string[] = []
  for (const p of targetPlatforms) {
    if (p === 'telegram' && map.telegram_bot_token) configured.push(p)
    if (p === 'whatsapp' && map.whatsapp_api_token && map.whatsapp_phone_id) configured.push(p)
    if ((p === 'facebook' || p === 'instagram') && map.facebook_page_token) configured.push(p)
  }

  if (configured.length === 0) {
    return NextResponse.json({
      ok: false,
      message: 'Belum ada platform yang dikonfigurasi. Setup dulu di menu Platform Setup.',
    })
  }

  // Build message (strip HTML for non-telegram)
  const results: Array<{ platform: string; ok: boolean; message: string }> = []

  for (const platform of configured) {
    const rawMessage = buildProductMessage(product)
    const message = platform === 'telegram'
      ? rawMessage
      : rawMessage.replace(/<\/?b>/g, platform === 'whatsapp' ? '*' : '').replace(/<[^>]+>/g, '')

    let result
    try {
      if (platform === 'telegram') {
        if (!map.telegram_chat_id) {
          result = { ok: false, message: 'Chat ID Telegram belum diisi' }
        } else {
          result = await sendTelegramMessage(map.telegram_chat_id, message, product.imageUrl || undefined)
          if (!result.ok) result.message = result.error
        }
      } else if (platform === 'whatsapp') {
        // Send to admin's own number as "broadcast" (in production: use WhatsApp Template + broadcast list)
        const target = map.whatsapp_number || '6282122154618'
        result = await sendWhatsAppMessage(target, message, product.imageUrl || undefined)
        if (!result.ok) result.message = result.error
      } else if (platform === 'facebook' || platform === 'instagram') {
        result = await postToFacebook(message, product.imageUrl || undefined)
        if (!result.ok) result.message = result.error
      }
    } catch (e: any) {
      result = { ok: false, message: e.message }
    }

    results.push({ platform, ok: result?.ok || false, message: result?.ok ? 'Terkirim' : (result?.message || 'Gagal') })

    // Save to broadcast table as record
    await db.broadcast.create({
      data: {
        productId,
        platform,
        message,
        scheduledAt: new Date(),
        sentAt: result?.ok ? new Date() : null,
        status: result?.ok ? 'sent' : 'failed',
        errorLog: result?.ok ? null : result?.message,
      },
    })
  }

  const sent = results.filter(r => r.ok).length
  const failed = results.filter(r => !r.ok).length

  return NextResponse.json({
    ok: sent > 0,
    message: `${sent} platform terkirim, ${failed} gagal`,
    results,
    productName: product.name,
  })
}
