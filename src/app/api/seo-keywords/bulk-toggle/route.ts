import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

/**
 * POST /api/seo-keywords/bulk-toggle
 * Set seoKeywordsVisible untuk SEMUA item di suatu segmen (atau subset ids).
 *
 * Input: { segment: 'product'|'article'|'digitalCard'|'iklanProduk'|'imageAsset',
 *          visible: boolean, ids?: string[] (opsional — kalau kosong = semua) }
 * Output: { ok, updated: count }
 */
export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const { segment, visible, ids } = await req.json()
    if (!segment) return NextResponse.json({ error: 'segment wajib diisi' }, { status: 400 })
    if (typeof visible !== 'boolean') return NextResponse.json({ error: 'visible wajib boolean' }, { status: 400 })

    const where = ids && Array.isArray(ids) && ids.length > 0 ? { id: { in: ids } } : {}

    let count: number
    switch (segment) {
      case 'product':
        count = (await db.product.updateMany({ where, data: { seoKeywordsVisible: visible } })).count
        break
      case 'article':
        count = (await db.article.updateMany({ where, data: { seoKeywordsVisible: visible } })).count
        break
      case 'digitalCard':
        count = (await db.digitalCard.updateMany({ where, data: { seoKeywordsVisible: visible } })).count
        break
      case 'iklanProduk':
        count = (await db.iklanProduk.updateMany({ where, data: { seoKeywordsVisible: visible } })).count
        break
      case 'imageAsset':
        count = (await db.imageAsset.updateMany({ where, data: { seoKeywordsVisible: visible } })).count
        break
      default:
        return NextResponse.json({ error: 'segment tidak dikenal: ' + segment }, { status: 400 })
    }

    return NextResponse.json({ ok: true, updated: count, segment, visible })
  } catch (e: any) {
    console.error('Bulk toggle error:', e)
    return NextResponse.json({ error: 'Gagal bulk toggle: ' + e.message }, { status: 500 })
  }
}
