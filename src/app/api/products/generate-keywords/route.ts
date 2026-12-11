import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { generateProductKeywords, keywordsToString } from '@/lib/seo-keywords'

export const dynamic = 'force-dynamic'

/**
 * POST /api/products/generate-keywords
 * Generate ratusan keyword SEO dari atribut produk (name/brand/tipe/category).
 * Dipakai tombol "Generate Keywords" di admin product form.
 *
 * Input: { name, brand?, tipe?, category?, location? }
 * Output: { ok, count, keywords (string comma-separated), keywordArray }
 */
export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const { name, brand, tipe, category, location, judul, deskripsi } = await req.json()

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Nama produk wajib diisi' }, { status: 400 })
    }

    const keywordArray = generateProductKeywords({ name, brand, tipe, category, location, judul, deskripsi })

    return NextResponse.json({
      ok: true,
      count: keywordArray.length,
      keywords: keywordsToString(keywordArray),
      keywordArray,
    })
  } catch (e: any) {
    console.error('Generate keywords error:', e)
    return NextResponse.json({ error: 'Gagal generate keywords: ' + e.message }, { status: 500 })
  }
}
