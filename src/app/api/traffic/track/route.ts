import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const sessionId = body.sessionId || generateSessionId(req)
    const path = body.path || '/'
    const referrer = body.referrer || req.headers.get('referer') || null
    const userAgent = req.headers.get('user-agent') || ''
    const ip = getClientIp(req)
    const device = detectDevice(userAgent)
    const browser = detectBrowser(userAgent)

    const event = await db.trafficEvent.create({
      data: {
        sessionId,
        path,
        referrer,
        userAgent,
        ip,
        device,
        browser,
        duration: body.duration || 0,
        isBounce: !!body.isBounce,
      },
    })

    return NextResponse.json({ ok: true, sessionId, eventId: event.id })
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 })
  }
}

function generateSessionId(req: NextRequest): string {
  const ua = req.headers.get('user-agent') || ''
  const ip = getClientIp(req)
  return Buffer.from(ua + ip + Date.now()).toString('hex').slice(0, 32)
}

function getClientIp(req: NextRequest): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
         req.headers.get('x-real-ip') ||
         'unknown'
}

function detectDevice(ua: string): string {
  if (/iPad|Tablet/i.test(ua)) return 'tablet'
  if (/Mobile|Android|iPhone/i.test(ua)) return 'mobile'
  return 'desktop'
}

function detectBrowser(ua: string): string {
  if (/Edg/i.test(ua)) return 'Edge'
  if (/Chrome/i.test(ua)) return 'Chrome'
  if (/Firefox/i.test(ua)) return 'Firefox'
  if (/Safari/i.test(ua)) return 'Safari'
  return 'Other'
}
