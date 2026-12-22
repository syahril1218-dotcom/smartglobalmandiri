import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { submitToIndexNow, googleSitemapResult } from '@/lib/seo-indexnow'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * POST /api/seo/inspect-all
 * Force-submit SEMUA URL publik (produk + iklan + kartu nama + artikel + kategori +
 * halaman static) ke IndexNow (Bing/Yandex/Naver). Manual only (admin session).
 * IndexNow bisa membuat halaman ter-index di Bing dalam 8-24 jam. Google tidak ikut
 * IndexNow → discovery via sitemap (robots.txt), 1-7 hari.
 *
 * URL yang disubmit HARUS URL canonical/SSR (mis. /produk/[slug], /ruangiklan/[slug],
 * /card/[slug]) — bukan pola query-param lama (?view=product&slug=) yang tidak match
 * sitemap + bisa dianggap duplikat oleh search engine.
 *
 * Catatan: Google & Bing sitemap ping endpoint sudah deprecated (404/410) sejak 2023,
 * jadi tidak dipakai lagi. IndexNow adalah cara resmi pengganti untuk Bing/Yandex.
 * GSC "Request Indexing" manual terbatas ~10-12 URL/hari/properti — itu kerja Google,
 * bukan IndexNow; jadi submit massal di sini TIDAK terkena kuota GSC.
 */
export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'

    const [products, categories, iklan, articles, cards] = await Promise.all([
      db.product.findMany({ where: { isActive: true }, select: { slug: true, siteId: true } }),
      db.category.findMany({ where: { isActive: true }, select: { id: true } }),
      db.iklanProduk.findMany({ where: { status: 'approved' }, select: { slug: true } }),
      db.article.findMany({ where: { isPublished: true }, select: { slug: true } }),
      db.digitalCard.findMany({ where: { isActive: true }, select: { slug: true } }),
    ])

    // Landing sub-site (semua website harus terping — SGM + Ruang Iklan + CariRuang + OtoHub)
    const subSiteLandings = [
      `${siteUrl}/ruangiklan`,
      `${siteUrl}/cariruang`,
      `${siteUrl}/otohub`,
      `${siteUrl}/digital-card`,
      `${siteUrl}/ruangiklan/pasang-iklan`,
    ]

    const urlList: string[] = [siteUrl, `${siteUrl}/sitemap.xml`, ...subSiteLandings]
    // Produk SEMUA WEBSITE — canonical SSR URL per-site:
    // SGM utama → /produk/{slug}; sub-site → /{siteId}/{slug} (cariruang/otohub/ruangiklan).
    for (const p of products) {
      urlList.push(p.siteId ? `${siteUrl}/${p.siteId}/${p.slug}` : `${siteUrl}/produk/${p.slug}`)
    }
    // Iklan seller (approved)
    for (const it of iklan) {
      urlList.push(`${siteUrl}/ruangiklan/${it.slug}`)
    }
    // Kartu nama digital
    for (const c of cards) {
      urlList.push(`${siteUrl}/card/${c.slug}`)
    }
    // Artikel
    for (const a of articles) {
      urlList.push(`${siteUrl}/artikel/${a.slug}`)
    }
    // Kategori
    for (const c of categories) {
      urlList.push(`${siteUrl}/?category=${c.id}`)
    }

    // Submit ke IndexNow (aggregator + Bing + Yandex direct). Max 10.000 URL per request.
    const results = await submitToIndexNow(urlList, siteUrl)

    // Google: discovery via sitemap (tidak ada ping langsung sejak 2023)
    results.push(googleSitemapResult())

    const successCount = results.filter((r) => r.ok).length

    // Update tanggal inspeksi terakhir (sama dengan auto-inspect manual)
    await db.setting
      .upsert({
        where: { key: 'seo_last_inspection' },
        update: { value: new Date().toISOString() },
        create: { key: 'seo_last_inspection', value: new Date().toISOString() },
      })
      .catch(() => null)

    return NextResponse.json({
      ok: successCount > 0,
      submitted: urlList.length,
      breakdown: {
        produk: products.length,
        iklan: iklan.length,
        kartu: cards.length,
        artikel: articles.length,
        kategori: categories.length,
      },
      results,
      message:
        successCount > 0
          ? `✅ ${urlList.length} URLs SEMUA WEBSITE (produk ${products.length} · iklan ${iklan.length} · kartu ${cards.length} · artikel ${articles.length}) disubmit ke ${successCount} search engine!\n\nBing/Yandex index 8-24 jam. Google via sitemap (1-7 hari) — tidak perlu Request Indexing manual.`
          : '❌ Gagal submit. Pastikan file /sgm-seo-key.txt dapat diakses publik.',
    })
  } catch (e: any) {
    console.error('Inspect all error:', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
