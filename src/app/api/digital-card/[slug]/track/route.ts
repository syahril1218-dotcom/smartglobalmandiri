import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

// POST /api/digital-card/[slug]/track — log visitor (IP, device, browser, OS, location)
export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params
    const card = await db.digitalCard.findUnique({ where: { slug }, select: { id: true } })
    if (!card) return NextResponse.json({ ok: false }, { status: 404 })

    // Get IP — Vercel provides x-forwarded-for
    const forwarded = req.headers.get('x-forwarded-for')
    const ip = forwarded ? forwarded.split(',')[0].trim() : req.headers.get('x-real-ip') || null

    // Get user agent
    const userAgent = req.headers.get('user-agent') || ''

    // Parse device/browser/OS from user agent
    const device = /Mobile|Android|iPhone|iPad/i.test(userAgent) ? (/iPad/i.test(userAgent) ? 'tablet' : 'mobile') : 'desktop'
    const browser = /Edg/i.test(userAgent) ? 'edge' : /Chrome/i.test(userAgent) ? 'chrome' : /Safari/i.test(userAgent) ? 'safari' : /Firefox/i.test(userAgent) ? 'firefox' : 'other'
    const os = /Android/i.test(userAgent) ? 'android' : /iPhone|iPad|iPod/i.test(userAgent) ? 'ios' : /Windows/i.test(userAgent) ? 'windows' : /Mac/i.test(userAgent) ? 'mac' : /Linux/i.test(userAgent) ? 'linux' : 'other'

    // Get referrer
    const referrer = req.headers.get('referer') || req.headers.get('referrer') || null

    // Get geolocation dari IP (pakai ipapi.co — gratis, no auth)
    let country: string | null = null
    let city: string | null = null
    if (ip && !ip.startsWith('127.') && !ip.startsWith('10.')) {
      try {
        const geoRes = await fetch(`https://ipapi.co/${ip}/json/`, {
          signal: AbortSignal.timeout(3000),
          headers: { 'User-Agent': 'SGM-Store/1.0' },
        })
        if (geoRes.ok) {
          const geo = await geoRes.json()
          country = geo.country_name || null
          city = geo.city || null
        }
      } catch {}
    }

    // Save to DB — log visitor details (IP, device, browser, OS, location)
    await db.visitorLog.create({
      data: {
        cardId: card.id,
        ip,
        userAgent: userAgent.slice(0, 500),
        device,
        browser,
        os,
        country,
        city,
        referrer: referrer ? referrer.slice(0, 500) : null,
      },
    })

    // NOTE: viewCount TIDAK di-increment di sini (lagi).
    // viewCount sudah di-increment server-side di SSR page (/[slug]/page.tsx dan /card/[slug]/page.tsx)
    // supaya terhitung meski JavaScript tidak jalan di in-app browser (WhatsApp/Telegram).

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    console.error('Track error:', e)
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 })
  }
}
