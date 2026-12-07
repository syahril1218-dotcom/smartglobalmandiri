import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { resetSiteConfigCache } from '@/lib/site-config'

export const dynamic = 'force-dynamic'

export async function GET() {
  const items = await db.footerItem.findMany({
    where: { isActive: true },
    orderBy: { order: 'asc' },
  })
  return NextResponse.json({ items })
}

export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { type, title, description, icon, url, bgColor, order, isActive } = body
  if (!title) return NextResponse.json({ error: 'Title wajib diisi' }, { status: 400 })

  const item = await db.footerItem.create({
    data: {
      type: type || 'feature',
      title,
      description,
      icon,
      url,
      bgColor,
      order: order || 0,
      isActive: isActive !== false,
    },
  })
  resetSiteConfigCache()
  return NextResponse.json(item)
}
