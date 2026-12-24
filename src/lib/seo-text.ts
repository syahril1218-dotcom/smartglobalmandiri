/**
 * Helper teks SEO murni (tanpa DB) — dipakai generator SEO, metadata halaman, dan job harian.
 *
 * Masalah yg diperbaiki: generator lama memotong judul/H1/deskripsi dgn slice(0, N) mentah →
 * teks berhenti di tengah kata ("…ORIGINAL & BERGARANS", "…SAMPAI 20 TA", "— So"). Audit 24 Des
 * 2026: SEMUA judul tersimpan (48 produk + 65 iklan) tepat 60 karakter, ~1/3 terpotong di tengah kata.
 *
 * - clipWords(text, max): potong maks `max` karakter (code point) di batas kata, buang sisa tanda.
 * - buildSeoTitle / buildSeoH1 / buildSeoDescription: generator baru (pola kata sama dgn lama).
 * - fixCutText: perbaiki hasil potongan lama: kata terakhir yg terbukti potongan kata dari `sources`
 *   → dilengkapi bila muat, selain itu dibuang. Hanya bekerja bila ada bukti (aman utk teks manual).
 */

export const MAX_TITLE = 60
export const MAX_H1 = 70
export const MAX_DESC = 160
export const MAX_KEYWORDS = 220

// Sisa tanda di ujung teks setelah kata terakhir dibuang ("&", "—", ",", "*" …).
const TRAIL_RE = /[\s\-–—_|&*+:;/.,()·•~]+$/u

const norm = (s: unknown): string => String(s ?? '').replace(/\s+/g, ' ').trim()

/** Potong di batas kata. Teks tanpa spasi panjang tetap dipotong mentah (tidak ada pilihan lain). */
export function clipWords(text: unknown, max: number): string {
  const t = norm(text)
  const cps = Array.from(t)
  if (cps.length <= max) return t
  const next = cps[max]
  let end = max
  if (next !== undefined && !/[\s,]/u.test(next)) {
    // Terpotong di tengah kata → mundur ke batas kata terakhir.
    let i = max - 1
    while (i > 0 && !/[\s,]/u.test(cps[i])) i--
    if (i > 0) end = i
  }
  return cps.slice(0, end).join('').replace(TRAIL_RE, '').trim()
}

/** Daftar dipisah koma dipotong di batas koma terakhir (bukan di tengah kata). */
export function clipList(text: unknown, max: number): string {
  const t = norm(text)
  if (t.length <= max) return t
  const cut = t.slice(0, max + 1)
  const idx = cut.lastIndexOf(',')
  return (idx > 0 ? t.slice(0, idx) : clipWords(t, max)).trim()
}

/**
 * Perbaiki teks hasil slice() lama. Syarat: panjang teks >= max (tanda potongan) dan token
 * terakhir (huruf/angka, >= 2 karakter) adalah awalan yg LEBIH PENDEK dari tepat SATU kata
 * unik di `sources`. Kalau ambigu / tak ada bukti → teks dikembalikan apa adanya.
 * opts.complete=false → jangan pernah melengkapi kata (dipakai H1: "— Solusi Tepat" sisa
 * template menggantung lebih jelek daripada dibuang).
 */
export function fixCutText(text: unknown, max: number, sources: unknown[], opts: { complete?: boolean } = {}): string {
  const t = norm(text)
  // Toleransi 3 karakter: slice() lama memotong tepat `max` unit UTF-16; setelah spasi ganda
  // dirapikan panjangnya bisa < max.
  if (!t || Array.from(t).length < max - 3) return t
  const m = t.match(/([\p{L}\p{N}]+)$/u)
  if (!m) return t
  const last = m[0]
  if (Array.from(last).length < 2 || Array.from(last).length > 24) return t
  const lower = last.toLowerCase()
  const hits = new Set<string>()
  for (const src of sources) {
    for (const w of String(src ?? '').match(/[\p{L}\p{N}]{2,}/gu) ?? []) {
      if (w.length > lower.length && w.toLowerCase().startsWith(lower)) hits.add(w)
    }
  }
  if (hits.size === 0) return t
  const head = t.slice(0, t.length - last.length)
  if (opts.complete !== false && hits.size === 1) {
    const completed = head + [...hits][0]
    if (Array.from(completed).length <= max) return completed
  }
  return head.replace(TRAIL_RE, '').trim()
}

/** Judul utk <title>/SERP: nilai tersimpan dibersihkan dari potongan kata (bukti: nama produk
 *  + awalan template lama "Murah & Original" bila judul diawali "Jual {nama}"). Sisa template
 *  terpotong ("…selatan Mu") dibuang → "Jual {nama}". */
export function displayTitle(stored: unknown, name: unknown): string {
  const t = norm(stored)
  const n = norm(name)
  if (t.startsWith(`Jual ${n}`)) {
    const tail = t.slice(`Jual ${n}`.length)
    if (tail && Array.from(t).length >= MAX_TITLE - 3) return `Jual ${n}`
  }
  return fixCutText(t, MAX_TITLE, [n, 'Murah Original'])
}

