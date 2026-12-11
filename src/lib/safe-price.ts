import { formatIDR } from './format'

const INT_MAX = 2147483647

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
 * Safety net (createProductSafe/updateProductSafe): SEBELUM user jalankan `prisma db push`,
 * DB masih Int4. Submit harga > INT_MAX → Prisma error "Unable to fit into INT4" →
 * auto-fallback ke priceLabel string (formatIDR) + price=0 (sama dgn batch7, no crash).
 * SETELAH db push (BigInt column) → numeric sukses, sorting by price jalan untuk item mahal.
 *
 * Prioritas: priceLabel (CALL/Tanyakan/Konsultasikan) > numeric price.
 *   - priceLabel set → { price: BigInt(0), priceLabel, overflowed: false, fallbackLabel: null }
 *   - price > INT_MAX → { price: BigInt(n), priceLabel: null, overflowed: true, fallbackLabel: formatIDR(n) }
 *   - price valid    → { price: BigInt(n), priceLabel: null, overflowed: false, fallbackLabel: null }
 *   - price negatif  → { price: BigInt(0), priceLabel: null, overflowed: false, fallbackLabel: null }
 */
export function safePrice(
  rawPrice: unknown,
  priceLabel?: string | null,
): { price: bigint; priceLabel: string | null; overflowed: boolean; fallbackLabel: string | null } {
  const label = priceLabel && String(priceLabel).trim() ? String(priceLabel).trim() : null
  if (label) return { price: BigInt(0), priceLabel: label, overflowed: false, fallbackLabel: null }

  const cleaned = String(rawPrice || 0).replace(/[^\d-]/g, '') || '0'
  const n = BigInt(cleaned)
  if (n < BigInt(0)) return { price: BigInt(0), priceLabel: null, overflowed: false, fallbackLabel: null }
  if (n > BigInt(INT_MAX)) {
    return { price: n, priceLabel: null, overflowed: true, fallbackLabel: formatIDR(Number(n)) }
  }
  return { price: n, priceLabel: null, overflowed: false, fallbackLabel: null }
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

/**
 * Safety net untuk db.product.create — kalau DB belum dimigrate (Int4 column) + price > INT_MAX,
 * Prisma throw error "Unable to fit into INT4" → retry pakai priceLabel string (formatIDR) + price=0.
 * Setelah `prisma db push` (BigInt column) → numeric sukses, sorting by price jalan.
 *
 * @param db        Prisma client
 * @param createArgs  { data: {...}, include?: {...} } — same shape as db.product.create arg
 * @param safe      safePrice() result (overflowed + fallbackLabel)
 */
export async function createProductSafe(
  db: any,
  createArgs: { data: Record<string, any>; include?: Record<string, any> },
  safe: { overflowed: boolean; fallbackLabel: string | null },
): Promise<any> {
  try {
    return await db.product.create(createArgs)
  } catch (e: any) {
    if (safe.overflowed && /INT4|Unable to fit/i.test(String(e?.message ?? e))) {
      return await db.product.create({
        ...createArgs,
        data: { ...createArgs.data, price: BigInt(0), priceLabel: safe.fallbackLabel },
      })
    }
    throw e
  }
}

/**
 * Safety net untuk db.product.update — same pattern as createProductSafe.
 */
export async function updateProductSafe(
  db: any,
  id: string,
  data: Record<string, any>,
  safe: { overflowed: boolean; fallbackLabel: string | null },
): Promise<any> {
  try {
    return await db.product.update({ where: { id }, data, include: { category: true } })
  } catch (e: any) {
    if (safe.overflowed && /INT4|Unable to fit/i.test(String(e?.message ?? e))) {
      return await db.product.update({
        where: { id },
        data: { ...data, price: BigInt(0), priceLabel: safe.fallbackLabel },
        include: { category: true },
      })
    }
    throw e
  }
}
