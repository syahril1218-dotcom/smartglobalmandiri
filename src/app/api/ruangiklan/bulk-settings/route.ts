import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

/**
 * POST /api/ruangiklan/bulk-settings
 * Bulk ON/OFF fitur untuk SEMUA produk Ruang Iklan (IklanProduk seller + Product SGM).
 *
 * Body: { field: 'isFeatured' | 'isPremium' | 'active', value: boolean }
 * Returns: { ok, iklanUpdated, sgmUpdated, total }
 *
 * - isFeatured/isPremium: toggle boolean di IklanProduk + Product, sync paket IklanProduk
 *   (premium > featured > gratis) supaya tier konsisten dgn showcase.
 * - active: IklanProduk.status = approved/pending, Product.isActive = true/false.
 */
export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const { field, value } = await req.json()
    if (!['isFeatured', 'isPremium', 'active'].includes(field) || typeof value !== 'boolean') {
      return NextResponse.json({ error: 'field (isFeatured|isPremium|active) & value (boolean) wajib' }, { status: 400 })
    }

    let iklanUpdated = 0
    let sgmUpdated = 0

    if (field === 'isFeatured') {
      iklanUpdated = (await db.iklanProduk.updateMany({ where: {}, data: { isFeatured: value } })).count
      // Sync paket untuk non-premium (premium tetap 'premium')
      if (value) {
        await db.iklanProduk.updateMany({ where: { isPremium: false, isFeatured: true }, data: { paket: 'featured' } })
      } else {
        await db.iklanProduk.updateMany({ where: { isPremium: false, isFeatured: false }, data: { paket: 'gratis' } })
      }
      sgmUpdated = (await db.product.updateMany({ where: {}, data: { isFeatured: value } })).count
    } else if (field === 'isPremium') {
      iklanUpdated = (await db.iklanProduk.updateMany({
        where: {},
        data: { isPremium: value, ...(value ? { paket: 'premium' as const } : {}) },
      })).count
      if (!value) {
        await db.iklanProduk.updateMany({ where: { isPremium: false, isFeatured: true }, data: { paket: 'featured' } })
        await db.iklanProduk.updateMany({ where: { isPremium: false, isFeatured: false }, data: { paket: 'gratis' } })
      }
      sgmUpdated = (await db.product.updateMany({ where: {}, data: { isPremium: value } })).count
    } else {
      // active
      iklanUpdated = (await db.iklanProduk.updateMany({ where: {}, data: { status: value ? 'approved' : 'pending' } })).count
      sgmUpdated = (await db.product.updateMany({ where: {}, data: { isActive: value } })).count
    }

    return NextResponse.json({ ok: true, iklanUpdated, sgmUpdated, total: iklanUpdated + sgmUpdated })
  } catch (e: any) {
    console.error('bulk-settings error:', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
