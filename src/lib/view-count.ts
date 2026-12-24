/**
 * Naikkan counter (viewCount, klikWaCount, ...) TANPA mengubah `updatedAt`.
 *
 * Sebelumnya tiap halaman dilihat memakai db.product.update({ viewCount: { increment: 1 } })
 * → Prisma ikut menulis `updatedAt` → sitemap `lastmod` (yang diambil dari updatedAt) maju tiap
 * hari tanpa perubahan isi. Bukti live 24 Des 2026: 2x buka halaman produk → updatedAt berubah
 * dari 01:05 ke 02:22 UTC. Google mengabaikan lastmod yang tidak konsisten dengan isi halaman,
 * jadi halaman yang benar-benar berubah jadi lebih lambat di-crawl ulang.
 *
 * Pakai SQL mentah (hanya kolom counter). Tabel & kolom HARUS ada di daftar tetap di bawah dan id
 * dikirim sebagai parameter — bukan input pengguna.
 */
import { db } from '@/lib/db'

const COLUMNS: Record<string, readonly string[]> = {
  Product: ['viewCount'],
  IklanProduk: ['viewCount', 'klikWaCount', 'klikProdukCount', 'shareCount'],
  DigitalCard: ['viewCount'],
  Article: ['viewCount'],
}

export type ViewTable = keyof typeof COLUMNS

/** Throw bila tabel/kolom bukan anggota daftar tetap (dipakai sebelum menyusun SQL). */
function assertWhitelisted(table: string, column: string): void {
  if (!Object.prototype.hasOwnProperty.call(COLUMNS, table)) {
    throw new Error(`view-count: tabel tidak diizinkan (${table})`)
  }
  if (!COLUMNS[table].includes(column)) {
    throw new Error(`view-count: kolom tidak diizinkan (${table}.${column})`)
  }
}

/** Naikkan 1 kolom counter milik 1 baris. Mengembalikan jumlah baris yang berubah. */
export function bumpCounter(table: ViewTable, column: string, id: string): Promise<number> {
  assertWhitelisted(table, column)
  return db.$executeRawUnsafe(
    `UPDATE "${table}" SET "${column}" = "${column}" + 1 WHERE "id" = $1`,
    id,
  )
}

/** Naikkan viewCount +1 tanpa mengubah updatedAt. */
export function bumpViewCount(table: ViewTable, id: string): Promise<number> {
  return bumpCounter(table, 'viewCount', id)
}

/** Versi fire-and-forget utk page/route publik (gagal tidak mengganggu respons). */
export function bumpCounterSafe(table: ViewTable, column: string, id: string): void {
  bumpCounter(table, column, id).catch(() => {})
}

/** Versi fire-and-forget untuk viewCount. */
export function bumpViewCountSafe(table: ViewTable, id: string): void {
  bumpViewCount(table, id).catch(() => {})
}
