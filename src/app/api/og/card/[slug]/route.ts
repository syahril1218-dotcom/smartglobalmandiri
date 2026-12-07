import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { THEMES, FONTS, getThemeByValue, getFontByValue } from '@/lib/card-themes'
import sharp from 'sharp'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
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

// GET /api/og/card/[slug] — generate SVG preview untuk OG image
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const card = await db.digitalCard.findUnique({ where: { slug } })

  if (!card || !card.isActive) {
    return new NextResponse('Card not found', { status: 404 })
  }

  // Determine background dari tema (lib) atau custom
  const themeDef = getThemeByValue(card.theme)
  const isCustomTheme = card.theme === 'custom' && card.bgColor
  let bgColor: string
  let accentColor: string
  let textColor: 'white' | 'dark'

  if (isCustomTheme) {
    bgColor = card.bgColor!
    accentColor = card.accentColor || (getContrastColor(card.bgColor!) === 'dark' ? '#1e40af' : '#fbbf24')
    textColor = card.textColor === 'dark' ? 'dark' : 'white'
  } else if (themeDef) {
    bgColor = themeDef.preview.bg
    accentColor = themeDef.preview.accent
    textColor = themeDef.textColor
  } else {
    // Fallback default
    bgColor = '#1e3a8a'
    accentColor = '#fbbf24'
    textColor = 'white'
  }

  const mainTextColor = textColor === 'dark' ? '#111827' : '#ffffff'
  const subTextColor = textColor === 'dark' ? '#4b5563' : 'rgba(255,255,255,0.7)'

  // Font family dari lib (fallback Inter)
  const fontDef = getFontByValue(card.font || 'inter')
  const fontFamilySvg = fontDef
    ? `${fontDef.label}, Arial, sans-serif`
    : 'Inter, Arial, sans-serif'

  // Initial letter for avatar
  const initial = card.name.charAt(0).toUpperCase()

  // Truncate supaya muat di panel kartu tengah (lebar konten ~520px).
  const truncate = (str: string, max: number) => str.length > max ? str.slice(0, max - 1) + '…' : str
  const name = truncate(card.name, 26)
  const position = truncate(card.position, 32)
  const company = card.companyName ? truncate(card.companyName, 38) : ''
  const tagline = card.tagline ? truncate(card.tagline, 52) : ''
  const waDisplay = `+${card.whatsapp}`

  // SVG 1200x630. Kartu diletakkan TENGAH (x=300..900) supaya selamat saat platform
  // (WhatsApp/FB/Twitter) melakukan square-crop di area tengah (~x=285..915). Semua
  // konten penting berada dalam safe zone → tidak terpotong, proporsional, elegan.
  const svg = `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="14"/>
      <feOffset dx="0" dy="8"/>
      <feComponentTransfer><feFuncA type="linear" slope="0.35"/></feComponentTransfer>
      <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <linearGradient id="cardPanel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${mainTextColor}" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="${mainTextColor}" stop-opacity="0.06"/>
    </linearGradient>
  </defs>

  <!-- Background -->
  <rect width="1200" height="630" fill="${bgColor}"/>

  <!-- Decorative circles (pinggir, low opacity) -->
  <circle cx="120" cy="90" r="170" fill="${mainTextColor}" opacity="0.05"/>
  <circle cx="1080" cy="560" r="200" fill="${mainTextColor}" opacity="0.05"/>
  <circle cx="90" cy="560" r="90" fill="${accentColor}" opacity="0.07"/>

  <!-- Centered card panel (x=300 w=600 — dalam safe zone square-crop) -->
  <rect x="300" y="45" width="600" height="540" rx="32" fill="url(#cardPanel)" filter="url(#shadow)"/>
  <rect x="300" y="45" width="600" height="540" rx="32" fill="none" stroke="${mainTextColor}" stroke-width="1.5" opacity="0.30"/>

  <!-- Accent top line -->
  <rect x="540" y="70" width="120" height="4" rx="2" fill="${accentColor}" opacity="0.9"/>

  <!-- Avatar / Photo (centered top) -->
  <circle cx="600" cy="165" r="62" fill="${accentColor}"/>
  ${card.photo && !card.photo.startsWith('data:')
    ? `<clipPath id="circleClip"><circle cx="600" cy="165" r="60"/></clipPath><image href="${card.photo}" x="540" y="105" width="120" height="120" clip-path="url(#circleClip)" preserveAspectRatio="xMidYMid slice"/>`
    : `<text x="600" y="188" font-family="${fontFamilySvg}" font-size="52" font-weight="bold" fill="${textColor === 'dark' ? '#ffffff' : '#1a1a1a'}" text-anchor="middle">${escapeXml(initial)}</text>`}
  <!-- Online dot -->
  <circle cx="644" cy="210" r="13" fill="#22c55e" stroke="${bgColor}" stroke-width="3"/>

  <!-- Name + Position + Company + Tagline (centered) -->
  <text x="600" y="278" font-family="${fontFamilySvg}" font-size="34" font-weight="bold" fill="${mainTextColor}" text-anchor="middle">${escapeXml(name)}</text>
  <text x="600" y="308" font-family="${fontFamilySvg}" font-size="19" font-weight="600" fill="${accentColor}" text-anchor="middle">${escapeXml(position)}</text>
  ${company ? `<text x="600" y="334" font-family="${fontFamilySvg}" font-size="16" fill="${subTextColor}" text-anchor="middle">${escapeXml(company)}</text>` : ''}
  ${tagline ? `<text x="600" y="358" font-family="${fontFamilySvg}" font-size="14" font-style="italic" fill="${subTextColor}" text-anchor="middle">"${escapeXml(tagline)}"</text>` : ''}

  <!-- Divider -->
  <line x1="380" y1="386" x2="820" y2="386" stroke="${mainTextColor}" stroke-width="1" opacity="0.22"/>

  <!-- Contact rows (centered: label subtext + value) -->
  <text x="600" y="418" font-family="${fontFamilySvg}" font-size="17" text-anchor="middle"><tspan fill="${subTextColor}" font-size="13">WhatsApp</tspan><tspan fill="${subTextColor}">  ·  </tspan><tspan fill="${mainTextColor}" font-weight="bold">${escapeXml(waDisplay)}</tspan></text>
  ${card.email ? `<text x="600" y="450" font-family="${fontFamilySvg}" font-size="15" text-anchor="middle"><tspan fill="${subTextColor}" font-size="12">Email</tspan><tspan fill="${subTextColor}">  ·  </tspan><tspan fill="${mainTextColor}">${escapeXml(card.email.slice(0, 38))}</tspan></text>` : ''}
  ${card.address ? `<text x="600" y="482" font-family="${fontFamilySvg}" font-size="14" text-anchor="middle"><tspan fill="${subTextColor}" font-size="12">Lokasi</tspan><tspan fill="${subTextColor}">  ·  </tspan><tspan fill="${mainTextColor}">${escapeXml(card.address.slice(0, 44))}</tspan></text>` : ''}

  <!-- Branding (bottom of card, centered) -->
  <text x="600" y="556" font-family="${fontFamilySvg}" font-size="13" font-weight="600" fill="${subTextColor}" text-anchor="middle">SGM Store · Kartu Nama Digital</text>
</svg>`

  try {
    // Convert SVG to PNG — WA/FB/Twitter butuh PNG, bukan SVG
    const pngBuffer = await sharp(Buffer.from(svg))
      .resize(1200, 630)
      .png()
      .toBuffer()

    return new NextResponse(new Uint8Array(pngBuffer), {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
        'Access-Control-Allow-Origin': '*',
      },
    })
  } catch (e: any) {
    console.error('Card OG image generation failed:', e)
    return new NextResponse(svg, {
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=60',
      },
    })
  }
}

function escapeXml(unsafe: string): string {
  return unsafe.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '<': return '&lt;'
      case '>': return '&gt;'
      case '&': return '&amp;'
      case '\'': return '&apos;'
      case '"': return '&quot;'
      default: return c
    }
  })
}
