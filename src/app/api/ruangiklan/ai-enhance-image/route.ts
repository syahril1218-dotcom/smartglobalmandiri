import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { saveImageAsset } from '@/lib/image-asset'

export const dynamic = 'force-dynamic'
export const maxDuration = 60 // AI enhancement butuh waktu

/**
 * POST /api/ruangiklan/ai-enhance-image
 * Body: { imageUrl: string } atau { imageBase64: string }
 * Menggunakan z-ai image-edit untuk enhance gambar jadi Full HD + tajam.
 * Hasil disimpan ke ImageAsset → return enhancedUrl sebagai HTTP URL (bisa di-crawl Google).
 */
export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const { imageUrl, imageBase64 } = body

    if (!imageUrl && !imageBase64) {
      return NextResponse.json({ error: 'imageUrl atau imageBase64 wajib' }, { status: 400 })
    }

    // Source image untuk AI edit
    const sourceImage = imageBase64
      ? (imageBase64.startsWith('data:') ? imageBase64 : `data:image/jpeg;base64,${imageBase64}`)
      : imageUrl

    // Dynamic import z-ai-web-dev-sdk
    const ZAIModule = await import('z-ai-web-dev-sdk').catch(() => null)
    if (!ZAIModule) {
      return NextResponse.json({
        error: 'AI SDK tidak tersedia. Gunakan manual upload.',
        fallback: true,
      }, { status: 503 })
    }

    const ZAI = ZAIModule.default || ZAIModule
    const zai = await ZAI.create()

    // AI prompt untuk enhance ke Full HD + tajam + profesional
    const enhancePrompt = 'Enhance this product image to Full HD quality. Sharpen details, improve lighting and contrast, remove noise, make colors more vibrant and natural. Keep the original composition and product intact. Make it look professional and high-resolution.'

    const response = await zai.images.generations.edit({
      prompt: enhancePrompt,
      image: sourceImage,
      size: '1024x1024', // largest available
    })

    if (!response?.data?.[0]?.base64) {
      return NextResponse.json({ error: 'AI tidak mengembalikan hasil', fallback: true }, { status: 500 })
    }

    const enhancedBase64 = response.data[0].base64

    // === Compress PNG → JPEG via sharp (reduce size dari ~2MB → ~200KB) ===
    let compressedBuffer: Buffer
    let width: number | undefined
    let height: number | undefined
    try {
      const sharpModule = await import('sharp')
      const sharpFn = sharpModule.default
      compressedBuffer = await sharpFn(Buffer.from(enhancedBase64, 'base64'))
        .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 90, progressive: true })
        .toBuffer()
      const meta = await sharpFn(compressedBuffer).metadata()
      width = meta.width; height = meta.height
    } catch {
      // sharp gagal → pakai original PNG
      compressedBuffer = Buffer.from(enhancedBase64, 'base64')
    }

    // Simpan ke ImageAsset → URL HTTP stabil (bisa di-crawl Google, BUKAN base64).
    const { id, url } = await saveImageAsset(compressedBuffer, {
      source: 'ai-enhance',
      width,
      height,
    })

    return NextResponse.json({
      ok: true,
      enhancedUrl: url,
      isHttpUrl: true,
      assetId: id,
      verified: true,
    })
  } catch (e: any) {
    console.error('AI enhance error:', e)
    return NextResponse.json({
      error: e.message || 'AI enhancement gagal',
      fallback: true,
    }, { status: 500 })
  }
}
