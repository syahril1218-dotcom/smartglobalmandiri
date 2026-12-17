import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { db } from '@/lib/db'
import { pingContentIndexNow, submitToIndexNow } from '@/lib/seo-indexnow'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const SITE_BASE = 'https://smartglobalmandiri.com'

/**
 * Cek apakah URL sudah diindeks Google dengan fetch site: search.
 * Fetch ke Google search dengan User-Agent realistis, parse HTML untuk deteksi index.
 * Returns: { indexed: boolean | null, rank: number | null }
 *  - indexed null = tidak bisa ditentukan (Google block / captcha)
 */
async function detectGoogleIndex(productUrl: string, query: string): Promise<{ indexed: boolean | null; rank: number | null }> {
  try {
    // 1. Cek via site: operator — apakah URL terindeks
    const siteSearchUrl = `https://www.google.com/search?q=${encodeURIComponent('site:' + productUrl)}&num=5`
    const siteRes = await fetch(siteSearchUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8',
      },
      signal: AbortSignal.timeout(12000),
    })
    const siteHtml = await siteRes.text()
    const notIndexed = /did not match any documents|tidak cocok dengan|tidak ditemukan hasil|no results found|did not match/i.test(siteHtml)
    const hasResult = siteHtml.includes(productUrl) || /About [\d.,]+ results|Sekitar [\d.,]+ hasil| hasil/i.test(siteHtml)
    const indexed = notIndexed ? false : (hasResult ? true : null)

    // 2. Jika terindeks, coba deteksi rank untuk query produk
    let rank: number | null = null
    if (indexed !== false) {
      try {
        const qRes = await fetch(`https://www.google.com/search?q=${encodeURIComponent(query)}&num=30`, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8',
          },
          signal: AbortSignal.timeout(12000),
        })
        const qHtml = await qRes.text()
        const idx = qHtml.indexOf(productUrl)
        if (idx >= 0) {
          const before = qHtml.slice(0, idx)
          const blockCount = (before.match(/<div class="[^"]*(?:rc|g)"|<h3/g) || []).length
          rank = blockCount > 0 ? Math.min(blockCount, 30) : null
        }
      } catch { /* rank detection optional */ }
    }

    return { indexed, rank }
  } catch {
    return { indexed: null, rank: null }
  }
}

/**
 * Resolve item by id — bisa IklanProduk (iklan seller, URL /ruangiklan/[slug]) ATAU
 * Product (SGM katalog, URL /produk/[slug]). Dipakai supaya Rank/Auto-Detect/Copy Link
 * + RankTrackerModal jalan untuk SGM tanpa perbedaan dgn iklan seller.
 * Return null jika id tidak ditemukan di kedua model.
 */
async function resolveTrackable(id: string) {
  const iklan = await db.iklanProduk.findUnique({
    where: { id },
    select: { id: true, slug: true, namaProduk: true, seoJudul: true, gambarUrl: true, seoH1: true },
  })
  if (iklan) {
    return {
      kind: 'iklan' as const,
      id: iklan.id,
      slug: iklan.slug,
      namaProduk: iklan.namaProduk,
      query: iklan.seoJudul || iklan.namaProduk,
      productUrl: `${SITE_BASE}/ruangiklan/${iklan.slug}`,
    }
  }
  const prod = await db.product.findUnique({
    where: { id },
    select: { id: true, slug: true, name: true, seoTitle: true, seoH1: true, imageUrl: true, siteId: true },
  })
  if (prod) {
    // Sub-site product (siteId=cariruang/otohub) → URL /{siteId}/{slug}; SGM utama → /produk/{slug}.
    const prodUrl = prod.siteId ? `${SITE_BASE}/${prod.siteId}/${prod.slug}` : `${SITE_BASE}/produk/${prod.slug}`
    return {
      kind: 'sgm' as const,
      id: prod.id,
      slug: prod.slug,
      namaProduk: prod.name,
      query: prod.seoTitle || prod.seoH1 || prod.name,
      productUrl: prodUrl,
    }
  }
  return null
}

/** Update rank fields di model yg sesuai (iklan atau sgm). */
async function updateRank(kind: 'iklan' | 'sgm', id: string, data: any) {
  if (kind === 'iklan') await db.iklanProduk.update({ where: { id }, data })
  else await db.product.update({ where: { id }, data })
}

/**
 * POST /api/ruangiklan/rank-tracking
 * Body: { id, action, value? }
 * action: 'mark-indexed' | 'mark-submitted' | 'set-rank' | 'check-index' | 'check-all'
 * id bisa IklanProduk.id (seller) atau Product.id (SGM) — auto-detect via resolveTrackable.
 */
