import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { resetSiteConfigCache } from '@/lib/site-config'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const url = new URL(req.url)
  const section = url.searchParams.get('section')
  if (section) {
    const content = await db.siteContent.findUnique({ where: { section } })
    if (!content) return NextResponse.json({ data: null })
    return NextResponse.json({ data: JSON.parse(content.data) })
  }
  const all = await db.siteContent.findMany()
  return NextResponse.json({
    contents: all.map(c => ({ section: c.section, data: JSON.parse(c.data) })),
  })
}

export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { section, data } = await req.json()
  if (!section) return NextResponse.json({ error: 'section wajib diisi' }, { status: 400 })

  const content = await db.siteContent.upsert({
    where: { section },
    create: { section, data: JSON.stringify(data) },
    update: { data: JSON.stringify(data) },
  })
  resetSiteConfigCache()
  return NextResponse.json({ ok: true, section: content.section })
}
