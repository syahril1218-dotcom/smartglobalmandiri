import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { generateReply } from '@/lib/chatbot'
import { sendTelegramMessage } from '@/lib/platforms/telegram'

export const dynamic = 'force-dynamic'

/**
 * Telegram Webhook receiver.
 * Telegram sends POST with update object.
 */
export async function POST(req: NextRequest) {
  try {
    const update = await req.json()
    const message = update.message || update.channel_post
    if (!message || !message.text) {
      return NextResponse.json({ ok: true })
    }

    const chatId = String(message.chat.id)
    const text = message.text || ''
    const fromName = message.from?.first_name || message.from?.username || 'Telegram User'

    // Find or create session
    let session = await db.chatSession.findFirst({
      where: { platform: 'telegram', externalId: chatId },
    })
    if (!session) {
      session = await db.chatSession.create({
        data: {
          platform: 'telegram',
          externalId: chatId,
          customerName: fromName,
          status: 'active',
        },
      })
    }

    // Save user message
    await db.chatMessage.create({
      data: { sessionId: session.id, role: 'user', content: text },
    })

    // Check for escalation command
    if (text.toLowerCase().match(/admin|manusia|cs|human/)) {
      await db.chatSession.update({
        where: { id: session.id },
        data: { status: 'escalated', lastMessage: text, lastAt: new Date() },
      })
      await sendTelegramMessage(chatId,
        '✅ Pesan Anda sudah diteruskan ke admin kami. Mohon tunggu sebentar ya Kak. ' +
        'Untuk respons lebih cepat, hubungi WhatsApp: 0821-2215-4618'
      )
      return NextResponse.json({ ok: true })
    }

    // Build history
    const history = await db.chatMessage.findMany({
      where: { sessionId: session.id },
      orderBy: { createdAt: 'asc' },
      take: 12,
    })
    const aiHistory = history.map(m => ({
      role: (m.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
      content: m.content,
    }))

    // Generate AI reply
    const reply = await generateReply(text, {
      sessionId: session.id,
      platform: 'telegram',
      customerName: fromName,
      history: aiHistory,
    })

    // Save bot reply
    await db.chatMessage.create({
      data: { sessionId: session.id, role: 'bot', content: reply },
    })

    // Update session
    await db.chatSession.update({
      where: { id: session.id },
      data: { lastMessage: text, lastAt: new Date() },
    })

    // Send reply back to Telegram
    await sendTelegramMessage(chatId, reply)

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    console.error('Telegram webhook error:', e)
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 })
  }
}

/**
 * GET endpoint to register webhook with Telegram.
 */
export async function GET(req: NextRequest) {
  const url = new URL(req.url)
  const register = url.searchParams.get('register')
  if (register === 'true') {
    const { setTelegramWebhook } = await import('@/lib/platforms/telegram')
    const webhookUrl = `${url.origin}/api/chat/webhook/telegram`
    const ok = await setTelegramWebhook(webhookUrl)
    return NextResponse.json({ ok, webhookUrl })
  }
  return NextResponse.json({ ok: true, message: 'Telegram webhook endpoint. Use ?register=true to set webhook.' })
}
