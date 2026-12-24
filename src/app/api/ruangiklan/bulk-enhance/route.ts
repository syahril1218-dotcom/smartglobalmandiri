import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { db } from '@/lib/db'
import { generateIklanKeywords, keywordsToString } from '@/lib/seo-keywords'
import { seoFallbackText, type SeoTextField } from '@/lib/seo-text'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * POST /api/ruangiklan/bulk-enhance
 *
 * Dipanggil tombol "Submit semua ke IndexNow" (selain ping index, juga revise inputan).
 * Loop SEMUA iklan approved, isi field kosong di 5 tab (Data/SEO+AI/Marketplace/Premium/Status)
 * + regenerate seoKeywordsList (engine 5000 + judul) supaya lebih kuat.
 *
 * - SEO + AI: field kosong (seoJudul/seoDeskripsi/seoKeywords/seoH1/H2/H3/iklanHooked/
 *   floatingWaText/closingIklan/shareWaText) diisi pakai template humanis (seoFallbackText — sama
 *   kayak fallback /api/ruangiklan/ai-generate-seo — cepat, tanpa latency AI; dipotong di batas kata).
 * - Data Produk: default cpToko='Ruang Iklan', cpNama='SGM Store' kalau kosong.
 * - SEO Keywords List: regenerate 5000 keyword (strengthen — selalu).
 * - Marketplace/Premium/Status: tidak di-override (admin set manual).
 *
 * Status "Terindeks Google" TIDAK diubah di sini (ping mesin pencari ≠ bukti Google telah
 * mengindeks). Status itu hanya berubah lewat cek nyata (inspeksi harian / tombol cek) atau
 * penandaan manual admin.
 *
 * Returns: { ok, total, enhanced, fieldsFilled, keywordsRegenerated, message }
 */

const SEO_FIELDS: SeoTextField[] = ['seoJudul', 'seoDeskripsi', 'seoKeywords', 'seoH1', 'seoH2', 'seoH3', 'iklanHooked', 'floatingWaText', 'closingIklan', 'shareWaText']

export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const iklans = await db.iklanProduk.findMany({ where: { status: 'approved' } })
    let enhancedCount = 0
    let fieldsFilled = 0
    let keywordsRegenerated = 0

    for (const i of iklans) {
      const hargaStr = i.harga ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(Number(i.harga)) : ''
      const updates: any = {}
      let touched = false

      // === Tab "SEO + AI": isi field kosong dgn template humanis ===
      for (const field of SEO_FIELDS) {
        const cur = (i as any)[field]
        if (!cur || !String(cur).trim()) {
          updates[field] = seoFallbackText(field, {
            namaProduk: i.namaProduk, kategori: i.kategori, harga: hargaStr, cpToko: i.cpToko, cpLokasi: i.cpLokasi, deskripsi: i.deskripsi,
          })
          fieldsFilled++
          touched = true
        }
      }

      // === Tab "Data Produk": default CP kalau kosong ===
      if (!i.cpToko || !String(i.cpToko).trim()) { updates.cpToko = 'Ruang Iklan'; touched = true }
      if (!i.cpNama || !String(i.cpNama).trim()) { updates.cpNama = 'SGM Store'; touched = true }

      // === Tab "SEO + AI": regenerate seoKeywordsList (engine 5000 + judul) — strengthen, selalu ===
      const effectiveToko = updates.cpToko || i.cpToko
      const effectiveJudul = updates.seoJudul || i.seoJudul
      const newKw = generateIklanKeywords({
        namaProduk: i.namaProduk, kategori: i.kategori, cpToko: effectiveToko, cpLokasi: i.cpLokasi, judul: effectiveJudul,
      })
      updates.seoKeywordsList = keywordsToString(newKw)
      keywordsRegenerated++
      touched = true

      if (touched) {
        await db.iklanProduk.update({ where: { id: i.id }, data: updates })
        enhancedCount++
      }
    }

    // TIDAK menandai googleIndexed/gscSubmittedAt (lihat komentar header): ping ≠ bukti indeks Google.

    return NextResponse.json({
      ok: true,
      total: iklans.length,
      enhanced: enhancedCount,
      fieldsFilled,
      keywordsRegenerated,
      message: `${enhancedCount}/${iklans.length} iklan Ruang Iklan di-enhance. ${fieldsFilled} field kosong diisi (SEO+AI + Data). ${keywordsRegenerated} keyword list di-regenerate. Catatan: status indeks Google berubah hanya setelah cek nyata (inspeksi harian / tombol cek), bukan karena submit ke mesin pencari.`,
    })
  } catch (e: any) {
    console.error('Bulk enhance error:', e)
    return NextResponse.json({ error: 'Gagal enhance: ' + e.message }, { status: 500 })
  }
}
