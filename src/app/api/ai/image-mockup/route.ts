import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import ZAI from 'z-ai-web-dev-sdk'
import * as fs from 'fs'
import * as path from 'path'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

// Ensure Z.AI config is available at runtime
async function ensureZaiConfig() {
  const configPaths = [
    path.join(process.cwd(), '.z-ai-config'),
    '/tmp/.z-ai-config',
  ]
  for (const p of configPaths) {
    try {
      if (fs.existsSync(p)) return true
    } catch {}
  }
  const zaiConfig = process.env.ZAI_CONFIG
  if (zaiConfig) {
    try {
      fs.writeFileSync('/tmp/.z-ai-config', zaiConfig)
      try { fs.writeFileSync(path.join(process.cwd(), '.z-ai-config'), zaiConfig) } catch {}
      return true
    } catch (e) {
      console.error('Failed to write z-ai-config:', e)
    }
  }
  return false
}

/**
 * Generate SVG-based mockup as fallback when AI image generation fails.
 * Creates a professional product mockup using SVG with gradient background + text.
 */
function generateSvgMockup(productName: string, style: string, originalImageUrl?: string): string {
  const styles: Record<string, { bg: string; accent: string; textColor: string; label: string }> = {
    studio: { bg: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)', accent: '#3b82f6', textColor: '#1e293b', label: 'STUDIO' },
    lifestyle: { bg: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)', accent: '#f59e0b', textColor: '#78350f', label: 'LIFESTYLE' },
    showcase: { bg: 'linear-gradient(135deg, #1e3a8a 0%, #7c3aed 50%, #ec4899 100%)', accent: '#fbbf24', textColor: '#ffffff', label: 'SHOWCASE' },
    premium: { bg: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', accent: '#fbbf24', textColor: '#fbbf24', label: 'PREMIUM' },
  }
  const s = styles[style] || styles.studio

  // SVG dimensions
  const size = 800
  const text = productName.length > 40 ? productName.slice(0, 40) + '...' : productName

  // Create SVG with embedded image if available
  const imageElement = originalImageUrl
    ? `<image href="${originalImageUrl}" x="200" y="150" width="400" height="400" preserveAspectRatio="xMidYMid meet" opacity="0.95"/>`
    : `<rect x="200" y="150" width="400" height="400" fill="${s.accent}" opacity="0.2" rx="20"/>
       <text x="400" y="370" font-family="Arial, sans-serif" font-size="80" font-weight="bold" fill="${s.accent}" text-anchor="middle">📷</text>`

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      ${style === 'studio' ? '<stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="#f1f5f9"/>' :
        style === 'lifestyle' ? '<stop offset="0%" stop-color="#fef3c7"/><stop offset="100%" stop-color="#fde68a"/>' :
        style === 'showcase' ? '<stop offset="0%" stop-color="#1e3a8a"/><stop offset="50%" stop-color="#7c3aed"/><stop offset="100%" stop-color="#ec4899"/>' :
        '<stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#1e293b"/>'}
    </linearGradient>
    <filter id="shadow">
      <feGaussianBlur in="SourceAlpha" stdDeviation="8"/>
      <feOffset dx="0" dy="4" result="offsetblur"/>
      <feComponentTransfer><feFuncA type="linear" slope="0.3"/></feComponentTransfer>
      <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <rect width="${size}" height="${size}" fill="url(#bg)"/>
  <!-- Style badge -->
  <rect x="20" y="20" width="120" height="32" rx="16" fill="${s.accent}" opacity="0.9"/>
  <text x="80" y="42" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#ffffff" text-anchor="middle">${s.label}</text>
  <!-- Product image / placeholder -->
  <g filter="url(#shadow)">
    ${imageElement}
  </g>
  <!-- Product name -->
  <text x="400" y="620" font-family="Arial, sans-serif" font-size="28" font-weight="bold" fill="${s.textColor}" text-anchor="middle">${text}</text>
  <!-- Brand -->
  <text x="400" y="660" font-family="Arial, sans-serif" font-size="18" fill="${s.textColor}" opacity="0.7" text-anchor="middle">PT. Smart Global Mandiri (SGM)</text>
  <!-- Price tag -->
  <rect x="300" y="690" width="200" height="40" rx="20" fill="${s.accent}"/>
  <text x="400" y="716" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="#ffffff" text-anchor="middle">SGM STORE</text>
  <!-- Decorative dots -->
  <circle cx="60" cy="740" r="4" fill="${s.accent}" opacity="0.6"/>
  <circle cx="80" cy="740" r="4" fill="${s.accent}" opacity="0.4"/>
  <circle cx="100" cy="740" r="4" fill="${s.accent}" opacity="0.2"/>
</svg>`

  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
}

/**
 * POST /api/ai/image-mockup
 * Generate creative ads mockup for product image.
 * Try AI first, fallback to SVG-based mockup if AI fails.
 */
export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const { productName, imageUrl, category, style = 'studio' } = body

    if (!productName || !productName.trim()) {
      return NextResponse.json({ error: 'Nama produk wajib diisi' }, { status: 400 })
    }
    if (!imageUrl || !imageUrl.trim()) {
      return NextResponse.json({ error: 'URL gambar produk wajib diisi' }, { status: 400 })
    }

    // Style configs
    const styleConfigs: Record<string, { label: string; description: string }> = {
      studio: { label: 'Studio Clean', description: 'Background putih bersih, pencahayaan studio profesional' },
      lifestyle: { label: 'Lifestyle', description: 'Background suasana realistis, natural lighting' },
      showcase: { label: 'Creative Showcase', description: 'Background gradient kreatif, efek floating, premium look' },
      premium: { label: 'Premium Luxury', description: 'Background gelap elegan, spotlight, gold accents' },
    }

    const mockups: Array<{ url: string | null; label: string; description: string; error?: string }> = []

    // Try AI first for the selected style
    let aiSuccess = false
    try {
      await ensureZaiConfig()
      const zai = await ZAI.create()

      const stylePrompts: Record<string, string> = {
        studio: `Professional e-commerce product photography. Clean white background, soft studio lighting, even shadows, product centered. Style like Shopee/Tokopedia premium product photos. High resolution, sharp focus, no text, no watermark. Square 1:1 aspect ratio.`,
        lifestyle: `Lifestyle product photography. Product placed in realistic setting relevant to its use. Natural lighting, warm atmosphere. Customer can imagine using the product. Shallow depth of field. Square 1:1 aspect ratio. No text.`,
        showcase: `Creative advertising mockup. Eye-catching composition with dynamic angle. Subtle background gradient that complements product colors. Floating effect with soft shadow. Modern premium e-commerce style. Subtle decorative elements like geometric shapes or particles. Vibrant but elegant. Square 1:1 aspect ratio. No text or watermark.`,
        premium: `Premium luxury product mockup. Dark elegant background with soft spotlight on product. Gold or silver accents. Reflection effect on glossy surface. Cinematic lighting. High-end boutique feel. Square 1:1 aspect ratio. No text.`,
      }

      const fullPrompt = `${stylePrompts[style] || stylePrompts.studio}

Product: ${productName}
Category: ${category || 'general'}
Reference product image: ${imageUrl}

Make it look professional, modern, and appealing to Indonesian e-commerce customers.`

      const response = await Promise.race([
        zai.images.generations.create({
          prompt: fullPrompt,
          size: '1024x1024',
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('AI timeout')), 25000)),
      ]) as any

      const base64Data = response.data?.[0]?.base64 || (response.data?.[0] as any)?.url || (response.data?.[0] as any)?.b64_json
      const generatedUrl = base64Data
        ? (base64Data.startsWith('http') ? base64Data : `data:image/png;base64,${base64Data}`)
        : null

      if (generatedUrl) {
        mockups.push({
          url: generatedUrl,
          label: styleConfigs[style].label + ' (AI)',
          description: styleConfigs[style].description + ' - Generated by AI',
        })
        aiSuccess = true
      }
    } catch (e: any) {
      console.error('AI mockup failed:', e.message)
    }

    // Generate SVG fallback mockups for ALL 4 styles (always available)
    for (const [styleKey, config] of Object.entries(styleConfigs)) {
      try {
        const svgUrl = generateSvgMockup(productName, styleKey, imageUrl)
        mockups.push({
          url: svgUrl,
          label: config.label + (aiSuccess && styleKey === style ? '' : ' (Template)'),
          description: config.description,
        })
      } catch (e: any) {
        mockups.push({
          url: null,
          label: config.label,
          description: config.description,
          error: e.message,
        })
      }
    }

    const successCount = mockups.filter(m => m.url).length

    return NextResponse.json({
      ok: successCount > 0,
      mockups,
      message: successCount > 0
        ? `${successCount} mockup berhasil di-generate${aiSuccess ? ' (1 AI + ' + (successCount - 1) + ' template)' : ' (semua template - AI sedang sibuk)'}`
        : 'Semua mockup gagal di-generate. Coba lagi.',
      _aiUsed: aiSuccess,
    })
  } catch (e: any) {
    console.error('Mockup error:', e)
    return NextResponse.json({
      error: 'Gagal generate mockup: ' + e.message,
    }, { status: 500 })
  }
}
