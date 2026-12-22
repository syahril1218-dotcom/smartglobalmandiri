import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export const dynamic = 'force-dynamic'

/**
 * POST /api/products/bulk-delete
 * Delete multiple products at once.
 *
 * Body: { ids: string[] }
 * Returns: { ok: boolean, deleted: number, failed: number }
 */
export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const { ids } = await req.json()

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'ids wajib diisi (array string)' }, { status: 400 })
    }

    // Limit to 100 products at once for safety
    if (ids.length > 100) {
      return NextResponse.json({ error: 'Maksimal 100 produk sekaligus' }, { status: 400 })
    }

    // Master-Slave antar website: hapus TIDAK boleh mengganggu data website lain.
    // UNLINK dulu semua slave yang menunjuk ke produk terpilih (masterId → null) → slave
    // jadi standalone di website masing-masing; barulah hapus produk terpilih.
    // Catatan: kalau id yang dihapus adalah SLAVE, tidak ada yang menunjuk padanya → no-op.
    await db.product.updateMany({ where: { masterId: { in: ids } }, data: { masterId: null } }).catch(() => {})
    await db.iklanProduk.updateMany({ where: { masterId: { in: ids } }, data: { masterId: null } }).catch(() => {})

    // Delete products
    const result = await db.product.deleteMany({
      where: { id: { in: ids } },
    })

    return NextResponse.json({
      ok: true,
      deleted: result.count,
      message: `${result.count} produk berhasil dihapus`,
    })
  } catch (e: any) {
    console.error('Bulk delete error:', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
