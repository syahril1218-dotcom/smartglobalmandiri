import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { pingContentIndexNow } from '@/lib/seo-indexnow'

export const dynamic = 'force-dynamic'
export const maxDuration = 10 // Vercel free tier limit

// Helper: hitung luminance + auto-pilih text color (white/black)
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

// GET — list all cards (admin) or only active (public)
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url)
    const all = url.searchParams.get('all') === 'true'
    const session = getSession(req.headers.get('cookie'))

    const where = (all && session) ? {} : { isActive: true }
    const cards = await db.digitalCard.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        slug: true,
        name: true,
        companyName: true,
        position: true,
        photo: true,
        whatsapp: true,
        email: true,
        ecommerce: true,
        website: true,
        address: true,
        tagline: true,
        theme: true,
        bgColor: true,
        textColor: true,
        accentColor: true,
        font: true,
        hideOrderCta: true,
        hideProductsSection: true,
        socialMedia: true,
        productUrl: true,
        productImages: true,
        shortUrl: true,
        logoUrl: true,
        galleryImages: true,
        startDate: true,
        expiryDate: true,
        status: true,
        keterangan: true,
        isActive: true,
        viewCount: true,
        createdAt: true,
        seoKeywordsList: true,
        seoKeywordsVisible: true,
      },
    })
    return NextResponse.json({ cards })
  } catch (e: any) {
    return NextResponse.json({ error: e.message, cards: [] }, { status: 500 })
  }
}

// POST — create new card (admin only)
// Catatan: Short URL TIDAK di-generate di sini (terpisah via /shorten endpoint)
// supaya response cepat (< 2 detik) dan tidak timeout di Vercel
export async function POST(req: NextRequest) {
  try {
    const session = getSession(req.headers.get('cookie'))
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await req.json()
    const { name, companyName, position, whatsapp, email, ecommerce, website, address, photo, tagline, theme, bgColor, accentColor, font, hideOrderCta, hideProductsSection, socialMedia, productUrl, productImages, shortSlug, logoUrl, galleryImages, startDate, expiryDate, status, keterangan, seoKeywordsList, seoKeywordsVisible } = body

    if (!name || !position || !whatsapp) {
      return NextResponse.json({ error: 'Nama, jabatan, dan WhatsApp wajib diisi' }, { status: 400 })
    }

    // Generate unique slug from name
    const baseSlug = name.toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 50)
    let slug = baseSlug
    let counter = 1
    while (await db.digitalCard.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${counter}`
      counter++
    }

    // Auto-compute text color from bg color
    const computedTextColor = theme === 'custom' && bgColor ? getContrastColor(bgColor) : null

    const card = await db.digitalCard.create({
      data: {
        slug,
        name,
        companyName: companyName || 'PT. Smart Global Mandiri',
        position,
        whatsapp: whatsapp.replace(/[^0-9]/g, ''),
        email: email || null,
        ecommerce: ecommerce || null,
        website: website || 'https://smartglobalmandiri.com',
        address: address || null,
        photo: photo || null,
        tagline: tagline || null,
        theme: theme || 'navy',
        bgColor: theme === 'custom' ? (bgColor || null) : null,
        textColor: computedTextColor,
        accentColor: theme === 'custom' ? (accentColor || null) : null,
        font: font || 'inter',
        hideOrderCta: hideOrderCta === true,
        hideProductsSection: hideProductsSection === true,
        socialMedia: socialMedia ? JSON.stringify(socialMedia) : null,
        productUrl: productUrl || null,
        productImages: productImages ? JSON.stringify(productImages) : null,
        logoUrl: logoUrl || null,
        galleryImages: galleryImages ? JSON.stringify(galleryImages) : null,
        startDate: startDate ? new Date(startDate) : null,
        expiryDate: expiryDate ? new Date(expiryDate) : null,
        status: status || 'aktif',
        keterangan: keterangan || null,
        seoKeywordsList: seoKeywordsList || null,
        seoKeywordsVisible: !!seoKeywordsVisible,
      },
    })

    // Ping IndexNow real-time (kartu baru default isActive=true → langsung indexable).
    // Fire-and-forget supaya response tetap cepat (<2s) sesuai desain route ini; cron
    // harian 03:00 jadi safety net kalau ping background tidak sempat selesai.
    if (card.isActive) {
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'
      pingContentIndexNow(`${siteUrl}/card/${card.slug}`, siteUrl, [`${siteUrl}/digital-card`]).catch(() => null)
    }

    // Return cepat — TIDAK generate short URL di sini
    // Client akan auto-call /api/digital-card/[slug]/shorten setelah popup sukses muncul
    return NextResponse.json({
      ok: true,
      card,
      link: `/card/${card.slug}`,
      shortUrl: card.shortUrl || null,
      shortUrlPending: !card.shortUrl,
    })
  } catch (e: any) {
    console.error('POST /api/digital-card error:', e)
    return NextResponse.json({ error: e.message || 'Gagal menyimpan kartu' }, { status: 500 })
  }
}
