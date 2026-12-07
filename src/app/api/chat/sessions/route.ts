import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const url = new URL(req.url)
  const status = url.searchParams.get('status') || 'active'

  const sessions = await db.chatSession.findMany({
    where: status === 'all' ? {} : { status },
    orderBy: { lastAt: 'desc' },
    take: 100,
  })
  return NextResponse.json({ sessions })
}
