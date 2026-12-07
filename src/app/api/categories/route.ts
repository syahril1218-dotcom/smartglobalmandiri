import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET() {
  const categories = await db.category.findMany({
    where: { isActive: true },
    orderBy: { order: 'asc' },
    include: {
      _count: { select: { products: { where: { isActive: true } } } },
    },
  })
  return NextResponse.json({ categories })
}

export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { name, description, icon } = body
  if (!name) return NextResponse.json({ error: 'Name required' }, { status: 400 })

  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const max = await db.category.aggregate({ _max: { id: true } })
  const id = (max._max.id || 0) + 1

  const category = await db.category.create({
    data: { id, name, slug, description, icon, order: id },
  })
  return NextResponse.json(category)
}
