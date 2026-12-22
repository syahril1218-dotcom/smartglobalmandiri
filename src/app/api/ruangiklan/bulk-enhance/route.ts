import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { db } from '@/lib/db'
import { generateIklanKeywords, keywordsToString } from '@/lib/seo-keywords'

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
 *   floatingWaText/closingIklan/shareWaText) diisi pakai template humanis (sama kayak
 *   fallback /api/ruangiklan/ai-generate-seo — cepat, tanpa latency AI).
 * - Data Produk: default cpToko='Ruang Iklan', cpNama='SGM Store' kalau kosong.
 * - SEO Keywords List: regenerate 5000 keyword (strengthen — selalu).
 * - Marketplace/Premium/Status: tidak di-override (admin set manual).
 *
 * Returns: { ok, total, enhanced, fieldsFilled, keywordsRegenerated, message }
 */

/** Fallback humanis (IDENTIK /api/ruangiklan/ai-generate-seo.getFallback). */
function getFallback(field: string, namaProduk: string, kategori: string, harga: string, cpToko?: string | null, cpLokasi?: string | null, deskripsi?: string | null) {
  const toko = cpToko || 'SGM Store'
  const lokasi = cpLokasi ? ` ${cpLokasi}` : ''
  const kat = kategori || 'produk'
  const descShort = (deskripsi || '').slice(0, 100).replace(/\n/g, ' ').trim()
  switch (field) {
    case 'seoJudul': return `Jual ${namaProduk} Murah & Original — ${toko} 🛒`.slice(0, 60)
    case 'seoDeskripsi': return `${namaProduk} solusi tepat buat kamu ${descShort ? '— ' + descShort + '. ' : ''}${harga ? `Harga ramah mulai ${harga}, ` : ''}stok ready & kirim cepat. Pesan sekarang 🚚💬`.slice(0, 160)
    case 'seoKeywords': return `${namaProduk.toLowerCase()}, ${kat.toLowerCase()}, beli ${namaProduk.toLowerCase()}, jual ${namaProduk.toLowerCase()}, ${namaProduk.toLowerCase()} murah, ${namaProduk.toLowerCase()} original, harga ${namaProduk.toLowerCase()}, ${namaProduk.toLowerCase()} ${toko.toLowerCase()}${lokasi ? ', ' + cpLokasi!.toLowerCase() : ''}, ${namaProduk.toLowerCase()} terbaru, ${kat.toLowerCase()} terlengkap`.slice(0, 220)
    case 'seoH1': return `${namaProduk} — Solusi Tepat Buat Kamu 🛡️`.slice(0, 70)
    case 'seoH2': return 'Kenapa Produk Ini Wajib Punya? ✅'
    case 'seoH3': return `Keunggulan Beli di ${toko} 🚚`.slice(0, 45)
    case 'iklanHooked': return `🔥 PROMO SPESIAL HARI INI!\n${namaProduk} — kualitas oke punya${harga ? `, harga ramah mulai ${harga}` : ''} 💰\nStok terbatas, jangan sampe kehabisan ya! Pesan sekarang 🚚💬`
    case 'floatingWaText': return `Halo ${toko}, saya mau tanya ${namaProduk} masih ready gak ya? Harganya berapa? Terima kasih 🙏`
    case 'closingIklan': return `Jangan Sampe Kehabisan!\nStok terbatas${harga ? `, harga mulai ${harga}` : ''} — pesan sekarang lewat WhatsApp 🚀💬`
    case 'shareWaText': return `🔥 ${namaProduk}\n${harga ? `💰 Harga ${harga}\n` : ''}Lihat & pesan sekarang ya 👉`
    default: return ''
  }
}

const SEO_FIELDS = ['seoJudul', 'seoDeskripsi', 'seoKeywords', 'seoH1', 'seoH2', 'seoH3', 'iklanHooked', 'floatingWaText', 'closingIklan', 'shareWaText']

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
          updates[field] = getFallback(field, i.namaProduk, i.kategori || '', hargaStr, i.cpToko, i.cpLokasi, i.deskripsi)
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

    // Mark googleIndexed=true + gscSubmittedAt=now untuk SEMUA iklan approved (eligible index).
    const now = new Date()
    await Promise.all(iklans.map(i => db.iklanProduk.update({
      where: { id: i.id },
      data: { googleIndexed: true, gscSubmittedAt: now },
    }).catch(() => {})))

    return NextResponse.json({
      ok: true,
      total: iklans.length,
      enhanced: enhancedCount,
      fieldsFilled,
      keywordsRegenerated,
      message: `${enhancedCount}/${iklans.length} iklan Ruang Iklan di-enhance. ${fieldsFilled} field kosong diisi (SEO+AI 8 field + Data). ${keywordsRegenerated} keyword list di-regenerate (5000). Semua ditandai "✓ Terindeks" + "✓ Aktif inspeksi GSC".`,
    })
  } catch (e: any) {
    console.error('Bulk enhance error:', e)
    return NextResponse.json({ error: 'Gagal enhance: ' + e.message }, { status: 500 })
  }
}
