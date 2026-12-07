import { NextResponse } from 'next/server'
import sharp from 'sharp'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 10

// GET /api/og/digital-card — generate OG poster V8 (PNG)
// Landscape 1200x630 dengan PHONE MOCKUP di kanan
// KND card di dalam layar HP — semua details jelas (Budi Santoso Premium)

const PHOTO_URL = 'https://i.pravatar.cc/400?img=33' // Budi Santoso photo (Premium demo)

async function fetchPhotoAsBase64(url: string): Promise<string | null> {
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 8000)
    const res = await fetch(url, { signal: controller.signal })
    clearTimeout(timeout)
    if (!res.ok) return null
    const buf = Buffer.from(await res.arrayBuffer())
    return buf.toString('base64')
  } catch (e) {
    console.warn('Failed to fetch photo, fallback to initial "B":', e)
    return null
  }
}

export async function GET() {
  const photoBase64 = await fetchPhotoAsBase64(PHOTO_URL)

  const photoBlock = photoBase64
    ? `
    <defs>
      <clipPath id="photoClip">
        <circle cx="190" cy="80" r="42"/>
      </clipPath>
      <linearGradient id="photoRing" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fcd34d"/>
        <stop offset="50%" stop-color="#fbbf24"/>
        <stop offset="100%" stop-color="#f59e0b"/>
      </linearGradient>
    </defs>
    <circle cx="190" cy="80" r="48" fill="url(#photoRing)" opacity="0.3"/>
    <circle cx="190" cy="80" r="45" fill="url(#photoRing)"/>
    <circle cx="190" cy="80" r="42" fill="#0f172a"/>
    <image href="data:image/jpeg;base64,${photoBase64}" x="148" y="38" width="84" height="84" clip-path="url(#photoClip)" preserveAspectRatio="xMidYMid slice"/>
    <circle cx="190" cy="80" r="42" fill="none" stroke="url(#photoRing)" stroke-width="1.5" opacity="0.6"/>
    <circle cx="225" cy="115" r="9" fill="#22c55e" stroke="#0f172a" stroke-width="2.5"/>
    <circle cx="225" cy="115" r="5" fill="#ffffff"/>
    <circle cx="225" cy="115" r="3" fill="#22c55e"/>`
    : `
    <circle cx="190" cy="80" r="45" fill="#fbbf24"/>
    <circle cx="190" cy="80" r="42" fill="#0f172a"/>
    <text x="190" y="95" font-family="Arial, sans-serif" font-size="42" font-weight="900" fill="#ffffff" text-anchor="middle">B</text>`

  const svg = `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#000000"/>
      <stop offset="50%" stop-color="#0a0a0a"/>
      <stop offset="100%" stop-color="#1a1a1a"/>
    </linearGradient>
    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#fcd34d"/>
      <stop offset="50%" stop-color="#fbbf24"/>
      <stop offset="100%" stop-color="#f59e0b"/>
    </linearGradient>
    <linearGradient id="trialGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#16a34a"/>
      <stop offset="50%" stop-color="#059669"/>
      <stop offset="100%" stop-color="#0d9488"/>
    </linearGradient>
    <linearGradient id="screenBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="50%" stop-color="#1e3a8a"/>
      <stop offset="100%" stop-color="#312e81"/>
    </linearGradient>
    <linearGradient id="phoneFrame" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1f2937"/>
      <stop offset="50%" stop-color="#374151"/>
      <stop offset="100%" stop-color="#1f2937"/>
    </linearGradient>
    <radialGradient id="photoGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#fbbf24" stop-opacity="0"/>
    </radialGradient>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="6"/>
      <feOffset dx="0" dy="4"/>
      <feComponentTransfer><feFuncA type="linear" slope="0.5"/></feComponentTransfer>
      <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="phoneShadow" x="-10%" y="-10%" width="120%" height="120%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="12"/>
      <feOffset dx="0" dy="8"/>
      <feComponentTransfer><feFuncA type="linear" slope="0.6"/></feComponentTransfer>
      <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>

  <!-- Background -->
  <rect width="1200" height="630" fill="url(#bgGrad)"/>

  <!-- Sparkles -->
  <g fill="#fbbf24" opacity="0.5">
    <circle cx="60" cy="60" r="2"/>
    <circle cx="180" cy="40" r="1.5"/>
    <circle cx="350" cy="80" r="1.5"/>
    <circle cx="40" cy="540" r="1.5"/>
    <circle cx="250" cy="590" r="1.5"/>
    <circle cx="1150" cy="580" r="2"/>
  </g>

  <!-- ============ LEFT SIDE — Promo Text (x: 40-700) ============ -->

  <!-- Top banner -->
  <g filter="url(#shadow)">
    <rect x="40" y="30" width="500" height="46" rx="23" fill="url(#trialGrad)"/>
    <text x="290" y="60" font-family="Arial, sans-serif" font-size="17" font-weight="900" fill="#ffffff" text-anchor="middle" letter-spacing="2">🎁 PROMO TRIAL GRATIS 1 BULAN</text>
  </g>

  <!-- Title -->
  <text x="40" y="120" font-family="Arial, sans-serif" font-size="38" font-weight="900" fill="#ffffff" letter-spacing="1.5">KARTU NAMA</text>
  <text x="40" y="170" font-family="Arial, sans-serif" font-size="60" font-weight="900" fill="url(#goldGrad)" letter-spacing="1.5">DIGITAL</text>

  <!-- Subtitle -->
  <rect x="40" y="190" width="220" height="3" fill="url(#trialGrad)"/>
  <text x="40" y="218" font-family="Arial, sans-serif" font-size="20" font-weight="700" fill="#34d399">Coba GRATIS 1 Bulan!</text>

  <!-- Description -->
  <text x="40" y="248" font-family="Arial, sans-serif" font-size="13" fill="#fef3c7" opacity="0.85">Lihat contoh kartu di HP →</text>
  <text x="40" y="266" font-family="Arial, sans-serif" font-size="13" fill="#fef3c7" opacity="0.85">Photo, kontak, sosmed, QR code</text>
  <text x="40" y="284" font-family="Arial, sans-serif" font-size="13" fill="#fef3c7" opacity="0.85">— semua dalam 1 link.</text>

  <!-- Price block -->
  <g transform="translate(40, 305)">
    <rect x="0" y="0" width="280" height="70" rx="12" fill="#000000" opacity="0.6" stroke="#10b981" stroke-width="2"/>
    <text x="18" y="22" font-family="Arial, sans-serif" font-size="10" font-weight="700" fill="#34d399" letter-spacing="1.5">⚡ TRIAL 1 BULAN</text>
    <text x="18" y="46" font-family="Arial, sans-serif" font-size="13" fill="#fbbf24" opacity="0.6" text-decoration="line-through">Rp 150.000</text>
    <text x="120" y="55" font-family="Arial, sans-serif" font-size="36" font-weight="900" fill="#34d399">GRATIS</text>
    <rect x="232" y="12" width="42" height="18" rx="3" fill="#dc2626"/>
    <text x="253" y="25" font-family="Arial, sans-serif" font-size="9" font-weight="900" fill="#ffffff" text-anchor="middle">DISC 67%</text>
  </g>

  <!-- CTA Button -->
  <g transform="translate(40, 395)" filter="url(#shadow)">
    <rect x="0" y="0" width="280" height="46" rx="23" fill="url(#trialGrad)"/>
    <text x="140" y="30" font-family="Arial, sans-serif" font-size="15" font-weight="900" fill="#ffffff" text-anchor="middle">🎁 KLAIM TRIAL SEKARANG →</text>
  </g>

  <!-- Features -->
  <text x="40" y="465" font-family="Arial, sans-serif" font-size="10" fill="#a7f3d0" opacity="0.95">✓ 17 Tema  ✓ 12 Font  ✓ 7 Sosmed</text>
  <text x="40" y="482" font-family="Arial, sans-serif" font-size="10" fill="#a7f3d0" opacity="0.95">✓ QR Code  ✓ Save Contact  ✓ Stats</text>

  <!-- Urgency -->
  <g transform="translate(40, 505)">
    <rect x="0" y="0" width="200" height="28" rx="14" fill="#dc2626"/>
    <text x="100" y="19" font-family="Arial, sans-serif" font-size="11" font-weight="900" fill="#ffffff" text-anchor="middle" letter-spacing="1">⚡ LIMITED TIME · SEGERA!</text>
  </g>

  <!-- ============ RIGHT SIDE — PHONE MOCKUP (x: 770-1150) ============ -->

  <!-- Glow behind phone -->
  <ellipse cx="960" cy="315" rx="220" ry="270" fill="url(#photoGlow)" opacity="0.4"/>

  <!-- Phone frame: 380w x 510h at translate(770, 60) -->
  <g transform="translate(770, 60)" filter="url(#phoneShadow)">
    <!-- Phone outer frame -->
    <rect x="0" y="0" width="380" height="510" rx="36" fill="url(#phoneFrame)" stroke="url(#goldGrad)" stroke-width="2.5" stroke-opacity="0.6"/>
    
    <!-- Phone notch/speaker -->
    <rect x="160" y="8" width="60" height="6" rx="3" fill="#000000" opacity="0.8"/>

    <!-- Phone screen: 360w x 470h at (10, 20) inside phone -->
    <rect x="10" y="20" width="360" height="470" rx="28" fill="url(#screenBg)"/>

    <!-- ============ SCREEN CONTENT ============ -->

    <!-- Top badges row -->
    <rect x="20" y="35" width="100" height="22" rx="11" fill="url(#goldGrad)"/>
    <text x="70" y="50" font-family="Arial, sans-serif" font-size="10" font-weight="900" fill="#000000" text-anchor="middle" letter-spacing="1">⭐ PREMIUM</text>

    <rect x="240" y="35" width="110" height="22" rx="11" fill="url(#trialGrad)"/>
    <text x="295" y="50" font-family="Arial, sans-serif" font-size="9" font-weight="900" fill="#ffffff" text-anchor="middle" letter-spacing="1">🎁 TRIAL 7 HARI</text>

    <!-- Photo (Budi Santoso) -->
    ${photoBlock}

    <!-- Name -->
    <text x="190" y="145" font-family="Georgia, serif" font-size="20" font-weight="900" fill="#ffffff" text-anchor="middle">Budi Santoso</text>

    <!-- Position with lines -->
    <g transform="translate(190, 163)">
      <line x1="-60" y1="0" x2="-20" y2="0" stroke="url(#goldGrad)" stroke-width="1.5"/>
      <text x="0" y="4" font-family="Georgia, serif" font-size="11" font-weight="600" fill="url(#goldGrad)" text-anchor="middle">CEO &amp; Founder</text>
      <line x1="20" y1="0" x2="60" y2="0" stroke="url(#goldGrad)" stroke-width="1.5"/>
    </g>

    <!-- Company -->
    <text x="190" y="180" font-family="Georgia, serif" font-size="10" fill="#ffffff" opacity="0.7" text-anchor="middle">PT. Santoso Group</text>

    <!-- Tagline -->
    <text x="190" y="196" font-family="Georgia, serif" font-size="9" font-style="italic" fill="#fef3c7" opacity="0.6" text-anchor="middle">"Building Tomorrow's Business"</text>

    <!-- Divider -->
    <line x1="30" y1="212" x2="350" y2="212" stroke="#ffffff" stroke-width="0.5" opacity="0.15"/>

    <!-- Contact buttons row (3 buttons) -->
    <g transform="translate(40, 225)">
      <!-- WhatsApp button -->
      <rect x="0" y="0" width="90" height="28" rx="14" fill="#22c55e" opacity="0.2"/>
      <circle cx="14" cy="14" r="9" fill="#22c55e"/>
      <text x="14" y="18" font-family="Arial, sans-serif" font-size="9" font-weight="900" fill="#ffffff" text-anchor="middle">W</text>
      <text x="50" y="18" font-family="Arial, sans-serif" font-size="9" font-weight="700" fill="#22c55e" text-anchor="middle">WhatsApp</text>

      <!-- Email button -->
      <rect x="100" y="0" width="70" height="28" rx="14" fill="url(#goldGrad)" opacity="0.2"/>
      <circle cx="114" cy="14" r="9" fill="url(#goldGrad)"/>
      <text x="114" y="18" font-family="Arial, sans-serif" font-size="9" font-weight="900" fill="#000000" text-anchor="middle">@</text>
      <text x="142" y="18" font-family="Arial, sans-serif" font-size="9" font-weight="700" fill="url(#goldGrad)" text-anchor="middle">Email</text>

      <!-- Website button -->
      <rect x="180" y="0" width="80" height="28" rx="14" fill="#3b82f6" opacity="0.2"/>
      <circle cx="194" cy="14" r="9" fill="#3b82f6"/>
      <text x="194" y="18" font-family="Arial, sans-serif" font-size="7" font-weight="900" fill="#ffffff" text-anchor="middle">www</text>
      <text x="224" y="18" font-family="Arial, sans-serif" font-size="9" font-weight="700" fill="#60a5fa" text-anchor="middle">Website</text>

      <!-- QR Code button -->
      <rect x="270" y="0" width="60" height="28" rx="14" fill="#ffffff" opacity="0.1"/>
      <rect x="278" y="4" width="20" height="20" rx="2" fill="#ffffff"/>
      <rect x="280" y="6" width="16" height="16" fill="#0f172a"/>
      <rect x="282" y="8" width="12" height="12" fill="#ffffff"/>
      <rect x="284" y="10" width="8" height="8" fill="#0f172a"/>
      <text x="318" y="18" font-family="Arial, sans-serif" font-size="8" font-weight="700" fill="#ffffff" text-anchor="middle">QR</text>
    </g>

    <!-- Social media icons row -->
    <g transform="translate(40, 270)">
      <text x="0" y="0" font-family="Arial, sans-serif" font-size="8" font-weight="700" fill="#ffffff" opacity="0.6" letter-spacing="1">SOSMED:</text>
      <!-- WhatsApp -->
      <circle cx="55" cy="-3" r="10" fill="#22c55e" opacity="0.25"/>
      <circle cx="55" cy="-3" r="7" fill="#22c55e"/>
      <text x="55" y="0" font-family="Arial, sans-serif" font-size="7" font-weight="900" fill="#ffffff" text-anchor="middle">W</text>
      <!-- Instagram -->
      <circle cx="80" cy="-3" r="10" fill="#ec4899" opacity="0.25"/>
      <circle cx="80" cy="-3" r="7" fill="#ec4899"/>
      <text x="80" y="0" font-family="Arial, sans-serif" font-size="6" font-weight="900" fill="#ffffff" text-anchor="middle">IG</text>
      <!-- Facebook -->
      <circle cx="105" cy="-3" r="10" fill="#2563eb" opacity="0.25"/>
      <circle cx="105" cy="-3" r="7" fill="#2563eb"/>
      <text x="105" y="0" font-family="Arial, sans-serif" font-size="8" font-weight="900" fill="#ffffff" text-anchor="middle">f</text>
      <!-- TikTok -->
      <circle cx="130" cy="-3" r="10" fill="#000000" opacity="0.5"/>
      <circle cx="130" cy="-3" r="7" fill="#000000"/>
      <text x="130" y="0" font-family="Arial, sans-serif" font-size="6" font-weight="900" fill="#ffffff" text-anchor="middle">TT</text>
      <!-- X -->
      <circle cx="155" cy="-3" r="10" fill="#ffffff" opacity="0.25"/>
      <circle cx="155" cy="-3" r="7" fill="#1a1a1a"/>
      <text x="155" y="0" font-family="Arial, sans-serif" font-size="6" font-weight="900" fill="#ffffff" text-anchor="middle">X</text>
      <!-- YouTube -->
      <circle cx="180" cy="-3" r="10" fill="#dc2626" opacity="0.25"/>
      <circle cx="180" cy="-3" r="7" fill="#dc2626"/>
      <text x="180" y="0" font-family="Arial, sans-serif" font-size="6" font-weight="900" fill="#ffffff" text-anchor="middle">YT</text>
      <!-- Telegram -->
      <circle cx="205" cy="-3" r="10" fill="#0ea5e9" opacity="0.25"/>
      <circle cx="205" cy="-3" r="7" fill="#0ea5e9"/>
      <text x="205" y="0" font-family="Arial, sans-serif" font-size="6" font-weight="900" fill="#ffffff" text-anchor="middle">TG</text>
      <!-- Label "7 sosmed" -->
      <text x="240" y="0" font-family="Arial, sans-serif" font-size="8" font-weight="700" fill="url(#goldGrad)">7 sosmed</text>
    </g>

    <!-- Divider -->
    <line x1="30" y1="290" x2="350" y2="290" stroke="#ffffff" stroke-width="0.5" opacity="0.15"/>

    <!-- Stats row -->
    <g transform="translate(30, 305)">
      <rect x="0" y="0" width="320" height="40" rx="6" fill="#ffffff" opacity="0.05"/>
      <!-- Views -->
      <text x="60" y="18" font-family="Arial, sans-serif" font-size="14" font-weight="900" fill="#ffffff" text-anchor="middle">1,284</text>
      <text x="60" y="30" font-family="Arial, sans-serif" font-size="7" fill="#ffffff" opacity="0.5" text-anchor="middle">TOTAL VIEWS</text>
      <!-- Hari ini -->
      <text x="160" y="18" font-family="Arial, sans-serif" font-size="14" font-weight="900" fill="url(#goldGrad)" text-anchor="middle">128</text>
      <text x="160" y="30" font-family="Arial, sans-serif" font-size="7" fill="#ffffff" opacity="0.5" text-anchor="middle">HARI INI</text>
      <!-- Save Contact -->
      <text x="260" y="18" font-family="Arial, sans-serif" font-size="10" font-weight="700" fill="#22c55e" text-anchor="middle">✓ Save</text>
      <text x="260" y="30" font-family="Arial, sans-serif" font-size="7" fill="#ffffff" opacity="0.5" text-anchor="middle">CONTACT</text>
    </g>

    <!-- Bottom CTA bar inside phone screen -->
    <rect x="30" y="360" width="320" height="32" rx="6" fill="url(#goldGrad)" opacity="0.9"/>
    <text x="190" y="380" font-family="Arial, sans-serif" font-size="10" font-weight="900" fill="#000000" text-anchor="middle" letter-spacing="1">SGM STORE · KARTU NAMA DIGITAL</text>

    <!-- Phone home indicator -->
    <rect x="150" y="475" width="80" height="4" rx="2" fill="#ffffff" opacity="0.4"/>
  </g>

  <!-- ============ FOOTER ============ -->
  <rect x="0" y="605" width="1200" height="25" fill="#000000" opacity="0.6"/>
  <text x="600" y="623" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#34d399" text-anchor="middle" letter-spacing="1">smartglobalmandiri.com/promo-knd  •  PT. Smart Global Mandiri</text>
</svg>`

  try {
    const pngBuffer = await sharp(Buffer.from(svg))
      .resize(1200, 630)
      .png()
      .toBuffer()

    return new NextResponse(new Uint8Array(pngBuffer), {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
        'Access-Control-Allow-Origin': '*',
      },
    })
  } catch (e: any) {
    console.error('OG image generation failed:', e)
    return new NextResponse(svg, {
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=60',
      },
    })
  }
}
