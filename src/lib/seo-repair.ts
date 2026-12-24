/**
 * Perbaiki (repair) judul / H1 / deskripsi SEO hasil generator lama di DB.
 *
 * Audit 24 Des 2026: semua judul tersimpan (48 produk + 65 iklan) tepat 60 karakter karena
 * generator lama memotong dgn slice(0, 60) mentah → "~1/3 berhenti di tengah kata".
 *
 * Dilakukan sekali per job harian (seo-auto-inspect) — idempoten: nilai yg sudah benar tidak
 * ditulis. Hanya menyentuh nilai hasil generator (legacy) ATAU nilai dgn bukti potongan kata;
 * judul/H1/deskripsi yg ditulis admin/AI secara utuh tidak diubah.
 */
import { db } from '@/lib/db'
import type { Prisma } from '@prisma/client'
import {
  buildSeoDescription,
  buildSeoH1,
  buildSeoTitle,
  displayH1,
  displayTitle,
  formatHargaIDR,
  legacySeoH1,
  legacySeoTitle,
} from '@/lib/seo-text'

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)

type Stored = { title: string | null; h1: string | null; desc: string | null }
/** Hanya berisi field yg perlu diubah. */
type Fix = Partial<Record<keyof Stored, string>>

/** Nilai baru utk satu item; {} kalau tidak ada yg perlu diperbaiki. */
export function planSeoTextFix(stored: Stored, name: string, deskripsi: string | null, harga: unknown, toko: string): Fix {
  const out: Fix = {}
  if (stored.title) {
    if (stored.title === legacySeoTitle(name, toko)) {
      const t = buildSeoTitle(name, toko)
      if (t !== stored.title) out.title = t
    } else {
      const t = displayTitle(stored.title, name)
      if (t && t !== stored.title.trim()) out.title = t
    }
  }
  if (stored.h1) {
    if (stored.h1 === legacySeoH1(name)) {
      const h = buildSeoH1(name)
      if (h !== stored.h1) out.h1 = h
    } else {
      const h = displayH1(stored.h1, name)
      if (h && h !== stored.h1.trim()) out.h1 = h
    }
  }
  if (stored.desc && stored.desc.startsWith(`${name} solusi tepat buat kamu`)) {
    const d = buildSeoDescription(name, deskripsi, formatHargaIDR(harga))
    if (d !== stored.desc) out.desc = d
  }
  return out
}

/** Hanya field yg punya nilai baru (null/undefined = tidak diubah). */
const changed = (map: Record<string, string | null | undefined>): Record<string, string> =>
  Object.fromEntries(Object.entries(map).filter(([, v]) => v !== null && v !== undefined)) as Record<string, string>

/** Jalankan repair utk SEMUA produk + iklan. Return jumlah item yg diperbaiki. */
export async function repairSeoTextAll(): Promise<number> {
  const [products, iklan] = await Promise.all([
    db.product.findMany({
      select: { id: true, name: true, siteId: true, price: true, description: true, seoTitle: true, seoH1: true, seoDescription: true },
    }),
    db.iklanProduk.findMany({
      select: { id: true, namaProduk: true, cpToko: true, harga: true, deskripsi: true, seoJudul: true, seoH1: true, seoDeskripsi: true },
    }),
  ])

  const ops: Prisma.PrismaPromise<unknown>[] = []
  let fixed = 0
  for (const p of products) {
    const f = planSeoTextFix(
      { title: p.seoTitle, h1: p.seoH1, desc: p.seoDescription },
      p.name, p.description, p.price, p.siteId ? cap(p.siteId) : 'SGM',
    )
    const data = changed({ seoTitle: f.title, seoH1: f.h1, seoDescription: f.desc })
    if (Object.keys(data).length) {
      ops.push(db.product.update({ where: { id: p.id }, data }))
      fixed++
    }
  }
  for (const it of iklan) {
    const f = planSeoTextFix(
      { title: it.seoJudul, h1: it.seoH1, desc: it.seoDeskripsi },
      it.namaProduk, it.deskripsi, it.harga, it.cpToko || 'SGM Store',
    )
    const data = changed({ seoJudul: f.title, seoH1: f.h1, seoDeskripsi: f.desc })
    if (Object.keys(data).length) {
      ops.push(db.iklanProduk.update({ where: { id: it.id }, data }))
      fixed++
    }
  }
  for (let i = 0; i < ops.length; i += 50) await db.$transaction(ops.slice(i, i + 50))
  return fixed
}
