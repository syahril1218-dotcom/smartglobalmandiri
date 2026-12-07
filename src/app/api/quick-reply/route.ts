import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  // Public endpoint - chat widget can read templates
  const url = new URL(req.url)
  const category = url.searchParams.get('category')
  const where: any = { isActive: true }
  if (category) where.category = category
  const replies = await db.quickReply.findMany({
    where,
    orderBy: [{ category: 'asc' }, { title: 'asc' }],
  })
  return NextResponse.json({ replies })
}

export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { title, content, category, shortcut, isActive } = body
  if (!title || !content) return NextResponse.json({ error: 'Title & content wajib diisi' }, { status: 400 })

  const reply = await db.quickReply.create({
    data: {
      title,
      content,
      category: category || 'umum',
      shortcut,
      isActive: isActive !== false,
    },
  })
  return NextResponse.json(reply)
}
