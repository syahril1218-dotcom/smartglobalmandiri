/**
 * Share text builder per segmen — TEXT-BASED (bukan file image).
 *
 * Alasan: navigator.share({ files:[image] }) di WhatsApp sering DROP text
 * → recipient lihat HANYA gambar, tanpa detail/spec produk.
 *
 * Solusi: share TEXT lengkap (nama, harga, spec, deskripsi) + URL halaman.
 * WhatsApp auto-generate link preview (og:image = gambar produk, sudah diset
 * di metadata tiap halaman detail) → recipient lihat:
 *   text detail/spec + gambar preview + link klik-able. ✅
 *
 * Berlaku: produk SGM, ruang iklan (detail/promo/contoh).
 */

import { SITE_URL } from './wa-message'

function truncate(s: string | null | undefined, n: number): string {
  if (!s) return ''
  // Preserve newlines (multiline spec/desc), collapse spaces/tabs only
  const lines = s.split('\n').map(l => l.replace(/[ \t]+/g, ' ').trim()).filter(Boolean)
  const clean = lines.join('\n')
  if (clean.length <= n) return clean
  // Back up to last newline within n chars (avoid cutting mid-line)
  const cut = clean.slice(0, n)
  const nl = cut.lastIndexOf('\n')
  return (nl > 0 ? cut.slice(0, nl) : cut).trim() + '…'
}

function discPct(price: number | bigint, coret?: number | bigint | null): number {
  const p = Number(price)
  const c = coret != null ? Number(coret) : 0
  return c && c > p ? Math.round((1 - p / c) * 100) : 0
}

/** Share text Produk SGM (katalog sendiri) — nama, brand, tipe, harga, rating, stok, spec, deskripsi, link. */
export function shareProdukText(p: {
  name: string; slug: string; price: number | bigint; originalPrice?: number | bigint | null
  brand?: string | null; tipe?: string | null; rating: number; soldCount: number
  stock: number; location?: string | null; spesifikasi?: string | null
  description?: string | null; shortDesc?: string | null
}): string {
  const url = `${SITE_URL}/produk/${p.slug}`
  const priceNum = Number(p.price)
  const disc = discPct(priceNum, p.originalPrice)
  const priceStr = priceNum === 0 ? '📞 Call for Price' : `Rp ${priceNum.toLocaleString('id-ID')}`
  const L: string[] = [`🛍️ ${p.name}`]
  if (p.brand) L.push(`🏷️ Brand: ${p.brand}`)
  if (p.tipe) L.push(`📦 Tipe: ${p.tipe}`)
  L.push(`💰 Harga: ${priceStr}${disc ? ` (HEMAT ${disc}%!)` : ''}`)
  L.push(`⭐ Rating: ${p.rating}/5 | Terjual: ${p.soldCount}`)
  L.push(`📦 Stok: ${p.stock} unit`)
  if (p.location) L.push(`📍 Lokasi: ${p.location}`)
  if (p.spesifikasi) {
    L.push('', '📋 Spesifikasi:', truncate(p.spesifikasi, 400))
  }
  if (p.description || p.shortDesc) {
    L.push('', `📝 ${truncate(p.description || p.shortDesc, 250)}`)
  }
  L.push('', '🔗 Lihat gambar & detail lengkap:', url, '', '💬 Chat: https://wa.me/6282122154618')
  return L.join('\n')
}

/** Share text Ruang Iklan detail — nama, harga, toko, lokasi, kategori, stok, deskripsi, link. */
export function shareIklanText(item: {
  namaProduk: string; slug: string; harga: number | bigint; hargaCoret?: number | bigint | null
  kategori?: string; cpToko?: string | null; cpNama?: string; cpLokasi?: string | null
  stok?: number | null; deskripsi: string; seoH1?: string | null
}): string {
  const url = `${SITE_URL}/ruangiklan/${item.slug}`
  const hargaNum = Number(item.harga)
  const disc = discPct(hargaNum, item.hargaCoret)
  const priceStr = `Rp ${hargaNum.toLocaleString('id-ID')}`
  const L: string[] = [`🔥 ${item.seoH1 || item.namaProduk}`]
  L.push(`💰 Harga: ${priceStr}${disc ? ` (HEMAT ${disc}%!)` : ''}`)
  if (item.cpToko || item.cpNama) L.push(`🏪 Toko: ${item.cpToko || item.cpNama}`)
  if (item.cpLokasi) L.push(`📍 Lokasi: ${item.cpLokasi}`)
  if (item.kategori) L.push(`🏷️ Kategori: ${item.kategori}`)
  if (item.stok) L.push(`📦 Stok: ${item.stok} unit`)
  L.push('', `📝 ${truncate(item.deskripsi, 300)}`)
  L.push('', '🔗 Lihat gambar & detail lengkap:', url)
  return L.join('\n')
}

/** Share text Ruang Iklan PROMO — nama, harga, toko, lokasi, deskripsi, link promo. */
export function sharePromoText(item: {
  namaProduk: string; slug: string; harga: number | bigint; hargaCoret?: number | bigint | null
  cpToko?: string | null; cpNama?: string; cpLokasi?: string | null
  deskripsi: string; seoH1?: string | null
}): string {
  const url = `${SITE_URL}/ruangiklan/promo/${item.slug}`
  const hargaNum = Number(item.harga)
  const disc = discPct(hargaNum, item.hargaCoret)
  const priceStr = `Rp ${hargaNum.toLocaleString('id-ID')}`
  const L: string[] = [`🔥 ${item.seoH1 || item.namaProduk}`]
  L.push(`💰 Harga: ${priceStr}${disc ? ` (HEMAT ${disc}%!)` : ''}`)
  if (item.cpToko || item.cpNama) L.push(`🏪 Toko: ${item.cpToko || item.cpNama}`)
  if (item.cpLokasi) L.push(`📍 Lokasi: ${item.cpLokasi}`)
  L.push('', `📝 ${truncate(item.deskripsi, 250)}`)
  L.push('', '🔗 Lihat gambar & promo lengkap:', url)
  L.push('', '— Promo via Ruang Iklan SGM Store')
  return L.join('\n')
}

/** Share text contoh produk Ruang Iklan — nama, harga, toko, lokasi, kategori, link. */
export function shareContohText(p: {
  name: string; slug: string; price: number | bigint; originalPrice?: number | bigint | null
  toko: string; lokasi: string; catLabel?: string
}): string {
  const url = `${SITE_URL}/ruangiklan/contoh/${p.slug}`
  const priceNum = Number(p.price)
  const disc = discPct(priceNum, p.originalPrice)
  const L: string[] = [`🛍️ ${p.name}`]
  L.push(`💰 Harga: Rp ${priceNum.toLocaleString('id-ID')}${disc ? ` (HEMAT ${disc}%!)` : ''}`)
  L.push(`🏪 Toko: ${p.toko}`)
  L.push(`📍 Lokasi: ${p.lokasi}`)
  if (p.catLabel) L.push(`🏷️ Kategori: ${p.catLabel}`)
  L.push('', '🔗 Lihat gambar & detail lengkap:', url)
  return L.join('\n')
}
