import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { ensureZaiConfig } from '@/lib/zai-config'
import ZAI from 'z-ai-web-dev-sdk'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * POST /api/ai/generate-mockup
 * Generate creative ad mockup image for product using AI.
 *
 * Input: { productName, category, style?: 'modern' | 'luxury' | 'playful' | 'minimal', sourceImage? }
 * Output: { mockupDataUrl, prompt }
 *
 * Generated image is returned as data URL (base64) so it can be:
 * - Previewed directly in browser
 * - Stored in product.imageUrl (browsers render data URLs)
 */
export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const { productName, category, style, sourceImage } = await req.json()

    if (!productName || !productName.trim()) {
      return NextResponse.json({ error: 'Nama produk wajib diisi' }, { status: 400 })
    }

    ensureZaiConfig()
    const zai = await ZAI.create()

    // Build prompt based on style
    const styleMap: Record<string, string> = {
      modern: 'modern minimalist style, clean background with subtle gradient, professional product photography, soft studio lighting, high-end e-commerce look',
      luxury: 'luxury premium style, elegant dark background with gold accents, dramatic lighting, sophisticated composition, high-end brand aesthetic',
      playful: 'vibrant playful style, colorful gradient background, fun and energetic composition, eye-catching pop art elements, social media ad style',
      minimal: 'ultra minimal style, pure white background, single product centered, soft shadows, Apple-style product photography',
    }

    const styleDesc = styleMap[style || 'modern'] || styleMap.modern

    const prompt = `Professional product advertisement mockup for "${productName}"${category ? ` (${category})` : ''}. ${styleDesc}. Square composition, product prominently featured, marketing visual that attracts customers, high quality, 4k, commercial photography style. The product should look appealing and desirable with clear focal point.`

    // Generate image
    const result = await zai.images.generations.create({
      prompt,
      size: '1024x1024', // Square — perfect for product main image
    })

    if (!result.data || result.data.length === 0) {
      return NextResponse.json({ error: 'AI tidak menghasilkan gambar' }, { status: 500 })
    }

    const base64 = result.data[0].base64
    const dataUrl = `data:image/png;base64,${base64}`

    return NextResponse.json({
      ok: true,
      mockupDataUrl: dataUrl,
      prompt,
      style: style || 'modern',
    })
  } catch (e: any) {
    console.error('AI generate mockup error:', e)
    return NextResponse.json({ error: 'Gagal generate mockup: ' + e.message }, { status: 500 })
  }
}
