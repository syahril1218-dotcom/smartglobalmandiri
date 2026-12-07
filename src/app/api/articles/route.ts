import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { pingContentIndexNow } from '@/lib/seo-indexnow'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const url = new URL(req.url)
  const limit = parseInt(url.searchParams.get('limit') || '10')
  const published = url.searchParams.get('published')

  const where: any = {}
  if (published !== 'all') where.isPublished = true

  const articles = await db.article.findMany({
    where,
    orderBy: { publishedAt: 'desc' },
    take: limit,
  })
  return NextResponse.json({ articles })
}

export async function POST(req: NextRequest) {
  const session = req.headers.get('cookie')
  const { getSession } = await import('@/lib/auth')
  const adminSession = getSession(session)
  if (!adminSession) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { title, content, excerpt, imageUrl, category, tags, seoTitle, seoDescription, isPublished, seoKeywordsList, seoKeywordsVisible } = body
  if (!title || !content) return NextResponse.json({ error: 'Title & content wajib diisi' }, { status: 400 })

  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Math.random().toString(36).slice(2, 6)

  const article = await db.article.create({
    data: { title, slug, content, excerpt, imageUrl, category: category || 'News', tags, seoTitle, seoDescription, isPublished: isPublished !== false, seoKeywordsList: seoKeywordsList || null, seoKeywordsVisible: !!seoKeywordsVisible },
  })
  // Ping IndexNow real-time kalau artikel langsung dipublish (Bing/Yandex 8-24 jam).
  if (article.isPublished) {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'
    await pingContentIndexNow(`${siteUrl}/artikel/${article.slug}`, siteUrl)
  }
  return NextResponse.json(article)
}
