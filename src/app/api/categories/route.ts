import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  // siteId: 'main'|null/empty = global/SGM (HANYA kategori global, siteId=null),
  // 'cariruang'|'otohub'|'ruangiklan' = per-site, 'all' = semua (no filter).
  // FIX isolasi kategori: default (tanpa siteId) SEKARANG hanya kategori global (siteId=null)
  // — sebelumnya tanpa filter → dashboard SGM menampilkan kategori MILIK situs lain
  // (cariruang/otohub/ruangiklan) → hapus di SGM ikut menghapus kategori situs lain!
  const siteId = req.nextUrl.searchParams.get('siteId')
  const where: any = { isActive: true }
  if (siteId && siteId !== 'all') {
    where.siteId = siteId === 'main' ? null : siteId
  } else if (!siteId) {
    // Default: hanya kategori global/SGM (siteId null) — bukan semua situs.
    where.siteId = null
  }
  const categories = await db.category.findMany({
    where,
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
  const { name, description, icon, siteId } = body  // siteId: 'cariruang'|'otohub'|'ruangiklan'|null=global/SGM
  if (!name) return NextResponse.json({ error: 'Name required' }, { status: 400 })

  // FIX isolasi: slug unik GLOBAL di tabel Category (@unique) — kategori dgn nama sama
  // di situs berbeda bentrok slug → suffix dgn siteId (mis. elektronik-cariruang).
  const baseSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  let slug = siteId ? `${baseSlug}-${siteId}` : baseSlug
  let counter = 1
  while (await db.category.findUnique({ where: { slug } })) {
    slug = `${siteId ? `${baseSlug}-${siteId}` : baseSlug}-${counter++}`
  }
  const max = await db.category.aggregate({ _max: { id: true } })
  const id = (max._max.id || 0) + 1

  const category = await db.category.create({
    data: { id, name, slug, description, icon, order: id, siteId: siteId || null },
  })
  return NextResponse.json(category)
}
