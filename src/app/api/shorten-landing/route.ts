import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { generateShortUrl } from '@/lib/shortener'

export const dynamic = 'force-dynamic'
export const maxDuration = 10

// GET /api/shorten-landing — return cached short URL for landing page
// Public endpoint (no auth needed) — dipakai di marketing page
export async function GET() {
  try {
    // Cek cache di Setting table
    const setting = await db.setting.findUnique({ where: { key: 'landing_short_url' } })
    if (setting?.value) {
      return NextResponse.json({ ok: true, shortUrl: setting.value })
    }
    return NextResponse.json({ ok: false, shortUrl: null })
  } catch (e: any) {
    return NextResponse.json({ ok: false, shortUrl: null, error: e.message }, { status: 500 })
  }
}

// POST /api/shorten-landing — generate or regenerate short URL for landing page
// Admin only — pakai custom alias "kartu-digital-sgm"
export async function POST(req: NextRequest) {
  try {
    const session = getSession(req.headers.get('cookie'))
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'
    const longUrl = `${siteUrl}/digital-card`

    // Generate short URL dengan custom alias
    const shortUrl = await generateShortUrl(longUrl, 'kartu-digital-sgm')
    if (!shortUrl) {
      return NextResponse.json({
        ok: false,
        error: 'Gagal generate short URL. Coba lagi nanti.',
      }, { status: 500 })
    }

    // Cache ke DB
    await db.setting.upsert({
      where: { key: 'landing_short_url' },
      create: { key: 'landing_short_url', value: shortUrl },
      update: { value: shortUrl },
    })

    return NextResponse.json({ ok: true, shortUrl })
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 })
  }
}
