import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import {
  generateProductKeywords,
  generateArticleKeywords,
  generateDigitalCardKeywords,
  generateIklanKeywords,
  generateImageKeywords,
  keywordsToString,
} from '@/lib/seo-keywords'

export const dynamic = 'force-dynamic'

/**
 * POST /api/seo-keywords/generate
 * Generate ratusan keyword SEO untuk segmen apapun. Dipakai tombol "Generate Keywords"
 * di admin form produk/artikel/kartu/iklan/gambar.
 *
 * Input: { segment: 'product'|'article'|'digitalCard'|'iklanProduk'|'imageAsset', attrs: {...} }
 * Output: { ok, count, keywords (comma-string), keywordArray }
 */
export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const { segment, attrs } = await req.json()
    if (!segment) return NextResponse.json({ error: 'segment wajib diisi' }, { status: 400 })

    let kw: string[]
    switch (segment) {
      case 'product':
        kw = generateProductKeywords(attrs)
        break
      case 'article':
        kw = generateArticleKeywords(attrs)
        break
      case 'digitalCard':
        kw = generateDigitalCardKeywords(attrs)
        break
      case 'iklanProduk':
        kw = generateIklanKeywords(attrs)
        break
      case 'imageAsset':
        kw = generateImageKeywords(attrs)
        break
      default:
        return NextResponse.json({ error: 'segment tidak dikenal: ' + segment }, { status: 400 })
    }

    return NextResponse.json({
      ok: true,
      count: kw.length,
      keywords: keywordsToString(kw),
      keywordArray: kw,
    })
  } catch (e: any) {
    console.error('Generate keywords error:', e)
    return NextResponse.json({ error: 'Gagal generate keywords: ' + e.message }, { status: 500 })
  }
}
