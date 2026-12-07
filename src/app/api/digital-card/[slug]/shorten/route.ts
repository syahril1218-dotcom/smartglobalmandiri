import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { generateShortUrl } from '@/lib/shortener'

export const dynamic = 'force-dynamic'
export const maxDuration = 10 // Vercel free tier limit

// POST /api/digital-card/[slug]/shorten — generate or regenerate short URL
// Body opsional: { backHalf?: string } — custom alias untuk short URL (misal "sri-ningsih")
export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const session = getSession(req.headers.get('cookie'))
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { slug } = await params
    const card = await db.digitalCard.findUnique({ where: { slug } })
    if (!card) return NextResponse.json({ error: 'Card not found' }, { status: 404 })

    // Parse body opsional untuk dapat backHalf custom
    let backHalf: string | undefined
    try {
      const body = await req.json()
      backHalf = body?.backHalf
    } catch {
      // Body kosong — pakai default (slug card)
    }

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'
    const longUrl = `${siteUrl}/${card.slug}`
    const effectiveBackHalf = backHalf || card.slug

    // Generate short URL — fungsi internal sudah punya timeout 3s per fallback (max 9s total)
    const shortUrl = await generateShortUrl(longUrl, effectiveBackHalf)
    if (!shortUrl) {
      return NextResponse.json({
        ok: false,
        error: 'Gagal generate short URL. Coba lagi nanti atau gunakan Link SGM.',
      }, { status: 500 })
    }

    await db.digitalCard.update({
      where: { id: card.id },
      data: { shortUrl },
    })

    return NextResponse.json({
      ok: true,
      shortUrl,
      longUrl,
      backHalf: effectiveBackHalf,
    })
  } catch (e: any) {
    console.error('POST /api/digital-card/[slug]/shorten error:', e)
    return NextResponse.json({
      ok: false,
      error: e.message || 'Gagal generate short URL',
    }, { status: 500 })
  }
}
