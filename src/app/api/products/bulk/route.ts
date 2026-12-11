import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

/**
 * POST /api/products/bulk
 * Body: { siteId, field: 'isFeatured'|'isPremium'|'isActive', value: boolean }
 *
 * Bulk ON/OFF field untuk SEMUA produk pada siteId tertentu (cariruang/otohub/ruangiklan/main).
 * Dipakai panel Settings di AdminMultiSite — menyamakan dashboard Ruang Iklan (bulk-settings).
 */
export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const { siteId, field, value } = body as { siteId?: string; field?: string; value?: boolean }

    if (!siteId) return NextResponse.json({ error: 'siteId wajib' }, { status: 400 })
    if (!['isFeatured', 'isPremium', 'isActive'].includes(field || '')) {
      return NextResponse.json({ error: 'field tidak valid (isFeatured|isPremium|isActive)' }, { status: 400 })
    }
    if (typeof value !== 'boolean') return NextResponse.json({ error: 'value (boolean) wajib' }, { status: 400 })

    // siteId 'main' = SGM utama (siteId null); lainnya = sub-site slug.
    const where = siteId === 'main' ? { siteId: null } : { siteId }
    const result = await db.product.updateMany({
      where,
      data: { [field as string]: value },
    })

    return NextResponse.json({
      ok: true,
      siteId,
      field,
      value,
      total: result.count,
      updated: result.count,
    })
  } catch (e: any) {
    console.error('Bulk products error:', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
