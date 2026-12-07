import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import sharp from 'sharp'
import { saveImageAsset } from '@/lib/image-asset'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

/**
 * POST /api/upload-image
 * Upload image → proses sharp (max 1920px, JPEG q88) → simpan ke ImageAsset → return HTTP URL.
 * Google BISA mengindex URL HTTP ini (tidak bisa index data:base64).
 */
export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const formData = await req.formData()
    const file = formData.get('file') as File | null

    if (!file) return NextResponse.json({ error: 'File tidak ditemukan' }, { status: 400 })
    if (!file.type.startsWith('image/')) return NextResponse.json({ error: 'File harus gambar' }, { status: 400 })
    if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: 'Max 5MB' }, { status: 400 })

    const originalBuffer = Buffer.from(await file.arrayBuffer())

    // Proses dengan sharp: max 1920px, JPEG q88 progressive.
    const out = await sharp(originalBuffer)
      .resize(1920, 1920, { fit: 'inside', withoutEnlargement: false })
      .jpeg({ quality: 88, progressive: true })
      .toBuffer()
    const meta = await sharp(out).metadata()

    const { id, url } = await saveImageAsset(out, {
      source: 'upload-image',
      width: meta.width,
      height: meta.height,
    })

    return NextResponse.json({
      ok: true,
      url,
      isHttpUrl: true,
      assetId: id,
      filename: file.name,
      size: file.size,
    })
  } catch (e: any) {
    return NextResponse.json({ error: 'Gagal upload: ' + e.message }, { status: 500 })
  }
}
