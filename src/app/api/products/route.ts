import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { pingContentIndexNow } from '@/lib/seo-indexnow'
import { safePrice, safeBigIntField, createProductSafe } from '@/lib/safe-price'
import { PRODUCT_BASIC_SELECT } from '@/lib/home-initial'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
  const url = new URL(req.url)
  const search = url.searchParams.get('q') || ''
  const categoryId = url.searchParams.get('category')
  const featured = url.searchParams.get('featured')
  const siteId = url.searchParams.get('siteId') // 'all' | 'main' (null/SGM) | 'ruangiklan' | 'cariruang' | 'otohub' | (slug)
  const limit = parseInt(url.searchParams.get('limit') || '20')
  const offset = parseInt(url.searchParams.get('offset') || '0')
  const sort = url.searchParams.get('sort') || 'newest'
  const all = url.searchParams.get('all') // 'true' = admin lihat semua (aktif + draft), bypass isActive

  const where: any = {}
  // Hanya bypass isActive kalau admin (session valid) + all=true — supaya dashboard
  // stats (Pending Review = draft) akurat. Public tetap hanya lihat isActive.
  if (!(all === 'true' && getSession(req.headers.get('cookie')))) {
    where.isActive = true
  }
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { keywords: { contains: search } },
      { description: { contains: search } },
    ]
  }
  if (categoryId) where.categoryId = parseInt(categoryId)
  if (featured === 'true') where.isFeatured = true
  if (siteId && siteId !== 'all') where.siteId = siteId === 'main' ? null : siteId

  let orderBy: any = { createdAt: 'desc' }
  if (sort === 'price_low') orderBy = { price: 'asc' }
  else if (sort === 'price_high') orderBy = { price: 'desc' }
  else if (sort === 'popular') orderBy = { soldCount: 'desc' }
  else if (sort === 'rating') orderBy = { rating: 'desc' }
  else if (sort === 'featured') orderBy = [{ isFeatured: 'desc' }, { createdAt: 'desc' }]

  // fields=basic → hanya kolom kartu produk. Baris lengkap membawa seoKeywordsList ±150 KB per
  // produk (beranda: 24 produk = ±3,6 MB JSON). Admin & fitur yg butuh field lengkap tidak memakai ini.
  const basic = url.searchParams.get('fields') === 'basic'
  const query = { where, orderBy, take: limit, skip: offset }

  const [products, total] = await Promise.all([
    // Dua panggilan terpisah (bukan spread ternary) supaya tipe argumen Prisma terinferensi benar.
    basic
      ? db.product.findMany({ ...query, select: PRODUCT_BASIC_SELECT })
      : db.product.findMany({ ...query, include: { category: { select: { id: true, name: true, slug: true } } } }),
    db.product.count({ where }),
  ])

  return NextResponse.json({ products, total, limit, offset })
  } catch (e: any) {
    // Surface DB error (DATABASE_URL missing / connection refused / schema mismatch)
    return NextResponse.json({ error: e?.message || String(e), code: e?.code }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = getSession(req.headers.get('cookie'))
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await req.json()
    const {
      name, description, shortDesc, price, originalPrice,
      imageUrl, images, stock, categoryId, keywords, location,
      seoTitle, seoDescription, seoH1, seoH2, seoH3, seoKeywords, seoKeywordsList, seoKeywordsVisible,
      iklanHooked, floatingWaText, shareWaText,
      isFeatured, isPremium, isActive,
      tipe, brand, spesifikasi, whatsappClosing, videoUrl,
      priceLabel, priceMin, priceMax,
      cpNama, cpWhatsapp, cpEmail, cpToko, cpEcommerce, cpSosmed, cpLokasi, cpCatatan, gambarTambahan,
      siteId,
    } = body

    // Robust validation - handle empty strings, null, undefined
    const trimmedName = typeof name === 'string' ? name.trim() : ''
    const priceNum = price !== undefined && price !== null && price !== '' ? Number(price) : NaN
    const categoryIdNum = categoryId !== undefined && categoryId !== null && categoryId !== '' ? Number(categoryId) : NaN

    if (!trimmedName) {
      return NextResponse.json({ error: 'Nama produk wajib diisi' }, { status: 400 })
    }
    if (isNaN(categoryIdNum) || categoryIdNum <= 0) {
      return NextResponse.json({ error: 'Kategori wajib dipilih' }, { status: 400 })
    }
    if (isNaN(priceNum) || priceNum < 0) {
      return NextResponse.json({ error: 'Harga wajib diisi (harus angka positif). 0 = Call/-' }, { status: 400 })
    }

    // Safe price BigInt: parse dari string mentah (exact, no precision loss). priceLabel (CALL)
    // > numeric price. Cover sampai Rp 10 Triliun+. Lihat safe-price.ts.
    // Guard 'null' string (bug String(null) lama): label "null" memaksa price=0 + tampil "null".
    const cleanedPriceLabel = (priceLabel === null || priceLabel === undefined || String(priceLabel).trim() === '' || String(priceLabel).trim().toLowerCase() === 'null')
      ? null
      : String(priceLabel).trim()
    const safe = safePrice(price, cleanedPriceLabel)

    // Keywords length cap (Batch 4): max 200000 char per keyword field.
    // Naik dari 5000 → 200000 supaya generate 5000 keyword (≈110k char) bisa di-save tanpa error.
    const KW_MAX = 200000
    for (const [f, v] of [['keywords', keywords], ['seoKeywords', seoKeywords], ['seoKeywordsList', seoKeywordsList]] as const) {
      if (typeof v === 'string' && v.length > KW_MAX) {
        return NextResponse.json({ error: `Field ${f} melebihi ${KW_MAX} char (${v.length}). Potong dahulu.` }, { status: 400 })
      }
    }

    const slug = (body.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')) +
      '-' + Math.random().toString(36).slice(2, 6)

    const product = await createProductSafe(db, {
      data: {
        name: trimmedName, slug, description, shortDesc,
        price: safe.price,
        originalPrice: safeBigIntField(originalPrice),
        imageUrl, images: images || null,
        stock: stock ? Number(stock) : 0,
        categoryId: categoryIdNum,
        keywords: keywords || null, location: location || null,
        seoTitle: seoTitle || null, seoDescription: seoDescription || null,
        seoH1: seoH1 || null, seoH2: seoH2 || null, seoH3: seoH3 || null,
        seoKeywords: seoKeywords || null,
        seoKeywordsList: seoKeywordsList || null,
        seoKeywordsVisible: !!seoKeywordsVisible,
        iklanHooked: iklanHooked || null,
        floatingWaText: floatingWaText || null,
        shareWaText: shareWaText || null,
        tipe: tipe || null, brand: brand || null,
        spesifikasi: spesifikasi || null,
        whatsappClosing: whatsappClosing || null,
        videoUrl: videoUrl || null,
        priceLabel: safe.priceLabel,
        priceMin: safeBigIntField(priceMin),
        priceMax: safeBigIntField(priceMax),
        cpNama: cpNama || null, cpWhatsapp: cpWhatsapp || null,
        cpEmail: cpEmail || null, cpToko: cpToko || null,
        cpEcommerce: cpEcommerce || null, cpSosmed: cpSosmed || null,
        cpLokasi: cpLokasi || null, cpCatatan: cpCatatan || null,
        gambarTambahan: gambarTambahan || null,
        siteId: siteId || null,                       // sub-site slug scope tag (cariruang | otohub | ruangiklan | null=SGM utama)
        isFeatured: !!isFeatured, isPremium: !!isPremium,
        isActive: isActive !== false,
      },
      include: { category: true },
    }, safe)
    // Ping IndexNow real-time kalau produk baru langsung aktif (Bing/Yandex 8-24 jam).
    if (product.isActive) {
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'
      await pingContentIndexNow(`${siteUrl}/produk/${product.slug}`, siteUrl)
    }
    return NextResponse.json(product)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
