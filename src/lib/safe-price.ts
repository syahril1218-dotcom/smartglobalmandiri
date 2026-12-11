import { formatIDR } from './format'

/**
 * Product.price/originalPrice/priceMin/priceMax adalah Int (Postgres INT4, max 2,147,483,647
 * ~Rp 2,147 Miliar). Harga properti (CariRuang) & mobil mewah (OtoHub) sering melebihi ini →
 * Prisma crash "Unable to fit integer value into INT4". Ruang Iklan (IklanProduk.harga BigInt) aman.
 *
 * Fix (batch7): tanpa migrasi DB (Int→BigInt berisiko + butuh prisma db push). Harga > INT_MAX
 * disimpan sebagai STRING di priceLabel (formatIDR) + price=0. Display logic priceText() sudah
 * render priceLabel as-is → tampil PERSIS sama dgn harga normal formatIDR. Sorting by price untuk
 * item > 2,147M jadi price=0 (minor; admin bisa pakai priceLabel="Call for Price" alternatif).
 *
 * Spec: cover harga sampai Rp 10.000.000.000.000 (10 Triliun) untuk CariRuang + OtoHub (Product).
 * Ruang Iklan (IklanProduk.harga BigInt) sudah cover nilai berapa pun sejak awal.
 *
 * Prioritas: priceLabel (CALL/Tanyakan/Konsultasikan) > numeric price.
 *   - priceLabel set   → { price: 0, priceLabel, overflowed: false }
 *   - price > INT_MAX  → { price: 0, priceLabel: formatIDR(price), overflowed: true }
 *   - price valid      → { price, priceLabel: null, overflowed: false }
 *   - price negatif    → { price: 0, priceLabel: null, overflowed: false }
 */
const INT_MAX = 2147483647

export function safePrice(
  rawPrice: unknown,
  priceLabel?: string | null,
): { price: number; priceLabel: string | null; overflowed: boolean } {
  const label = priceLabel && String(priceLabel).trim() ? String(priceLabel).trim() : null
  if (label) return { price: 0, priceLabel: label, overflowed: false }

  const n = Number(String(rawPrice || 0).replace(/[^\d-]/g, '')) || 0
  if (n < 0) return { price: 0, priceLabel: null, overflowed: false }
  if (n > INT_MAX) return { price: 0, priceLabel: formatIDR(n), overflowed: true }
  return { price: n, priceLabel: null, overflowed: false }
}

/**
 * safeIntField — untuk originalPrice/priceMin/priceMax (Int column, no label field).
 *   - empty/null/undefined → null
 *   - > INT_MAX / negatif / invalid → null  (tidak simpan harga salah; admin pakai priceLabel)
 *   - valid → number (≤ INT_MAX)
 */
export function safeIntField(rawValue: unknown): number | null {
  if (rawValue === undefined || rawValue === null || rawValue === '') return null
  const n = Number(String(rawValue).replace(/[^\d-]/g, ''))
  if (isNaN(n) || n < 0) return null
  if (n > INT_MAX) return null
  return n
}
