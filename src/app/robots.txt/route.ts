import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

/** robots.txt - allow all crawlers, point to sitemap. */
export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'
  const txt = `User-agent: *
Allow: /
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
