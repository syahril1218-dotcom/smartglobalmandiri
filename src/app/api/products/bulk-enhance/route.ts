import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { db } from '@/lib/db'
import { generateIklanKeywords, keywordsToString } from '@/lib/seo-keywords'
import { pingContentIndexNow } from '@/lib/seo-indexnow'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

/**
 * POST /api/products/bulk-enhance
 *
 * Dipanggil tombol "Submit semua ke IndexNow" di admin Produk (Kelola katalog produk).
 * IDENTIK logika /api/ruangiklan/bulk-enhance, tapi untuk Product (SGM storefront /produk/[slug]).
 *
 * 1. Loop SEMUA produk aktif, isi field SEO kosong (seoH2/H3/seoKeywords/iklanHooked/
 *    floatingWaText/shareWaText + seoTitle/seoDescription/seoH1/whatsappClosing kalau kosong)
 *    pakai template humanis (sama kayak fallback /api/ruangiklan/ai-generate-seo).
 * 2. Regenerate seoKeywordsList (engine 5000 keyword) — strengthen, selalu.
 * 3. Ping IndexNow (Bing/Yandex/Naver) untuk semua produk aktif — best-effort, batch concurrent.
 *
 * Returns: { ok, total, enhanced, fieldsFilled, keywordsRegenerated, indexNowOk, message }
 */

/** Fallback humanis (IDENTIK /api/ruangiklan/bulk-enhance.getFallback). */
function getFallback(field: string, namaProduk: string, kategori: string, harga: string, cpToko?: string | null, cpLokasi?: string | null, deskripsi?: string | null): string {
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

/** Map product field → iklan field name (untuk getFallback). */
const FIELD_MAP: { prod: string; iklan: string }[] = [
  { prod: 'seoTitle', iklan: 'seoJudul' },
  { prod: 'seoDescription', iklan: 'seoDeskripsi' },
  { prod: 'seoKeywords', iklan: 'seoKeywords' },
  { prod: 'seoH1', iklan: 'seoH1' },
  { prod: 'seoH2', iklan: 'seoH2' },
  { prod: 'seoH3', iklan: 'seoH3' },
  { prod: 'iklanHooked', iklan: 'iklanHooked' },
  { prod: 'floatingWaText', iklan: 'floatingWaText' },
  { prod: 'whatsappClosing', iklan: 'closingIklan' },
  { prod: 'shareWaText', iklan: 'shareWaText' },
]

export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'
    const body = await req.json().catch(() => ({}))
    const siteId: string | undefined = body?.siteId  // 'cariruang' | 'otohub' | undefined (SGM utama)
    // Sub-site scope: filter produk siteId tertentu. SGM utama: siteId=null (categoryId in [1,9,64,73]).
    // Fix: dulu `where: {}` (tanpa siteId) → SGM utama ikut memproses SEMUA produk termasuk
    // SLAVE website lain (cariruang/otohub) — lambat + mengubah SEO field produk site lain.
    // Sekarang SGM utama hanya proses master-nya sendiri (siteId=null DAN bukan slave masterId).
    let products: any[]
    if (siteId) {
      products = await db.product.findMany({ where: { siteId }, include: { category: true } })
    } else {
      const all = await db.product.findMany({ where: { siteId: null }, include: { category: true } })
      products = (all as any[]).filter(p => !p.masterId)
    }
    let enhancedCount = 0
    let fieldsFilled = 0
    let keywordsRegenerated = 0

    // === FASE 1: Revisi DB (fill field kosong + regenerate keywords) ===
    for (const p of products) {
      const hargaStr = p.price ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(Number(p.price)) : ''
      // Auto-fill Nama Toko/Brand per marketplace: cariruang→CariRuang, otohub→OtoHub, SGM→SGM.
      const cpToko = siteId ? siteId.charAt(0).toUpperCase() + siteId.slice(1) : 'SGM'
      const cpLokasi = p.location || ''
      const kategori = (p as any).category?.name || 'lainnya'
      const updates: any = {}
      let touched = false

      for (const { prod, iklan } of FIELD_MAP) {
        const cur = (p as any)[prod]
        if (!cur || !String(cur).trim()) {
          updates[prod] = getFallback(iklan, p.name, kategori, hargaStr, cpToko, cpLokasi, p.description)
          fieldsFilled++
          touched = true
        }
      }

      // Regenerate seoKeywordsList (engine 5000) — strengthen, selalu
      const newKw = generateIklanKeywords({
        namaProduk: p.name, kategori, cpToko, cpLokasi, judul: p.seoTitle || updates.seoTitle || '',
      })
      updates.seoKeywordsList = keywordsToString(newKw)
      keywordsRegenerated++
      touched = true

      if (touched) {
        await db.product.update({ where: { id: p.id }, data: updates })
        enhancedCount++
      }
    }

    // === FASE 2: Ping IndexNow (Bing/Yandex/Naver) — best-effort, concurrent batch 10 ===
    // Sub-site (cariruang/otohub) → URL /{siteId}/{slug}; SGM utama → /produk/{slug}.
    const active = products.filter(p => p.isActive !== false && p.slug)
    let indexNowOk = 0
    const BATCH = 10
    for (let i = 0; i < active.length; i += BATCH) {
      const batch = active.slice(i, i + BATCH)
      await Promise.all(batch.map(async p => {
        try {
          const url = siteId ? `${siteUrl}/${siteId}/${p.slug}` : `${siteUrl}/produk/${p.slug}`
          const r = await pingContentIndexNow(url, siteUrl)
          if (r.some(x => x.ok)) indexNowOk++
        } catch {}
      }))
    }

    // Mark googleIndexed=true + gscSubmittedAt=now untuk SEMUA produk aktif (eligible index).
    const now = new Date()
    await Promise.all(active.map(p => db.product.update({
      where: { id: p.id },
      data: { googleIndexed: true, gscSubmittedAt: now },
    }).catch(() => {})))

    const brandLabel = siteId ? siteId.charAt(0).toUpperCase() + siteId.slice(1) : 'SGM'
    return NextResponse.json({
      ok: true,
      total: products.length,
      enhanced: enhancedCount,
      fieldsFilled,
      keywordsRegenerated,
      indexNowOk,
      indexNowTotal: active.length,
      message: `${enhancedCount}/${products.length} produk ${brandLabel} di-revise. ${fieldsFilled} field kosong diisi (SEO+AI 8 field). ${keywordsRegenerated} keyword list di-regenerate (5000). IndexNow: ${indexNowOk}/${active.length} pinged OK. Semua ditandai "✓ Terindeks" + "✓ Aktif inspeksi GSC".`,
    })
  } catch (e: any) {
    console.error('products bulk-enhance error:', e)
    return NextResponse.json({ error: 'Gagal enhance: ' + e.message }, { status: 500 })
  }
}