/** H1 tampilan: sisa template "— Solusi Tepat…" yg terpotong dibuang (nama saja), kata lain
 *  terpotong dibuang (template tidak dilengkapi). */
export function displayH1(stored: unknown, name: unknown): string {
  const t = norm(stored)
  const n = norm(name)
  if (t.startsWith(n)) {
    const tail = t.slice(n.length)
    if (tail && Array.from(t).length >= MAX_H1 - 3) return Array.from(n).length <= MAX_H1 ? n : clipWords(n, MAX_H1)
  }
  return fixCutText(t, MAX_H1, [n, t.startsWith(n) ? 'Solusi Tepat Buat Kamu' : ''], { complete: false })
}

/**
 * Template judul (kata sama dgn generator lama: "Jual {nama} Murah & Original — {toko}").
 * Kalau template penuh tidak muat 60 karakter → "Jual {nama}" → nama saja → potong di batas kata,
 * supaya kata tidak pernah terputus dan nama produk utuh selama muat.
 */
export function buildSeoTitle(name: unknown, toko?: unknown): string {
  const n = norm(name)
  const tk = norm(toko) || 'SGM'
  const full = `Jual ${n} Murah & Original — ${tk} 🛒`
  if (Array.from(full).length <= MAX_TITLE) return full
  for (const cand of [`Jual ${n}`, n]) {
    if (cand && Array.from(cand).length <= MAX_TITLE) return cand
  }
  return clipWords(n, MAX_TITLE)
}

/** Judul lama hasil slice(0, 60) — dipakai utk mengenali nilai yg di-generate generator lama. */
export function legacySeoTitle(name: unknown, toko: unknown): string {
  return `Jual ${norm(name)} Murah & Original — ${norm(toko)} 🛒`.slice(0, MAX_TITLE)
}

/** H1: template lama "— Solusi Tepat Buat Kamu" dipakai hanya bila muat 70 karakter. */
export function buildSeoH1(name: unknown): string {
  const n = norm(name)
  const full = `${n} — Solusi Tepat Buat Kamu 🛡️`
  if (Array.from(full).length <= MAX_H1) return full
  return Array.from(n).length <= MAX_H1 ? n : clipWords(n, MAX_H1)
}

export function legacySeoH1(name: unknown): string {
  return `${norm(name)} — Solusi Tepat Buat Kamu 🛡️`.slice(0, MAX_H1)
}

/** Meta description: potong di batas kata 160 karakter (bukan slice mentah). */
export function buildSeoDescription(name: unknown, deskripsi: unknown, hargaStr?: string | null): string {
  const n = norm(name)
  // Deskripsi sumber dipotong di batas kata juga (dulu slice(0,100) → kata terakhir bisa terputus
  // tepat di tengah kalimat hasil).
  const descShort = clipWords(String(deskripsi ?? '').replace(/\s+/g, ' '), 100)
  const harga = hargaStr ? `Harga ramah mulai ${hargaStr}, ` : ''
  return clipWords(`${n} solusi tepat buat kamu — ${descShort ? descShort + '. ' : ''}${harga}stok ready & kirim cepat. Pesan sekarang 🚚💬`, MAX_DESC)
}

/** Field SEO yang diisi generator/fallback (nama field IklanProduk; Product memakai mapping sendiri). */
export type SeoTextField =
  | 'seoJudul' | 'seoDeskripsi' | 'seoKeywords' | 'seoH1' | 'seoH2' | 'seoH3'
  | 'iklanHooked' | 'floatingWaText' | 'closingIklan' | 'shareWaText'

/** Batas panjang tiap field (dipakai juga utk memangkas hasil AI). */
export const SEO_FIELD_LIMIT: Partial<Record<SeoTextField, number>> = {
  seoJudul: MAX_TITLE,
  seoDeskripsi: MAX_DESC,
  seoKeywords: MAX_KEYWORDS,
  seoH1: MAX_H1,
  seoH2: 50,
  seoH3: 45,
}

/** Daftar field valid (validasi body API ai-generate-seo). */
export const SEO_TEXT_FIELDS: readonly SeoTextField[] = [
  'seoJudul', 'seoDeskripsi', 'seoKeywords', 'seoH1', 'seoH2', 'seoH3',
  'iklanHooked', 'floatingWaText', 'closingIklan', 'shareWaText',
]

export interface SeoFallbackInput {
  namaProduk: unknown
  kategori?: unknown
  harga?: unknown // string harga sdh terformat ("Rp 1.500.000"); kosong = tampilkan tanpa harga
  cpToko?: unknown
  cpLokasi?: unknown
  deskripsi?: unknown
}

/**
 * Template fallback (dipakai bulk-enhance ×2 + ai-generate-seo — satu definisi, dulu 3 salinan).
 * Semua teks berbatas panjang dipotong di batas kata (pola kata sama dgn template lama).
 */
