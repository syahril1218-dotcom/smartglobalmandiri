/**
 * Kompresi gambar DI BROWSER sebelum upload — dipakai semua form "Ambil dari PC".
 *
 * Foto HP modern 8-12 MB akan melewati batas body Vercel (4,5 MB) jika dikirim mentah →
 * gagal diam-diam. Fungsi ini mengecilkan sisi klien: sisi terpanjang 1920px, JPEG ~85%,
 * hasil biasanya 150-400 KB. PNG transparan diberi latar putih (server juga encode JPEG,
 * lihat /api/ruangiklan/upload). Bila browser tidak mendukung createImageBitmap/canvas
 * (browser lama), file asli dikembalikan apa adanya — server tetap memproses dengan sharp.
 */
export async function compressImageFile(file: File, maxDim = 1920, quality = 0.85): Promise<File> {
  if (typeof window === 'undefined' || typeof createImageBitmap !== 'function') return file
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height))
    const w = Math.max(1, Math.round(bmp.width * scale))
    const h = Math.max(1, Math.round(bmp.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(bmp, 0, 0, w, h)
    bmp.close?.()
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
    if (!blob || blob.size >= file.size) return file // kompresi tidak menguntungkan → pakai file asli
    const name = (file.name || 'gambar.jpg').replace(/\.[^.]+$/, '') + '.jpg'
    return new File([blob], name, { type: 'image/jpeg' })
  } catch {
    return file
  }
}

/** Parse respons upload dengan aman — endpoint error bisa membalas non-JSON (404/413 HTML). */
export async function readUploadResponse(res: Response): Promise<{ url?: string; error?: string } | null> {
  try {
    return await res.json()
  } catch {
    return null
  }
}

/** Pesan error upload yang ramah (termasuk status HTTP bila respons bukan JSON). */
export function uploadErrorMessage(res: Response, data: { error?: string } | null, fallback = 'Upload gagal'): string {
  if (data?.error) return data.error
  if (res.status === 413) return 'Gambar terlalu besar untuk dikirim — coba gambar lain atau kecilkan dulu.'
  if (res.status === 404) return 'Endpoint upload tidak ditemukan (404) — perbarui halaman (Ctrl+Shift+R) atau hubungi admin.'
  if (res.status === 403) return 'Upload ditolak — buka form dari situs resmi (same-origin).'
  return `${fallback} (HTTP ${res.status})`
}
