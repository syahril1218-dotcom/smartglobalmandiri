import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { submitToIndexNow } from '@/lib/seo-indexnow'
import { detectGoogleIndex } from '@/lib/google-detect'
import { productPublicPath } from '@/lib/sub-sites'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * POST /api/seo/resubmit-products
 * Solusi khusus produk yang sulit muncul di Google (stiker mobil / telephone / rumah kayu, dll):
 *
 * 1. Ambil SEMUA produk aktif SEMUA WEBSITE (SGM utama /produk/* + sub-site /{siteId}/*).
 * 2. Cek status indeks via detectGoogleIndex (site: search) — ringan, best-effort.
 * 3. Yang BELUM terindeks → ping IndexNow per-URL (URL produk + sitemap) KESEMUA engine
 *    (agregator api.indexnow.org + Bing + Yandex langsung) — bukan sekadar sitemap-root.
 * 4. Simpan hasil cek ke googleIndexed supaya dashboard admin jujur (bukan asalan true).
 *
 * Dipanggil: tombol "Auto-Detect Semua Produk" / "Submit semua ke IndexNow" flow, atau manual.
 * Body opsional: { force: true } → ping SEMUA produk tanpa cek indeks (skip langkah 2).
 */
export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json().catch(() => ({}))
    const force = !!body?.force

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'
    // SEMUA WEBSITE: produk SGM utama + sub-site (cariruang/otohub/ruangiklan).
    // URL canonical per-site: SGM → /produk/{slug}, sub-site → /{siteId}/{slug}.
    // Fix: dulu hanya siteId=null → 9 produk cariruang + 6 otohub tidak pernah di-resubmit.
    const all = await db.product.findMany({
      where: { isActive: true },
      select: { id: true, name: true, slug: true, siteId: true },
    })
    const products = (all as any[]).map(p => ({
      id: p.id, name: p.name, slug: p.slug,
      url: siteUrl + productPublicPath(p),
    }))

    let indexed = 0, notIndexed = 0, unknown = 0, pinged = 0, pingFail = 0
    const notIndexedList: Array<{ name: string; url: string }> = []

    // Cek + ping batch 5 (jangan spam Google) + timeout pendek (6s) supaya total
    // durasi tetap di bawah maxDuration fungsi (fix "Unexpected token" non-JSON).
    const BATCH = 5
    for (let i = 0; i < products.length; i += BATCH) {
      const batch = products.slice(i, i + BATCH)
      await Promise.all(batch.map(async p => {
        let skipPing = false
        if (!force) {
          const det = await detectGoogleIndex(p.url, p.name, { timeoutMs: 6000, maxRankCheck: false }).catch(() => ({ indexed: null, rank: null }))
          if (det.indexed === true) { indexed++; skipPing = true }
          else if (det.indexed === false) { notIndexed++; notIndexedList.push({ name: p.name, url: p.url }) }
          else { unknown++; notIndexedList.push({ name: p.name, url: p.url }) }
        } else {
          notIndexedList.push({ name: p.name, url: p.url })
        }
        if (!skipPing) {
          // Ping SEMUA URL produk (per-URL) + sitemap — supaya engine meng-crawl halaman spesifik,
          // bukan hanya root. Ini beda dengan auto-inspect harian yang hanya ping root+sitemap.
          try {
            const r = await submitToIndexNow([p.url, `${siteUrl}/sitemap-produk.xml`], siteUrl)
            if (r.some(x => x.ok)) pinged++
            else pingFail++
          } catch { pingFail++ }
        }
        // Simpan status indeks jujur: terindeks (true) / belum (false). Force-mode: biarkan.
        if (!force) {
          await db.product.update({ where: { id: p.id }, data: { googleIndexed: skipPing } }).catch(() => {})
        }
      }))
    }

    // Breakdown per-site (transparan: semua website tercakup).
    const perSite: Record<string, number> = {}
    for (const p of products) {
      const siteKey = p.url.includes('/produk/') ? 'SGM' : (p.url.split('/')[3] || 'subsite')
      perSite[siteKey] = (perSite[siteKey] || 0) + 1
    }
    const perSiteLabel = Object.entries(perSite).map(([k, n]) => `${k} ${n}`).join(' · ')

    return NextResponse.json({
      ok: true,
      total: products.length,
      indexed, notIndexed, unknown,
      pinged, pingFail,
      perSite,
      notIndexedList: notIndexedList.slice(0, 20),
      message: `Cek ${products.length} produk SEMUA WEBSITE (${perSiteLabel}): ${indexed} terindeks, ${notIndexed} belum, ${unknown} tak dapat ditentukan. IndexNow per-URL: ${pinged} OK / ${pingFail} gagal.`,
    })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message }, { status: 500 })
  }
}
