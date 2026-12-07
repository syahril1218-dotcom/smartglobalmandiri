import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { generateReply } from '@/lib/chatbot'

export const dynamic = 'force-dynamic'

/**
 * Web chat endpoint.
 * Body: { sessionId?, message }
 * Returns: { sessionId, reply, messages }
 */
export async function POST(req: NextRequest) {
  const { sessionId, message } = await req.json()
  if (!message || typeof message !== 'string') {
    return NextResponse.json({ error: 'Message required' }, { status: 400 })
  }

  // Find or create session
  let chatSession: any = null
  if (sessionId) {
    chatSession = await db.chatSession.findUnique({
      where: { id: sessionId },
      include: { messages: { orderBy: { createdAt: 'asc' }, take: 20 } },
    })
  }
  if (!chatSession) {
    chatSession = await db.chatSession.create({
      data: {
        platform: 'web',
        status: 'active',
        customerName: 'Web Visitor',
      },
      include: { messages: true },
    })
  }

  // Save user message
  await db.chatMessage.create({
    data: { sessionId: chatSession.id, role: 'user', content: message },
  })

  // Build history for AI
  const history = (chatSession.messages || []).map(m => ({
    role: (m.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
    content: m.content,
  }))

  // Generate AI reply
  const reply = await generateReply(message, {
    sessionId: chatSession.id,
    platform: 'web',
    history,
  })

  // Save bot reply
  const botMsg = await db.chatMessage.create({
    data: { sessionId: chatSession.id, role: 'bot', content: reply },
  })

  // Update session lastMessage
  await db.chatSession.update({
    where: { id: chatSession.id },
    data: { lastMessage: message, lastAt: new Date() },
  })

  // Get full conversation
  const messages = await db.chatMessage.findMany({
    where: { sessionId: chatSession.id },
    orderBy: { createdAt: 'asc' },
  })

  return NextResponse.json({
    sessionId: chatSession.id,
    reply,
    messages,
  })
}
