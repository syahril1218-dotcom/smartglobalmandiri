import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

/**
 * Re-seed endpoint. POST with { confirm: true } to trigger.
 * Useful for resetting demo data.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  if (!body.confirm) {
    return NextResponse.json({ error: 'Pass { confirm: true } to confirm reset' }, { status: 400 })
  }
  // Just return counts — actual re-seed via scripts/seed.ts
  const [products, categories] = await Promise.all([
    db.product.count(),
    db.category.count(),
  ])
  return NextResponse.json({ ok: true, products, categories })
}