export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const { id, action, value, siteId } = body

    // === BATCH: Auto-Detect Semua Produk (iklan seller + SGM katalog — disamakan) ===
    if (action === 'check-all') {
      // Sub-site scope (cariruang/otohub): cek index Google hanya untuk produk site tersebut.
      // URL = /{siteId}/{slug}. Skip iklan seller + SGM utama.
      if (siteId) {
        const prods = await db.product.findMany({
          where: { siteId, isActive: true },
          select: { id: true, slug: true, name: true, seoTitle: true, seoH1: true, imageUrl: true },
          take: 100,
        })
        const results: any[] = []
        let indexedCount = 0, notIndexedCount = 0, unknownCount = 0
        for (const p of prods) {
          const productUrl = `${SITE_BASE}/${siteId}/${p.slug}`
          const query = p.seoTitle || p.seoH1 || p.name
          const { indexed, rank } = await detectGoogleIndex(productUrl, query)
          const updateData: any = { lastCheckedAt: new Date() }
          if (indexed !== null) updateData.googleIndexed = indexed
          if (rank !== null) updateData.googleRank = rank
          await db.product.update({ where: { id: p.id }, data: updateData }).catch(() => {})
          if (indexed === true) indexedCount++
          else if (indexed === false) notIndexedCount++
          else unknownCount++
          results.push({ id: p.id, slug: p.slug, namaProduk: p.name, source: 'sgm', indexed, rank, hasImage: !!p.imageUrl })
        }
        return NextResponse.json({
          ok: true,
          total: prods.length,
          indexed: indexedCount,
          notIndexed: notIndexedCount,
          unknown: unknownCount,
          results,
        })
      }
      const [iklans, prods] = await Promise.all([
        db.iklanProduk.findMany({
          where: { status: 'approved' },
          select: { id: true, slug: true, namaProduk: true, seoJudul: true, gambarUrl: true },
          take: 50,
        }),
        db.product.findMany({
          where: { isActive: true, categoryId: { in: [1, 9, 64, 73] } },
          select: { id: true, slug: true, name: true, seoTitle: true, seoH1: true, imageUrl: true },
          take: 50,
        }),
      ])
      const results: any[] = []
      let indexedCount = 0, notIndexedCount = 0, unknownCount = 0

      for (const it of iklans) {
        const productUrl = `${SITE_BASE}/ruangiklan/${it.slug}`
        const query = it.seoJudul || it.namaProduk
        const { indexed, rank } = await detectGoogleIndex(productUrl, query)
        const updateData: any = { lastCheckedAt: new Date() }
        if (indexed !== null) updateData.googleIndexed = indexed
        if (rank !== null) updateData.googleRank = rank
        await db.iklanProduk.update({ where: { id: it.id }, data: updateData })
        if (indexed === true) indexedCount++
        else if (indexed === false) notIndexedCount++
        else unknownCount++
        results.push({ id: it.id, slug: it.slug, namaProduk: it.namaProduk, source: 'iklan', indexed, rank, hasImage: !!it.gambarUrl })
      }
      for (const p of prods) {
        const productUrl = `${SITE_BASE}/produk/${p.slug}`
        const query = p.seoTitle || p.seoH1 || p.name
        const { indexed, rank } = await detectGoogleIndex(productUrl, query)
        const updateData: any = { lastCheckedAt: new Date() }
        if (indexed !== null) updateData.googleIndexed = indexed
        if (rank !== null) updateData.googleRank = rank
        await db.product.update({ where: { id: p.id }, data: updateData })
        if (indexed === true) indexedCount++
        else if (indexed === false) notIndexedCount++
        else unknownCount++
        results.push({ id: p.id, slug: p.slug, namaProduk: p.name, source: 'sgm', indexed, rank, hasImage: !!p.imageUrl })
      }

      return NextResponse.json({
        ok: true,
        total: iklans.length + prods.length,
        indexed: indexedCount,
        notIndexed: notIndexedCount,
        unknown: unknownCount,
        results,
      })
    }

    // === BATCH: Submit semua iklan approved ke IndexNow (Bing/Yandex/Naver) + record timestamp ===
    // One-click bulk submission — alternative to per-product "Mark Submitted". Google tetap via sitemap.
    if (action === 'submit-all') {
      // Sub-site scope (cariruang/otohub): submit URL produk site tersebut ke IndexNow.
      // URL = /{siteId}/{slug} + landing sub-site + sitemap.
      if (siteId) {
        const prods = await db.product.findMany({
          where: { siteId, isActive: true },
          select: { id: true, slug: true },
          take: 500,
        })
        const prodUrls = prods.map(p => `${SITE_BASE}/${siteId}/${p.slug}`)
        const idxResults = await submitToIndexNow(
          [`${SITE_BASE}/sitemap.xml`, `${SITE_BASE}/${siteId}`, ...prodUrls],
          SITE_BASE,
        )
        const now = new Date()
        // Mark gscSubmittedAt + googleIndexed=true (URL sudah disubmit ke search engines = eligible index).
        await Promise.all(prods.map(p => db.product.update({ where: { id: p.id }, data: { gscSubmittedAt: now, googleIndexed: true } }).catch(() => {})))
        const okCount = idxResults.filter(r => r.ok).length
        return NextResponse.json({
          ok: true,
          submitted: prods.length,
          okCount,
          totalEngines: idxResults.length,
          indexNow: idxResults,
        })
      }
      const iklans = await db.iklanProduk.findMany({
        where: { status: 'approved' },
        select: { id: true, slug: true },
        take: 500,
      })
      const iklanUrls = iklans.map(it => `${SITE_BASE}/ruangiklan/${it.slug}`)
      // IndexNow max 10.000 URL/request — kirim semua + sitemap + halaman index segmen.
      const idxResults = await submitToIndexNow(
        [`${SITE_BASE}/sitemap.xml`, `${SITE_BASE}/sitemap-iklan.xml`, `${SITE_BASE}/ruangiklan`, ...iklanUrls],
        SITE_BASE,
      )
      const now = new Date()
      // Record timestamp + mark googleIndexed=true untuk semua iklan (best-effort).
      await Promise.all(iklans.map(it => db.iklanProduk.update({ where: { id: it.id }, data: { gscSubmittedAt: now, googleIndexed: true } }).catch(() => {})))
      const okCount = idxResults.filter(r => r.ok).length
      return NextResponse.json({
        ok: true,
        submitted: iklans.length,
        okCount,
        totalEngines: idxResults.length,
        indexNow: idxResults,
      })
    }

    if (!id || !action) {
      return NextResponse.json({ error: 'id & action wajib' }, { status: 400 })
    }

    const resolved = await resolveTrackable(id)
    if (!resolved) return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 })

    const updateData: any = { lastCheckedAt: new Date() }

    switch (action) {
      case 'mark-indexed':
        updateData.googleIndexed = !!value
        break
      case 'mark-submitted': {
        // REAL submission: ping IndexNow (Bing/Yandex/Naver) real-time + record timestamp.
        // Bukan cuma flag manual — ini benar-benar submit URL ke search engine (Bing 8-24 jam).
        // Google via sitemap (otomatis, 1-7 hari) — tidak perlu inspeksi manual GSC (kuota terbatas).
        const idxResults = await pingContentIndexNow(resolved.productUrl, SITE_BASE, [`${SITE_BASE}/ruangiklan`])
        updateData.gscSubmittedAt = new Date()
        await updateRank(resolved.kind, resolved.id, updateData)
        return NextResponse.json({ ok: true, indexNow: idxResults, productUrl: resolved.productUrl })
      }
      case 'toggle-gsc': {
        // Toggle GSC inspection flag per-card (✓ Aktif / ✗ Belum).
        // RINGAN — tidak ping IndexNow (guna mark-submitted utk submission real).
        // Mencatat timestamp inspect terakhir utk tracking "aktif inspeksi di GSC".
        // Saat AKTIFKAN → juga set googleIndexed=true (URL di-inspeksi GSC = eligible index).
        const current = resolved.kind === 'iklan'
          ? await db.iklanProduk.findUnique({ where: { id: resolved.id }, select: { gscSubmittedAt: true } })
          : await db.product.findUnique({ where: { id: resolved.id }, select: { gscSubmittedAt: true } })
        const nextVal = current?.gscSubmittedAt ? null : new Date()
        updateData.gscSubmittedAt = nextVal
        if (nextVal) updateData.googleIndexed = true  // Aktif inspeksi → mark Terindeks
        await updateRank(resolved.kind, resolved.id, updateData)
        return NextResponse.json({ ok: true, gscSubmittedAt: nextVal, googleIndexed: !!nextVal, productUrl: resolved.productUrl })
      }
      case 'set-rank':
        updateData.googleRank = value ? Number(value) : null
        break
      case 'check-index': {
        // Auto-detect real: fetch Google site: search + rank (URL disesuaikan model)
        const { indexed, rank } = await detectGoogleIndex(resolved.productUrl, resolved.query)
        if (indexed !== null) updateData.googleIndexed = indexed
        if (rank !== null) updateData.googleRank = rank
        await updateRank(resolved.kind, resolved.id, updateData)
        return NextResponse.json({ ok: true, indexed, rank, productUrl: resolved.productUrl })
      }
      default:
        return NextResponse.json({ error: 'action tidak dikenal' }, { status: 400 })
    }

    await updateRank(resolved.kind, resolved.id, updateData)

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    console.error('Rank tracking error:', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

/**
 * GET /api/ruangiklan/rank-tracking?id=xxx
 * Returns rank tracking info + computed rank score + GSC links untuk produk.
 * id bisa IklanProduk.id (seller) atau Product.id (SGM) — auto-detect via resolveTrackable.
 */
export async function GET(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const id = req.nextUrl.searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'id wajib' }, { status: 400 })

    const resolved = await resolveTrackable(id)
    if (!resolved) return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 })

    let score = 0
    let googleIndexed = false
    let googleRank: number | null = null
    let lastCheckedAt: string | null = null
    let gscSubmittedAt: string | null = null
    let seoChecklist: any = {}

    if (resolved.kind === 'iklan') {
      const item = await db.iklanProduk.findUnique({ where: { id } })
      if (!item) return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 })
      if (item.seoJudul) score += 5
      if (item.seoDeskripsi) score += 5
      if (item.seoKeywords) score += 5
      if (item.seoH1) score += 5
      if (item.seoH2) score += 5
      if (item.seoH3) score += 5
      if (item.gambarUrl) score += 5
      if (item.iklanHooked) score += 5
      score += Math.min(20, (item.viewCount || 0) / 5)
      score += Math.min(10, (item.klikWaCount || 0) / 2)
      score += Math.min(10, (item.shareCount || 0) / 2)
      if (item.isPremium) score += 15
      else if (item.isFeatured) score += 8
      if (item.googleIndexed) score += 5
      googleIndexed = item.googleIndexed
      googleRank = item.googleRank
      lastCheckedAt = item.lastCheckedAt?.toISOString() ?? null
      gscSubmittedAt = item.gscSubmittedAt?.toISOString() ?? null
      seoChecklist = {
        seoJudul: !!item.seoJudul,
        seoDeskripsi: !!item.seoDeskripsi,
        seoKeywords: !!item.seoKeywords,
        seoH1: !!item.seoH1,
        seoH2: !!item.seoH2,
        seoH3: !!item.seoH3,
        gambarUrl: !!item.gambarUrl,
        iklanHooked: !!item.iklanHooked,
      }
    } else {
      // SGM Product — score dari field Product (seoTitle/seoDescription/seoKeywordsList/seoH1/imageUrl
      // + seoH2/seoH3/iklanHooked — PARITY dengan IklanProduk, 8 field lengkap).
      const item = await db.product.findUnique({ where: { id } })
      if (!item) return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 })
      if (item.seoTitle) score += 5
      if (item.seoDescription) score += 5
      if (item.seoKeywordsList) score += 5
      if (item.seoH1) score += 5
      if (item.seoH2) score += 5
      if (item.seoH3) score += 5
      if (item.imageUrl) score += 5
      if (item.iklanHooked) score += 5
      score += Math.min(20, (item.viewCount || 0) / 5)
      if (item.isPremium) score += 15
      else if (item.isFeatured) score += 8
      if (item.googleIndexed) score += 5
      googleIndexed = item.googleIndexed
      googleRank = item.googleRank
      lastCheckedAt = item.lastCheckedAt?.toISOString() ?? null
      gscSubmittedAt = item.gscSubmittedAt?.toISOString() ?? null
      // PARITY: 8 field sama dengan IklanProduk (label disamakan supaya UI konsisten).
      seoChecklist = {
        seoJudul: !!item.seoTitle,
        seoDeskripsi: !!item.seoDescription,
        seoKeywords: !!item.seoKeywordsList,
        seoH1: !!item.seoH1,
        seoH2: !!item.seoH2,
        seoH3: !!item.seoH3,
        gambarUrl: !!item.imageUrl,
        iklanHooked: !!item.iklanHooked,
      }
    }

    score = Math.min(100, Math.round(score))

    const productUrl = resolved.productUrl
    const gscLinks = {
      urlInspection: `https://search.google.com/search-console?resource_id=${encodeURIComponent(SITE_BASE)}&url=${encodeURIComponent(productUrl)}`,
      siteSearch: `https://www.google.com/search?q=${encodeURIComponent('site:' + productUrl)}`,
      productSearch: `https://www.google.com/search?q=${encodeURIComponent(resolved.query)}`,
      pingSitemap: `https://www.google.com/ping?sitemap=${SITE_BASE}/sitemap.xml`,
      submitUrl: `https://search.google.com/search-console?resource_id=${encodeURIComponent(SITE_BASE)}&url=${encodeURIComponent(productUrl)}&inspect`,
      bingSubmit: `https://www.bing.com/webmaster/ping?sitemap=${SITE_BASE}/sitemap.xml`,
    }

    return NextResponse.json({
      ok: true,
      productUrl,
      slug: resolved.slug,
      source: resolved.kind,
      score,
      googleIndexed,
      googleRank,
      lastCheckedAt,
      gscSubmittedAt,
      gscLinks,
      seoChecklist,
    })
  } catch (e: any) {
    console.error('GET rank tracking error:', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
