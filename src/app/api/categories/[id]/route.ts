import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export const dynamic = 'force-dynamic'

/**
 * Guard isolasi kategori per-website: kategori milik situs A tidak boleh
 * diubah/dihapus dari dashboard situs B.
 *
 * Scope dikirim via query ?siteId= ('main' → global/null, 'cariruang'/'otohub'/
 * 'ruangiklan' → per-site). Kalau scope tidak cocok dgn category.siteId → 403.
 * Tanpa ?siteId= → hanya izinkan utk kategori global (back-compat dgn caller lama).
 */
function scopeMatches(categorySiteId: string | null, scope: string | null): boolean {
  const catScope = categorySiteId ?? 'main'
  return catScope === (scope ?? 'main')
}

async function loadScoped(req: NextRequest, idParam: string) {
  const id = parseInt(idParam)
  if (isNaN(id)) return { error: 'id tidak valid', status: 400 as const }
  const category = await db.category.findUnique({ where: { id } })
  if (!category) return { error: 'Kategori tidak ditemukan', status: 404 as const }
  const scope = req.nextUrl.searchParams.get('siteId')
  if (!scopeMatches(category.siteId, scope)) {
    return {
      error: `Kategori "${category.name}" milik website ${category.siteId ?? 'SGM utama'} — tidak bisa dikelola dari ${scope ?? 'SGM utama'}. Kategori tiap website berdiri sendiri.`,
      status: 403 as const,
    }
  }
  return { category }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const body = await req.json()

  const scoped = await loadScoped(req, id)
  if ('error' in scoped) return NextResponse.json({ error: scoped.error }, { status: scoped.status })

  // Jangan biarkan PATCH memindahkan kategori ke situs lain / mengubah siteId.
  const { siteId: _ignored, ...data } = body
  const category = await db.category.update({
    where: { id: scoped.category!.id },
    data,
  })
  return NextResponse.json(category)
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params

  const scoped = await loadScoped(req, id)
  if ('error' in scoped) return NextResponse.json({ error: scoped.error }, { status: scoped.status })

  // Soft delete (isActive=false) — hanya kategori milik situs sesuai scope.
  await db.category.update({
    where: { id: scoped.category!.id },
    data: { isActive: false },
  })
  return NextResponse.json({ ok: true })
}
