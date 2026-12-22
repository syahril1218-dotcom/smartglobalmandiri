/**
 * Shared Google index/rank detection utility.
 * Fetch Google site: search dengan User-Agent realistis, parse HTML untuk deteksi index.
 * Returns: { indexed: boolean | null; rank: number | null }
 *  - indexed null = tidak bisa ditentukan (Google block / captcha)
 *
 * Opsi (Batch 4 fix timeout):
 *  - timeoutMs: timeout per fetch (default 12000). Turunkan ke ~6000 utk bulk check
 *    supaya total durasi fungsi serverless tetap di bawah maxDuration.
 *  - maxRankCheck: kalau false, skip fetch kedua (deteksi rank) — bulk check-all
 *    pakai false karena rank utk ratusan item menggandakan waktu 2×.
 */
export interface DetectOptions {
  timeoutMs?: number
  maxRankCheck?: boolean
}

export async function detectGoogleIndex(productUrl: string, query: string, opts: DetectOptions = {}): Promise<{ indexed: boolean | null; rank: number | null }> {
  const timeoutMs = opts.timeoutMs ?? 12000
  const maxRankCheck = opts.maxRankCheck ?? true
  try {
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64 x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8',
    }

    // 1. Cek via site: operator — apakah URL terindeks
    const siteSearchUrl = `https://www.google.com/search?q=${encodeURIComponent('site:' + productUrl)}&num=5`
    const siteRes = await fetch(siteSearchUrl, { headers, signal: AbortSignal.timeout(timeoutMs) })
    const siteHtml = await siteRes.text()
    const notIndexed = /did not match any documents|tidak cocok dengan|tidak ditemukan hasil|no results found|did not match/i.test(siteHtml)
    const hasResult = siteHtml.includes(productUrl) || /About [\d.,]+ results|Sekitar [\d.,]+ hasil| hasil/i.test(siteHtml)
    const indexed = notIndexed ? false : (hasResult ? true : null)

    // 2. Jika terindeks, coba deteksi rank untuk query (posisi di hasil pencarian)
    let rank: number | null = null
    if (maxRankCheck && indexed !== false) {
      try {
        const qRes = await fetch(`https://www.google.com/search?q=${encodeURIComponent(query)}&num=30`, { headers, signal: AbortSignal.timeout(timeoutMs) })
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

/** Bangun Google Search Console links untuk sebuah URL publik */
export function buildGscLinks(publicUrl: string, query: string, siteBase = 'https://smartglobalmandiri.com') {
  return {
    urlInspection: `https://search.google.com/search-console?resource_id=${encodeURIComponent(siteBase)}&url=${encodeURIComponent(publicUrl)}`,
    siteSearch: `https://www.google.com/search?q=${encodeURIComponent('site:' + publicUrl)}`,
    productSearch: `https://www.google.com/search?q=${encodeURIComponent(query)}`,
    pingSitemap: `https://www.google.com/ping?sitemap=${siteBase}/sitemap.xml`,
    submitUrl: `https://search.google.com/search-console?resource_id=${encodeURIComponent(siteBase)}&url=${encodeURIComponent(publicUrl)}&inspect`,
    bingSubmit: `https://www.bing.com/webmaster/ping?sitemap=${siteBase}/sitemap.xml`,
  }
}
