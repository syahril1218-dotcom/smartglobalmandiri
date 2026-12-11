/**
 * Product.price/originalPrice/priceMin/priceMax adalah BigInt (migrated dari Int di batch8).
 *
 * Root cause: Int (Postgres INT4) max = 2,147,483,647 (~Rp 2,147 Miliar). Harga properti
 * (CariRuang) & mobil mewah (OtoHub) sering melebihi ini → Prisma crash "Unable to fit
 * integer value into INT4". Ruang Iklan (IklanProduk.harga) sudah BigInt sejak awal.
 *
 * Fix (batch8): BigInt menampung sampai 9.2×10^18 (jauh di atas Rp 10 Triliun). Serialisasi
 * diatur global di db.ts (BigInt.prototype.toJSON → Number kalau ≤ 2^53, else string).
 * Karena Rp 10 Triliun (10^13) < 2^53 (9×10^15), semua harga di range user tetap Number
 * di JSON → display/sorting/price===0 check kompatibel tanpa perubahan frontend.
 *
 * Spec: cover harga sampai Rp 10.000.000.000.000 (10 Triliun) untuk CariRuang + OtoHub
 * (Product). DB migration Int→BigInt data-safe (wajib jalankan `prisma db push` — Vercel
 * tidak auto-migrate; buildCommand hanya db:generate).
 *
 * Prioritas: priceLabel (CALL/Tanyakan/Konsultasikan) > numeric price.
 *   - priceLabel set → { price: 0n, priceLabel }
 *   - price valid    → { price: BigInt, priceLabel: null }
 *   - price negatif  → { price: 0n, priceLabel: null }
 */
export function safePrice(
  rawPrice: unknown,
  priceLabel?: string | null,
): { price: bigint; priceLabel: string | null } {
  const label = priceLabel && String(priceLabel).trim() ? String(priceLabel).trim() : null
  if (label) return { price: BigInt(0), priceLabel: label }

  const cleaned = String(rawPrice || 0).replace(/[^\d-]/g, '') || '0'
  const n = BigInt(cleaned)
  if (n < BigInt(0)) return { price: BigInt(0), priceLabel: null }
  return { price: n, priceLabel: null }
}

/**
 * safeBigIntField — untuk originalPrice/priceMin/priceMax (BigInt column).
 *   - empty/null/undefined → null
 *   - negatif/invalid      → null
 *   - valid                → BigInt (exact, no precision loss)
 */
export function safeBigIntField(rawValue: unknown): bigint | null {
  if (rawValue === undefined || rawValue === null || rawValue === '') return null
  const cleaned = String(rawValue).replace(/[^\d-]/g, '')
  if (!cleaned || cleaned === '-') return null
  try {
    const n = BigInt(cleaned)
    if (n < BigInt(0)) return null
    return n
  } catch {
    return null
  }
}
