import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params

  const chatSession = await db.chatSession.findUnique({
    where: { id },
    include: { messages: { orderBy: { createdAt: 'asc' } } },
  })
  if (!chatSession) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(chatSession)
}

/**
 * Admin replies to a chat session.
 * Sends reply via the platform the customer used.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const adminSession = getSession(req.headers.get('cookie'))
  if (!adminSession) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const { message } = await req.json()
  if (!message) return NextResponse.json({ error: 'Message required' }, { status: 400 })

  const chatSession = await db.chatSession.findUnique({ where: { id } })
  if (!chatSession) return NextResponse.json({ error: 'Session not found' }, { status: 404 })

  // Save admin message
  const msg = await db.chatMessage.create({
    data: {
      sessionId: id,
      role: 'admin',
      content: message,
    },
  })

  // Update session lastMessage
  await db.chatSession.update({
    where: { id },
    data: { lastMessage: message, lastAt: new Date() },
  })

  // Send via platform
  if (chatSession.platform === 'telegram' && chatSession.externalId) {
    const { sendTelegramMessage } = await import('@/lib/platforms/telegram')
    await sendTelegramMessage(chatSession.externalId, message)
  } else if (chatSession.platform === 'whatsapp' && chatSession.customerPhone) {
    const { sendWhatsAppMessage } = await import('@/lib/platforms/whatsapp')
    await sendWhatsAppMessage(chatSession.customerPhone, message)
  }
  // For web platform, no outbound — user polls

  return NextResponse.json(msg)
}

/**
 * Close a session.
 */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const body = await req.json()
  const updated = await db.chatSession.update({
    where: { id },
    data: body,
  })
  return NextResponse.json(updated)
}
