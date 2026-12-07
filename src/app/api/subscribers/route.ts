import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export const dynamic = 'force-dynamic'

/** GET — list all subscribers (admin only) */
export async function GET(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const subscribers = await db.subscriber.findMany({
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json({ subscribers })
}

/** POST — public subscribe (from footer newsletter) */
export async function POST(req: NextRequest) {
  const { email, name, phone } = await req.json()
  if (!email || !email.trim()) {
    return NextResponse.json({ error: 'Email wajib diisi' }, { status: 400 })
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    return NextResponse.json({ error: 'Format email tidak valid' }, { status: 400 })
  }

  // Upsert — kalau sudah ada, update isActive=true
  const subscriber = await db.subscriber.upsert({
    where: { email: email.toLowerCase().trim() },
    update: { isActive: true, name: name || undefined, phone: phone || undefined },
    create: {
      email: email.toLowerCase().trim(),
      name: name || null,
      phone: phone || null,
      isActive: true,
      source: 'footer',
    },
  })

  return NextResponse.json({
    ok: true,
    message: 'Berhasil berlangganan! Kami akan kirim promo terbaru ke email Anda.',
    subscriber: { id: subscriber.id, email: subscriber.email },
  })
}
