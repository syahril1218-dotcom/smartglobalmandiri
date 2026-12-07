import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET() {
  const ranks = await db.keywordRank.findMany({
    where: { isActive: true },
    orderBy: { keyword: 'asc' },
  })
  return NextResponse.json({ ranks })
}

export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { keyword, url } = await req.json()
  if (!keyword || !url) return NextResponse.json({ error: 'Keyword & URL wajib diisi' }, { status: 400 })

  const rank = await db.keywordRank.create({
    data: { keyword, url, rank: null },
  })
  return NextResponse.json(rank)
}
