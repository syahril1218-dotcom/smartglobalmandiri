import { db } from '@/lib/db'

// Origin absolut untuk URL gambar yang disimpan di DB. Google butuh URL absolut
// (http/https) supaya bisa di-crawl — data:base64 TIDAK terindex.
export const IMAGE_ORIGIN = 'https://smartglobalmandiri.com'

export function imgUrl(id: string): string {
  return `${IMAGE_ORIGIN}/api/img/${id}`
}

export interface SaveImageOpts {
  mime?: string
  source?: string // 'ruangiklan-upload' | 'ai-enhance' | 'migration' | 'upload-image'
  refId?: string
  width?: number
  height?: number
}

// Simpan buffer gambar (bytes) ke tabel ImageAsset dan kembalikan URL HTTP stabil.
// URL ini bisa di-render di <img src> DAN di-crawl Google / masuk Search Console.
export async function saveImageAsset(
  data: Buffer,
  opts: SaveImageOpts = {},
): Promise<{ id: string; url: string; bytes: number }> {
  const mime = opts.mime || 'image/jpeg'
  const asset = await db.imageAsset.create({
    data: {
      data: new Uint8Array(data),
      mime,
      bytes: data.length,
      width: opts.width ?? null,
      height: opts.height ?? null,
      source: opts.source ?? null,
      refId: opts.refId ?? null,
    },
    select: { id: true, bytes: true },
  })
  return { id: asset.id, url: imgUrl(asset.id), bytes: asset.bytes }
}
