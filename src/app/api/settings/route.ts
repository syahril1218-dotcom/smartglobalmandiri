import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const settings = await db.setting.findMany()
  // Mask sensitive values
  const masked = settings.map(s => {
    if (s.key.match(/token|password|secret/i) && s.value) {
      return { ...s, value: s.value.slice(0, 4) + '••••••' + (s.value.length > 12 ? s.value.slice(-4) : ''), isSecret: true }
    }
    return { ...s, isSecret: false }
  })
  return NextResponse.json({ settings: masked })
}

export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { settings } = body as { settings: Array<{ key: string; value: string }> }

  for (const { key, value } of settings) {
    // Skip if value looks like a mask (don't overwrite)
    if (value.includes('••••')) continue
    await db.setting.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    })
  }
  return NextResponse.json({ ok: true })
}
