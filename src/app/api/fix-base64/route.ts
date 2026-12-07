import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import sharp from 'sharp'
import { saveImageAsset } from '@/lib/image-asset'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * POST /api/fix-base64
 * Konversi imageUrl/gambarUrl bertipe data:base64 → URL HTTP sungguhan (ImageAsset)
 * supaya Google BISA mengindex. Body:
 *   { all: true }                          → scan semua Product + IklanProduk base64, fix batch
 *   { source: 'sgm'|'iklan', slug }        → fix 1 produk/iklan by slug
 * Return: { ok, fixed, total, failed[] } | { ok, url }
 */
async function fixOne(kind: 'product' | 'iklan', id: string): Promise<{ ok: boolean; url?: string; error?: string }> {
  const rec = kind === 'product'
    ? await db.product.findUnique({ where: { id }, select: { id: true, imageUrl: true } })
    : await db.iklanProduk.findUnique({ where: { id }, select: { id: true, gambarUrl: true } })
  const img: string | null = kind === 'product' ? (rec as any)?.imageUrl : (rec as any)?.gambarUrl
  if (!rec || !img || !img.startsWith('data:')) return { ok: false, error: 'not base64' }
  const commaIdx = img.indexOf(',')
  if (commaIdx < 0) return { ok: false, error: 'malformed data url' }
  const buf = Buffer.from(img.slice(commaIdx + 1), 'base64')
  const out = await sharp(buf)
    .resize(1920, 1920, { fit: 'inside', withoutEnlargement: false })
    .jpeg({ quality: 88, progressive: true })
    .toBuffer()
  const meta = await sharp(out).metadata()
  const { url } = await saveImageAsset(out, { source: 'fix-base64', width: meta.width, height: meta.height, refId: rec.id })
  if (kind === 'product') await db.product.update({ where: { id }, data: { imageUrl: url } })
  else await db.iklanProduk.update({ where: { id }, data: { gambarUrl: url } })
  return { ok: true, url }
}

export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  const { all, source, slug } = body
  try {
    if (all) {
      // Batch dibatasi 30+30 per panggilan (batas aman serverless 60s).
      const prods = await db.product.findMany({ where: { imageUrl: { startsWith: 'data:' } }, select: { id: true }, take: 30 })
      const iklans = await db.iklanProduk.findMany({ where: { gambarUrl: { startsWith: 'data:' } }, select: { id: true }, take: 30 })
      const results: any[] = []
      for (const p of prods) { const r = await fixOne('product', p.id); results.push({ kind: 'product', id: p.id, ...r }) }
      for (const i of iklans) { const r = await fixOne('iklan', i.id); results.push({ kind: 'iklan', id: i.id, ...r }) }
      const fixed = results.filter((r) => r.ok).length
      const failed = results.filter((r) => !r.ok)
      return NextResponse.json({ ok: true, fixed, total: results.length, remaining: failed.length, failed })
    }
    if (source && slug) {
      const kind = source === 'sgm' ? 'product' : source === 'iklan' ? 'iklan' : null
      if (!kind) return NextResponse.json({ error: 'source must be sgm|iklan' }, { status: 400 })
      const rec = kind === 'product'
        ? await db.product.findUnique({ where: { slug }, select: { id: true } })
        : await db.iklanProduk.findUnique({ where: { slug }, select: { id: true } })
      if (!rec) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      const r = await fixOne(kind, rec.id)
      return NextResponse.json({ ok: r.ok, url: r.url, error: r.error })
    }
    return NextResponse.json({ error: 'Bad request: need {all:true} or {source,slug}' }, { status: 400 })
  } catch (e: any) {
    return NextResponse.json({ error: 'Gagal fix base64: ' + e.message }, { status: 500 })
  }
}
