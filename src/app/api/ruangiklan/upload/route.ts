import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import sharp from 'sharp'
import { saveImageAsset } from '@/lib/image-asset'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * POST /api/ruangiklan/upload
 * Upload image dari PC → upscale ke FULL HD via sharp → simpan ke ImageAsset → return HTTP URL.
 * URL (/api/img/[id]) stabil & bisa di-crawl Google (masuk Google Images & Search Console).
 * - HD: resize max 1920x1920 (upscale small images) + sharpen, JPEG q88 progressive.
 * - TIDAK ada lagi fallback data:base64 — selalu URL.
 */
export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))

  try {
    const formData = await req.formData()
    const file = formData.get('file') as File | null

    if (!file) return NextResponse.json({ error: 'File tidak ditemukan' }, { status: 400 })
    if (!file.type.startsWith('image/')) return NextResponse.json({ error: 'File harus gambar' }, { status: 400 })
    const maxSize = session ? 8 * 1024 * 1024 : 3 * 1024 * 1024
    if (file.size > maxSize) {
      return NextResponse.json({ error: `Max ${session ? 8 : 3}MB` }, { status: 400 })
    }

    const originalBuffer = Buffer.from(await file.arrayBuffer())

    // === Proses dengan sharp: HD max 1920px + sharpen, JPEG q88 ===
    const hdBuffer = await sharp(originalBuffer)
      .resize(1920, 1920, { fit: 'inside', withoutEnlargement: false })
      .sharpen({ sigma: 0.8 })
      .jpeg({ quality: 88, progressive: true })
      .toBuffer()
    const meta = await sharp(hdBuffer).metadata()

    // Simpan ke ImageAsset → URL HTTP stabil (bisa di-crawl Google, BUKAN base64).
    const { id, url, bytes } = await saveImageAsset(hdBuffer, {
      source: 'ruangiklan-upload',
      width: meta.width,
      height: meta.height,
    })

    return NextResponse.json({
      ok: true,
      url,
      isHttpUrl: true,
      assetId: id,
      filename: file.name,
      originalSize: originalBuffer.length,
      hdSize: hdBuffer.length,
      compressedSize: bytes,
      verified: true,
    })
  } catch (e: any) {
    console.error('Upload ruangiklan error:', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
