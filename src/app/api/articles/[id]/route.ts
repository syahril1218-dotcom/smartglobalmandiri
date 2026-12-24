import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { pingContentIndexNow } from '@/lib/seo-indexnow'
import { bumpViewCountSafe } from '@/lib/view-count'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  let article: any = null
  try {
    article = await db.article.findUnique({ where: { id } })
  } catch {}
  if (!article) {
    article = await db.article.findUnique({ where: { slug: id } })
  }
  if (!article) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  // Increment view count — tanpa mengubah updatedAt (lastmod sitemap)
  bumpViewCountSafe('Article', article.id)

  return NextResponse.json({ article })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const body = await req.json()
  // Ambil isPublished lama — ping real-time HANYA saat transisi → published.
  const before = await db.article.findUnique({ where: { id }, select: { isPublished: true } })
  const article = await db.article.update({ where: { id }, data: body })
  if (before && !before.isPublished && article.isPublished) {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'
    await pingContentIndexNow(`${siteUrl}/artikel/${article.slug}`, siteUrl)
  }
  return NextResponse.json(article)
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  await db.article.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
