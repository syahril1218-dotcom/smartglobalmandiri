import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export const dynamic = 'force-dynamic'
export const maxDuration = 300 // 5 minutes for batch processing

interface CheckResult {
  id: string
  keyword: string
  url: string
  rank: number | null
  source: 'google' | 'bing' | 'duckduckgo'
  foundInIndex: boolean
  error?: string
}

/**
 * Scrape Google search results for a keyword and find URL position.
 * Returns rank (1-100) or null if not found.
 */
async function checkGoogleRank(keyword: string, targetUrl: string): Promise<{ rank: number | null; indexed: boolean }> {
  const url = `https://www.google.com/search?q=${encodeURIComponent(keyword)}&num=100&hl=id&gl=id`
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'id,en-US;q=0.9,en;q=0.8',
    },
    redirect: 'follow',
  })

  if (!res.ok) {
    throw new Error(`Google HTTP ${res.status}`)
  }

  const html = await res.text()

  // Extract all /url?q=... links (Google's redirect format)
  const urlPattern = /\/url\?q=([^&"']+)/g
  const matches: string[] = []
  let match
  while ((match = urlPattern.exec(html)) !== null) {
    const decoded = decodeURIComponent(match[1])
    // Skip Google's own links (maps, images, etc)
    if (!decoded.includes('google.com') && !decoded.includes('gstatic.com') && !decoded.includes('youtube.com/results')) {
      matches.push(decoded)
    }
  }

  // Also check site: operator result (indexed check)
  const isIndexed = html.includes(targetUrl) || html.includes(targetUrl.replace('https://', '').replace('http://', ''))

  // Normalize target URL for comparison (strip protocol + trailing slash)
  const normalize = (u: string) => u.replace(/^https?:\/\//, '').replace(/\/$/, '').toLowerCase()
  const normalizedTarget = normalize(targetUrl)

  // Find position
  for (let i = 0; i < matches.length; i++) {
    if (normalize(matches[i]).startsWith(normalizedTarget) || normalizedTarget.startsWith(normalize(matches[i]))) {
      return { rank: i + 1, indexed: true }
    }
  }

  return { rank: null, indexed: isIndexed }
}

/**
 * Fallback: use DuckDuckGo HTML version (less aggressive anti-bot)
 */
async function checkDuckDuckGoRank(keyword: string, targetUrl: string): Promise<{ rank: number | null; indexed: boolean }> {
  const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(keyword)}`
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    },
  })

  if (!res.ok) throw new Error(`DuckDuckGo HTTP ${res.status}`)

  const html = await res.text()

  // DuckDuckGo HTML version: extract result links from <a class="result__a" href="...">
  const linkPattern = /class="result__a"[^>]*href="([^"]+)"/g
  const matches: string[] = []
  let match
  while ((match = linkPattern.exec(html)) !== null) {
    let link = decodeURIComponent(match[1])
    // DuckDuckGo wraps links in //duckduckgo.com/l/?uddg=...
    const uddgMatch = link.match(/uddg=([^&]+)/)
    if (uddgMatch) {
      link = decodeURIComponent(uddgMatch[1])
    }
    if (!link.includes('duckduckgo.com')) {
      matches.push(link)
    }
  }

  const normalize = (u: string) => u.replace(/^https?:\/\//, '').replace(/\/$/, '').toLowerCase()
  const normalizedTarget = normalize(targetUrl)
  const isIndexed = html.includes(targetUrl) || html.includes(targetUrl.replace('https://', '').replace('http://', ''))

  for (let i = 0; i < matches.length; i++) {
    if (normalize(matches[i]).startsWith(normalizedTarget) || normalizedTarget.startsWith(normalize(matches[i]))) {
      return { rank: i + 1, indexed: true }
    }
  }

  return { rank: null, indexed: isIndexed }
}

export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json().catch(() => ({}))
    const { rankIds, mode } = body as { rankIds?: string[]; mode?: 'all' | 'selected' }

    // Get ranks to check
    let ranksToCheck
    if (mode === 'selected' && rankIds?.length) {
      ranksToCheck = await db.keywordRank.findMany({
        where: { id: { in: rankIds }, isActive: true },
      })
    } else {
      ranksToCheck = await db.keywordRank.findMany({
        where: { isActive: true },
        take: 30, // Limit per batch to avoid timeout (30 * 2s = 60s max)
      })
    }

    if (ranksToCheck.length === 0) {
      return NextResponse.json({ results: [], message: 'Tidak ada keyword untuk dicek' })
    }

    const results: CheckResult[] = []
    let successCount = 0
    let notFoundCount = 0
    let errorCount = 0

    // Process sequentially with delay to avoid rate limiting
    for (const rank of ranksToCheck) {
      try {
        let result: { rank: number | null; indexed: boolean } | null = null
        let source: 'google' | 'bing' | 'duckduckgo' = 'google'
        let lastError = ''

        // Try Google first
        try {
          result = await checkGoogleRank(rank.keyword, rank.url)
        } catch (e: any) {
          lastError = `Google: ${e.message}`
          // Fallback to DuckDuckGo
          try {
            result = await checkDuckDuckGoRank(rank.keyword, rank.url)
            source = 'duckduckgo'
          } catch (e2: any) {
            lastError += ` | DuckDuckGo: ${e2.message}`
            result = null
          }
        }

        if (result) {
          // Update DB
          await db.keywordRank.update({
            where: { id: rank.id },
            data: {
              rank: result.rank,
              lastChecked: new Date(),
            },
          })

          results.push({
            id: rank.id,
            keyword: rank.keyword,
            url: rank.url,
            rank: result.rank,
            source,
            foundInIndex: result.indexed,
          })

          if (result.rank !== null) {
            successCount++
          } else {
            notFoundCount++
          }
        } else {
          errorCount++
          results.push({
            id: rank.id,
            keyword: rank.keyword,
            url: rank.url,
            rank: null,
            source: 'google',
            foundInIndex: false,
            error: lastError,
          })
        }

        // Delay 2s between requests to avoid being blocked
        await new Promise(r => setTimeout(r, 2000))

      } catch (e: any) {
        errorCount++
        results.push({
          id: rank.id,
          keyword: rank.keyword,
          url: rank.url,
          rank: null,
          source: 'google',
          foundInIndex: false,
          error: e.message,
        })
      }
    }

    return NextResponse.json({
      results,
      stats: {
        total: ranksToCheck.length,
        found: successCount,
        notFound: notFoundCount,
        errors: errorCount,
      },
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
