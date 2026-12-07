import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

/**
 * GET /api/images — list ImageAsset (tanpa blob data) untuk admin Gambar & SEO Keywords.
 */
export async function GET(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const images = await db.imageAsset.findMany({
    orderBy: { createdAt: 'desc' },
    take: 300,
    select: {
      id: true, mime: true, bytes: true, width: true, height: true,
      source: true, refId: true, altText: true, caption: true,
      seoKeywordsList: true, seoKeywordsVisible: true, createdAt: true,
    },
  })

  return NextResponse.json({ images })
}
