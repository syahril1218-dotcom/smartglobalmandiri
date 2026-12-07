import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

/**
 * WhatsApp Cloud API webhook receiver.
 * - GET: webhook verification (Meta challenge)
 * - POST: incoming messages
 */
export async function GET(req: NextRequest) {
  const url = new URL(req.url)
  const mode = url.searchParams.get('hub.mode')
  const token = url.searchParams.get('hub.verify_token')
  const challenge = url.searchParams.get('hub.challenge')
  const verifyToken = process.env.WA_VERIFY_TOKEN || 'serbaneka_verify_2024'

  if (mode === 'subscribe' && token === verifyToken) {
    return new NextResponse(challenge, { status: 200 })
  }
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    // Meta sends: entry[0].changes[0].value.messages[0]
    const value = body.entry?.[0]?.changes?.[0]?.value
    const message = value?.messages?.[0]
    if (!message) return NextResponse.json({ ok: true })

    const from = message.from // phone number
    const text = message.text?.body || ''
    const contactName = value.contacts?.[0]?.profile?.name || from

    // Defer processing to avoid blocking webhook response
    ;(async () => {
      const { db } = await import('@/lib/db')
      const { generateReply } = await import('@/lib/chatbot')
      const { sendWhatsAppMessage } = await import('@/lib/platforms/whatsapp')

      let session = await db.chatSession.findFirst({
        where: { platform: 'whatsapp', externalId: from },
      })
      if (!session) {
        session = await db.chatSession.create({
          data: {
            platform: 'whatsapp',
            externalId: from,
            customerName: contactName,
            customerPhone: from,
            status: 'active',
          },
        })
      }

      await db.chatMessage.create({
        data: { sessionId: session.id, role: 'user', content: text },
      })

      if (text.toLowerCase().match(/admin|manusia|cs|human/)) {
        await db.chatSession.update({
          where: { id: session.id },
          data: { status: 'escalated', lastMessage: text, lastAt: new Date() },
        })
        await sendWhatsAppMessage(from,
          '✅ Pesan Anda sudah diteruskan ke admin. Mohon tunggu sebentar ya Kak.'
        )
        return
      }

      const history = await db.chatMessage.findMany({
        where: { sessionId: session.id },
        orderBy: { createdAt: 'asc' },
        take: 12,
      })
      const aiHistory = history.map(m => ({
        role: (m.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
        content: m.content,
      }))

      const reply = await generateReply(text, {
        sessionId: session.id,
        platform: 'whatsapp',
        customerName: contactName,
        history: aiHistory,
      })

      await db.chatMessage.create({
        data: { sessionId: session.id, role: 'bot', content: reply },
      })
      await db.chatSession.update({
        where: { id: session.id },
        data: { lastMessage: text, lastAt: new Date() },
      })

      await sendWhatsAppMessage(from, reply)
    })().catch(e => console.error('WA webhook processing error:', e))

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    console.error('WA webhook error:', e)
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 })
  }
}
