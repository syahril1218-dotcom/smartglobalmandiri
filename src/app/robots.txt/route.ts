import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

/**
 * robots.txt - allow all crawlers, point to sitemap.
 *
 * FIX GSC "Diblokir oleh robots.txt" (43 URL): gambar produk disajikan via
 * /api/img/<id> (ImageAsset — dirancang crawlable, bukan data:base64) tapi
 * Disallow: /api/ memblokir SEMUA /api/* termasuk gambar → produk tidak
 * tampil di Google Images. Solusi: Allow /api/img/ SEBELUM Disallow (longest-match
 * wins di robots spec) → gambar crawlable, API internal tetap diblokir.
 */
export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'
  const txt = `User-agent: *
Allow: /
Allow: /api/img/
Disallow: /api/
Disallow: /?view=admin

# Sitemaps
Sitemap: ${baseUrl}/sitemap.xml

# Crawl-delay (seconds)
Crawl-delay: 1
`
  return new Response(txt, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600',
    },
  })
}
