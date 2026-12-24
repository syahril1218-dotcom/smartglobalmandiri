import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import sharp from 'sharp'
import { saveImageAsset } from '@/lib/image-asset'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

/**
 * POST /api/ruangiklan/upload — endpoint upload "Ambil dari PC" yang SELAMA INI TIDAK ADA.
 *
 * Bug (laporan 26 Des 2026): 4 komponen memanggil endpoint ini padahal route-nya tidak pernah
 * ada di repo → 404 → "gambar tidak muncul" di SEMUA website:
 *   - ruang-iklan-image-editor.tsx  (ImageEditor admin — tombol "Ambil dari PC")
 *   - multi-image-gallery.tsx       (galeri multi-gambar Premium)
 *   - pasang-iklan-form.tsx         (form pasang iklan publik, shared component)
 *   - ruangiklan/pasang-iklan/pasang-iklan-client.tsx
 *
 * Alur: validasi → sharp (auto-rotate EXIF, max 1920px, JPEG q88) → ImageAsset
 * → URL HTTP /api/img/{id} yang bisa di-preview <img> DAN di-crawl Google
 * (data:base64 tidak bisa di-index Google — lihat lib/image-asset.ts).
 *
 * Auth: session admin bebas; TANPA session wajib same-origin (form publik seller
 * mengirim tanpa login — model sama dengan POST /api/ruangiklan).
 * Batas 4MB sengaja di bawah batas body Vercel (4,5MB) supaya file kegedean
 * menghasilkan pesan jelas, bukan gagal diam-diam; sisi klien mengompres foto
 * lebih dulu (lib/image-client.ts) sehingga foto HP 8-12MB tetap lolos.
 */
export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) {
    const origin = req.headers.get('origin') || req.headers.get('referer') || ''
    const host = req.headers.get('host') || ''
    if (!origin.includes(host)) {
      return NextResponse.json({ error: 'Upload hanya boleh dari situs ini' }, { status: 403 })
    }
  }

  try {
    const formData = await req.formData()
    const file = formData.get('file') as File | null

    if (!file) return NextResponse.json({ error: 'File tidak ditemukan' }, { status: 400 })
    if (!file.type.startsWith('image/')) return NextResponse.json({ error: 'File harus gambar' }, { status: 400 })
    if (file.size > 4 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Gambar mentah terlalu besar (max 4MB). Foto dari HP otomatis dikecilkan di browser — coba lagi, bila tetap gagal kecilkan dulu.' },
        { status: 400 },
      )
    }

    const originalBuffer = Buffer.from(await file.arrayBuffer())

    // Proses dengan sharp: auto-rotate EXIF, max 1920px (TIDAK meng-upscale gambar kecil),
    // JPEG q88 progressive → ukuran kecil & format seragam.
    const out = await sharp(originalBuffer)
      .rotate()
      .resize(1920, 1920, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 88, progressive: true })
      .toBuffer()
    const meta = await sharp(out).metadata()

    const { id, url, bytes } = await saveImageAsset(out, {
      source: 'ruangiklan-upload',
      width: meta.width,
      height: meta.height,
    })

    return NextResponse.json({
      ok: true,
      url,
      isHttpUrl: true,
      assetId: id,
      bytes,
      filename: file.name,
      size: file.size,
    })
  } catch (e: any) {
    return NextResponse.json({ error: 'Gagal upload: ' + (e?.message || String(e)) }, { status: 500 })
  }
}
