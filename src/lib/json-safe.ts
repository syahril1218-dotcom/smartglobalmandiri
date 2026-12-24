/**
 * Helper JSON aman — dipakai server (parsing output model AI) dan klien (parsing respons fetch).
 *
 * Latar: pesan error mentah V8 seperti "No number after minus sign in JSON at position 1"
 * pernah sampai ke UI karena teks yang bukan JSON tetap di-parse (mis. model AI menjawab
 * daftar bertanda "-", server balas non-JSON/timeout, dsb). Semua jalur kini melewati sini:
 * tidak pernah throw, dan gagal parse menghasilkan pesan ramah / fallback template.
 */

/** Ekstrak objek JSON pertama dari teks model: buang fence ```json, prose, daftar "-…", dll. */
export function extractJsonObject(raw: string): Record<string, any> | null {
  if (!raw) return null
  const text = raw.replace(/```json\n?/gi, '').replace(/```\n?/g, '').trim()
  const start = text.indexOf('{')
  if (start === -1) return null
  // Scan kurung seimbang, abaikan kurung di dalam string ber-quote.
  let depth = 0
  let inStr = false
  let esc = false
  for (let i = start; i < text.length; i++) {
    const ch = text[i]
    if (inStr) {
      if (esc) esc = false
      else if (ch === '\\') esc = true
      else if (ch === '"') inStr = false
      continue
    }
    if (ch === '"') inStr = true
    else if (ch === '{') depth++
    else if (ch === '}') {
      depth--
      if (depth === 0) {
        const cand = text.slice(start, i + 1)
        try {
          const parsed = JSON.parse(cand)
          return parsed && typeof parsed === 'object' ? parsed : null
        } catch {
          return null
        }
      }
    }
  }
  return null
}

/** Parse respons fetch dengan aman → object, atau null bila body kosong/bukan JSON (tidak pernah throw). */
export async function parseResponseSafe(res: Response): Promise<Record<string, any> | null> {
  try {
    const text = await res.text()
    if (!text || !text.trim()) return null
    const parsed = JSON.parse(text)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

/** Pesan ramah untuk respons gagal/tidak-terbaca (tanpa istilah teknis JSON engine). */
export function friendlyResponseError(
  res: Response,
  data: Record<string, any> | null,
  fallback = 'Permintaan gagal',
): string {
  if (data?.error) return String(data.error)
  if (res.status === 502 || res.status === 504) return 'Server sibuk/timeout — coba lagi sebentar.'
  if (res.status === 413) return 'Data terlalu besar untuk dikirim — kecilkan gambar/input lalu coba lagi.'
  if (res.status === 429) return 'Terlalu banyak permintaan — tunggu sebentar lalu coba lagi.'
  return `${fallback} (HTTP ${res.status})`
}
