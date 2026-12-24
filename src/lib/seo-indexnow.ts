// Shared IndexNow submission helper.
//
// IndexNow is an open protocol supported by Bing, Yandex, Naver, Seznam, and other
// search engines. You POST a list of URLs + a key, and participants crawl/index those
// URLs within hours (Bing typically 8-24h). Google does NOT participate in IndexNow
// and deprecated its sitemap ping endpoint in 2023 — Google discovers sitemaps via
// robots.txt `Sitemap:` directive + natural crawl instead.
//
// The key must be verifiable: IndexNow fetches `${siteUrl}/sgm-seo-key.txt` and checks
// the file content equals INDEX_NOW_KEY. The file lives at public/sgm-seo-key.txt
// (served at the site root by Next.js). Without it, IndexNow returns HTTP 403.

export const INDEX_NOW_KEY = '00805f9172615b75d3bc6ba2384680d2'
export const INDEX_NOW_KEY_PATH = '/sgm-seo-key.txt'

export interface IndexNowResult {
  engine: string
  ok: boolean
  status: number
  message: string
}

/**
 * Submit a list of URLs to IndexNow. Posts to the central aggregator
 * (api.indexnow.org, fans out to all participants) plus Bing & Yandex direct
 * endpoints for per-engine confirmation. Max 10,000 URLs per request.
 */
export async function submitToIndexNow(
  urls: string[],
  siteUrl: string,
): Promise<IndexNowResult[]> {
  const host = safeHost(siteUrl)
  const keyLocation = `${siteUrl}${INDEX_NOW_KEY_PATH}`
  const urlList = urls.slice(0, 10000)
  const body = JSON.stringify({ host, key: INDEX_NOW_KEY, keyLocation, urlList })

  const endpoints = [
    { name: 'IndexNow (Bing/Yandex/Naver)', url: 'https://api.indexnow.org/indexnow' },
    { name: 'Bing', url: 'https://www.bing.com/indexnow' },
    { name: 'Yandex', url: 'https://yandex.com/indexnow' },
  ]

  const results: IndexNowResult[] = []
  for (const ep of endpoints) {
    try {
      // Timeout per endpoint: job cron punya maxDuration 30 dtk (3 endpoint berurutan).
      const res = await fetch(ep.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        signal: AbortSignal.timeout(8000),
      })
      // 200 = OK, 202 = Accepted (queued). 403 = key file not verified. 422 = invalid URLs.
      const ok = res.status === 200 || res.status === 202
      results.push({
        engine: ep.name,
        ok,
        status: res.status,
        message: ok
          ? `${urlList.length} URLs submitted`
          : `HTTP ${res.status}${indexNowHint(res.status)}`,
      })
    } catch (e: any) {
      results.push({ engine: ep.name, ok: false, status: 0, message: e?.message || 'fetch failed' })
    }
  }
  return results
}

/** Synthetic "Google via sitemap" result — Google has no direct ping since 2023. */
export function googleSitemapResult(): IndexNowResult {
  return {
    engine: 'Google',
    ok: true,
    status: 0,
    message: 'Via sitemap (robots.txt) — natural crawl, index 1-7 hari',
  }
}

/**
 * Ping IndexNow real-time untuk satu URL konten (+ sitemap.xml + optional extra URLs).
 * Best-effort: gagal ping tidak melempar error / tidak gagalkan operasi utama (create/
 * update tetap sukses). Cron harian 03:00 jadi safety net kalau ping ini tidak sampai.
 *
 * Dipakai saat create/update produk / kartu nama / artikel yg aktif/published, plus
 * iklan saat baru di-approve. Submit contentUrl + sitemap (supaya search engine re-fetch
 * sitemap segmen yg lastmod-nya maju) + extraUrls (mis. halaman index segmen).
 */
export async function pingContentIndexNow(
  contentUrl: string,
  siteUrl: string,
  extraUrls: string[] = [],
): Promise<IndexNowResult[]> {
  const urls = [contentUrl, `${siteUrl}/sitemap.xml`, ...extraUrls]
  try {
    return await submitToIndexNow(urls, siteUrl)
  } catch (e: any) {
    return [{ engine: 'IndexNow', ok: false, status: 0, message: e?.message || 'ping failed' }]
  }
}

function safeHost(siteUrl: string): string {
  try {
    return new URL(siteUrl).host
  } catch {
    return siteUrl.replace(/^https?:\/\//, '').split('/')[0]
  }
}

function indexNowHint(status: number): string {
  switch (status) {
    case 403:
      return ' — key file /sgm-seo-key.txt tidak terverifikasi'
    case 422:
      return ' — URL list tidak valid'
    case 400:
      return ' — bad request'
    default:
      return ''
  }
}
