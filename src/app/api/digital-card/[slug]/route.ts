import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { pingContentIndexNow } from '@/lib/seo-indexnow'
import { bumpViewCountSafe } from '@/lib/view-count'

export const dynamic = 'force-dynamic'
export const maxDuration = 10

// Helper: hitung luminance + auto-pilih text color
function getContrastColor(hex: string): 'white' | 'dark' {
  if (!hex) return 'white'
  const cleaned = hex.replace('#', '')
  if (cleaned.length !== 6) return 'white'
  const r = parseInt(cleaned.substring(0, 2), 16)
  const g = parseInt(cleaned.substring(2, 4), 16)
  const b = parseInt(cleaned.substring(4, 6), 16)
  const yiq = (r * 299 + g * 587 + b * 114) / 1000
  return yiq >= 140 ? 'dark' : 'white'
}

// GET — public: fetch card by slug (also increments view count)
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params
    const card = await db.digitalCard.findUnique({ where: { slug } })
    if (!card || !card.isActive) {
      return NextResponse.json({ error: 'Card not found' }, { status: 404 })
    }
    // Increment view count (fire-and-forget, no await) — tanpa mengubah updatedAt (lastmod sitemap)
    bumpViewCountSafe('DigitalCard', card.id)
    return NextResponse.json({ card })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// PATCH — admin: update card
// Pakai whitelist approach: hanya field yang ada di schema yang di-update
// Field lain (seperti shortSlug, customerProducts) di-ignore
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const session = getSession(req.headers.get('cookie'))
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const { slug } = await params
    const body = await req.json()

    // WHITELIST — hanya field schema yang valid yang masuk ke updateData
    const allowedFields: Record<string, any> = {}
    const fieldNames = [
      'name', 'companyName', 'position', 'whatsapp', 'email', 'ecommerce',
      'website', 'address', 'tagline', 'photo',
      'theme', 'bgColor', 'accentColor', 'font',
      'hideOrderCta', 'hideProductsSection',
      'productUrl', 'isActive', 'logoUrl', 'startDate', 'expiryDate',
      'status', 'keterangan',
      'seoKeywordsList', 'seoKeywordsVisible',
    ]
    for (const f of fieldNames) {
      if (body[f] !== undefined) {
        allowedFields[f] = body[f]
      }
    }

    // Handle slug change (optional, kalau user edit slug manual)
    if (body.slug && body.slug !== slug) {
      const exists = await db.digitalCard.findUnique({ where: { slug: body.slug } })
      if (exists) {
        return NextResponse.json({ error: 'Slug sudah dipakai kartu lain' }, { status: 400 })
      }
      allowedFields.slug = body.slug
    }

    // Sanitize whatsapp
    if (allowedFields.whatsapp) {
      allowedFields.whatsapp = String(allowedFields.whatsapp).replace(/[^0-9]/g, '')
    }

    // Handle socialMedia — kalau object, stringify; kalau null/undefined, set null
    if (body.socialMedia !== undefined) {
      allowedFields.socialMedia = body.socialMedia ? JSON.stringify(body.socialMedia) : null
    }

    // Handle productImages — kalau array, stringify; kalau null/undefined, set null
    if (body.productImages !== undefined) {
      allowedFields.productImages = body.productImages ? JSON.stringify(body.productImages) : null
    }
    if (body.galleryImages !== undefined) {
      allowedFields.galleryImages = body.galleryImages ? JSON.stringify(body.galleryImages) : null
    }
    // Convert date strings to Date objects
    if (allowedFields.startDate !== undefined) {
      allowedFields.startDate = allowedFields.startDate ? new Date(allowedFields.startDate) : null
    }
    if (allowedFields.expiryDate !== undefined) {
      allowedFields.expiryDate = allowedFields.expiryDate ? new Date(allowedFields.expiryDate) : null
    }

    // Recompute textColor kalau bgColor atau theme berubah (untuk theme custom)
    if (allowedFields.bgColor !== undefined || allowedFields.theme !== undefined) {
      // Fetch existing card sekali untuk dapat theme & bgColor yang sekarang
      const existingCard = await db.digitalCard.findUnique({
        where: { slug },
        select: { theme: true, bgColor: true },
      })
      const effectiveTheme = allowedFields.theme !== undefined ? allowedFields.theme : existingCard?.theme
      const effectiveBgColor = allowedFields.bgColor !== undefined ? allowedFields.bgColor : existingCard?.bgColor

      if (effectiveTheme === 'custom' && effectiveBgColor) {
        // Custom theme — compute textColor dari bgColor
        allowedFields.textColor = getContrastColor(effectiveBgColor)
      } else if (effectiveTheme && effectiveTheme !== 'custom') {
        // Bukan custom theme — reset custom fields
        allowedFields.textColor = null
        allowedFields.bgColor = null
        allowedFields.accentColor = null
      }
    }

    // Ambil isActive lama sebelum update — ping real-time HANYA saat transisi → active
    // (reaktivasi kartu). Edit kartu aktif tetap cepat; cron harian safety net.
    const before = await db.digitalCard.findUnique({ where: { slug }, select: { isActive: true } })

    const updatedCard = await db.digitalCard.update({
      where: { slug },
      data: allowedFields,
    })

    if (before && !before.isActive && updatedCard.isActive) {
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'
      await pingContentIndexNow(`${siteUrl}/card/${updatedCard.slug}`, siteUrl, [`${siteUrl}/digital-card`])
    }
    return NextResponse.json({ ok: true, card: updatedCard })
  } catch (e: any) {
    console.error('PATCH /api/digital-card/[slug] error:', e)
    return NextResponse.json({
      ok: false,
      error: e.message || 'Gagal update card',
    }, { status: 500 })
  }
}

// DELETE — admin: delete card
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const session = getSession(req.headers.get('cookie'))
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const { slug } = await params
    await db.digitalCard.delete({ where: { slug } })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    console.error('DELETE /api/digital-card/[slug] error:', e)
    return NextResponse.json({ error: e.message || 'Gagal hapus card' }, { status: 500 })
  }
}