export function seoFallbackText(field: SeoTextField, o: SeoFallbackInput): string {
  const nama = norm(o.namaProduk)
  const toko = norm(o.cpToko) || 'SGM Store'
  const lokasi = norm(o.cpLokasi)
  const harga = norm(o.harga)
  const kat = norm(o.kategori) || 'produk'
  switch (field) {
    case 'seoJudul': return buildSeoTitle(nama, toko)
    case 'seoDeskripsi': return buildSeoDescription(nama, o.deskripsi, harga || null)
    case 'seoKeywords':
      return clipList(
        `${nama.toLowerCase()}, ${kat.toLowerCase()}, beli ${nama.toLowerCase()}, jual ${nama.toLowerCase()}, ${nama.toLowerCase()} murah, ${nama.toLowerCase()} original, harga ${nama.toLowerCase()}, ${nama.toLowerCase()} ${toko.toLowerCase()}${lokasi ? ', ' + lokasi.toLowerCase() : ''}, ${nama.toLowerCase()} terbaru, ${kat.toLowerCase()} terlengkap`,
        MAX_KEYWORDS,
      )
    case 'seoH1': return buildSeoH1(nama)
    case 'seoH2': return 'Kenapa Produk Ini Wajib Punya? ✅'
    case 'seoH3': return clipWords(`Keunggulan Beli di ${toko} 🚚`, SEO_FIELD_LIMIT.seoH3 ?? 45)
    case 'iklanHooked':
      return `🔥 PROMO SPESIAL HARI INI!\n${nama} — kualitas oke punya${harga ? `, harga ramah mulai ${harga}` : ''} 💰\nStok terbatas, jangan sampe kehabisan ya! Pesan sekarang 🚚💬`
    case 'floatingWaText':
      return `Halo ${toko}, saya mau tanya ${nama} masih ready gak ya? Harganya berapa? Terima kasih 🙏`
    case 'closingIklan':
      return `Jangan Sampe Kehabisan!\nStok terbatas${harga ? `, harga mulai ${harga}` : ''} — pesan sekarang lewat WhatsApp 🚀💬`
    case 'shareWaText':
      return `🔥 ${nama}\n${harga ? `💰 Harga ${harga}\n` : ''}Lihat & pesan sekarang ya 👉`
    default: return ''
  }
}

/**
 * Fallback DESKRIPSI PRODUK (isi halaman, bukan meta tag) — dipakai /api/ruangiklan/ai-generate-seo
 * saat field 'deskripsi' diminta tapi AI tidak tersedia. Paragraf natural, bukan meta pendek.
 */
export function productBodyFallback(o: SeoFallbackInput): string {
  const nama = norm(o.namaProduk)
  const toko = norm(o.cpToko) || 'SGM Store'
  const lokasi = norm(o.cpLokasi)
  const harga = norm(o.harga)
  const kat = norm(o.kategori) || 'produk'
  const detail = String(o.deskripsi ?? '').replace(/\s+/g, ' ').trim()
  const manfaat = detail
    ? clipWords(detail, 160)
    : `${kat} berkualitas dengan kondisi terjamin — cocok buat kebutuhan rumah, kantor, maupun bisnis`
  return (
    `${nama} siap dikirim dari ${toko}${lokasi ? ` (${lokasi})` : ''}. ` +
    `${kat} ini pilihan tepat buat kamu yang lagi nyari ${kat.toLowerCase()} yang nggak bikin kantong bolong${harga ? ` — harga mulai ${harga}` : ''}. ` +
    `${manfaat}. ` +
    `Pengiriman cepat & aman ke seluruh Indonesia, barang dicek dulu sebelum dikirim. ` +
    `Masih ragu atau mau tanya stok? Chat ${toko} sekarang — fast respon, langsung dijawab adminnya 🛒🚚💬`
  )
}

export function formatHargaIDR(price: unknown): string {
  const num = Number(price)
  return Number.isFinite(num) && num > 0
    ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num)
    : ''
}

/**
 * Blok "Keywords Terkait" di halaman: daftar keyword bisa 5000 entri (±150 KB). Google menyebut
 * daftar panjang keyword tanpa makna sebagai keyword stuffing (spam policy) → bila blok diaktifkan
 * admin, hanya sejumlah kecil keyword pertama yg ditampilkan & dikirim ke browser.
 */
export const MAX_VISIBLE_KEYWORDS = 24

/** N keyword pertama dari daftar koma (kosong → string kosong). */
export function headKeywordsList(text: unknown, max = MAX_VISIBLE_KEYWORDS): string {
  const parts = String(text ?? '').split(',').map(k => k.trim()).filter(Boolean)
  return parts.slice(0, max).join(', ')
}

/** Isi prop `seoKeywordsList` utk client: hanya bila blok tampil, selalu dipotong (hemat bandwidth). */
export function clientKeywordsList(list: unknown, visible: boolean | null | undefined): string | undefined {
  return visible ? (list ? headKeywordsList(list) : undefined) : undefined
}
