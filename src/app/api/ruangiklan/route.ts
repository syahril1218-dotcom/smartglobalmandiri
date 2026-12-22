import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { submitToIndexNow } from '@/lib/seo-indexnow'

export const dynamic = 'force-dynamic'
export const maxDuration = 10

// Slug generator (Indonesian-friendly)
function slugify(s: string): string {
  return s.toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60)
}

// Ping IndexNow real-time saat iklan di-approve / di-edit (status hasil = approved).
// Submit URL iklan + sitemap.xml + halaman /ruangiklan ke Bing/Yandex/Naver. Best-effort:
// gagal ping tidak gagalkan approve. Cron harian 03:00 jadi safety net kalau ping
// ini tidak sampai. Google tidak ikut IndexNow — discovery via sitemap (1-7 hari).
async function pingIklanIndexNow(slug: string): Promise<unknown[]> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'
  const iklanUrl = `${siteUrl}/ruangiklan/${slug}`
  try {
    return await submitToIndexNow(
      [iklanUrl, `${siteUrl}/sitemap.xml`, `${siteUrl}/ruangiklan`],
      siteUrl,
    )
  } catch (e: any) {
    return [{ engine: 'IndexNow', ok: false, status: 0, message: e?.message || 'ping failed' }]
  }
}

// GET — list iklan
// Public: hanya yang approved
// Admin (with session + ?all=true): semua
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url)
    const all = url.searchParams.get('all') === 'true'
    const featured = url.searchParams.get('featured') === 'true'
    const kategori = url.searchParams.get('kategori')
    const q = url.searchParams.get('q')
    const session = getSession(req.headers.get('cookie'))

    const where: any = {}
    if (all && session) {
      // admin lihat semua
      if (url.searchParams.get('status')) where.status = url.searchParams.get('status')!
    } else {
      where.status = 'approved'
    }
    if (featured) where.isFeatured = true
    if (kategori) where.kategori = kategori
    if (q) {
      where.OR = [
        { namaProduk: { contains: q, mode: 'insensitive' } },
        { deskripsi: { contains: q, mode: 'insensitive' } },
        { cpToko: { contains: q, mode: 'insensitive' } },
      ]
    }

    const items = await db.iklanProduk.findMany({
      where,
      orderBy: [
        { isPremium: 'desc' },
        { isFeatured: 'desc' },
        { createdAt: 'desc' },
      ],
      select: {
        id: true, slug: true,
        cpNama: true, cpToko: true, cpLokasi: true, cpWhatsapp: true,
        namaProduk: true, kategori: true, harga: true, hargaCoret: true,
        deskripsi: true, gambarUrl: true, linkProduk: true,
        linkShopee: true, linkTokopedia: true, linkTiktok: true,
        cpEcommerce: true, cpSosmed: true,
        seoJudul: true, seoH1: true,
        seoKeywordsList: true, seoKeywordsVisible: true,
        status: true, isFeatured: true, isPremium: true, paket: true,
        masterId: true,
        viewCount: true, klikWaCount: true, shareCount: true,
        approvedAt: true, expiresAt: true, createdAt: true,
        videoUrl: true, customBacklinkText: true, customBacklinkUrl: true,
        aiEnhanced: true, imageRotation: true, imageAspect: true,
        scheduledPublishAt: true, cpEmail: true, cpCatatan: true,
        googleIndexed: true, googleRank: true, lastCheckedAt: true, gscSubmittedAt: true,
      },
    })
    return NextResponse.json({ items, count: items.length })
  } catch (e: any) {
    console.error('GET /api/ruangiklan error:', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// POST — CP submit form baru (public) ATAU admin create
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const session = getSession(req.headers.get('cookie'))
    const isAdmin = !!session

    // === CP submit (public) ===
    if (!isAdmin) {
      const required = ['cpNama', 'cpWhatsapp', 'namaProduk', 'kategori', 'deskripsi']
      for (const f of required) {
        if (!body[f] || String(body[f]).trim() === '') {
          return NextResponse.json({ error: `Field ${f} wajib diisi` }, { status: 400 })
        }
      }

      // Generate unique slug
      const baseSlug = slugify(body.namaProduk)
      let slug = baseSlug
      let counter = 1
      while (await db.iklanProduk.findUnique({ where: { slug } })) {
        slug = `${baseSlug}-${counter++}`
      }

      const item = await db.iklanProduk.create({
        data: {
          slug,
          cpNama: String(body.cpNama).trim(),
          cpWhatsapp: String(body.cpWhatsapp).trim().replace(/^0/, '62').replace(/\D/g, ''),
          cpEmail: body.cpEmail?.trim() || null,
          cpToko: body.cpToko?.trim() || null,
          cpEcommerce: body.cpEcommerce?.trim() || null,
          cpSosmed: body.cpSosmed?.trim() || null,
          cpLokasi: body.cpLokasi?.trim() || null,
          cpCatatan: body.cpCatatan?.trim() || null,
          namaProduk: String(body.namaProduk).trim(),
          kategori: String(body.kategori).trim(),
          harga: BigInt(String(body.harga || 0).replace(/[^\d-]/g, '') || '0'),
          hargaCoret: body.hargaCoret ? BigInt(String(body.hargaCoret).replace(/[^\d-]/g, '') || '0') : null,
          stok: Number(body.stok) || 0,
          deskripsi: String(body.deskripsi).trim(),
          gambarUrl: body.gambarUrl?.trim() || null,
          gambarTambahan: body.gambarTambahan ? JSON.stringify(body.gambarTambahan) : null,
          linkProduk: body.linkProduk?.trim() || null,
          linkShopee: body.linkShopee?.trim() || null,
          linkTokopedia: body.linkTokopedia?.trim() || null,
          linkTiktok: body.linkTiktok?.trim() || null,
          linkLazada: body.linkLazada?.trim() || null,
          linkBukalapak: body.linkBukalapak?.trim() || null,
          linkBlibli: body.linkBlibli?.trim() || null,
          paket: body.paket || 'gratis',
          // Premium fields (CP bisa isi, admin verifikasi & aktifkan)
          videoUrl: body.videoUrl?.trim() || null,
          scheduledPublishAt: body.scheduledPublishAt ? new Date(body.scheduledPublishAt) : null,
          floatingWaText: body.floatingWaText?.trim() || null,
          seoJudul: body.seoJudul?.trim() || null,
          seoDeskripsi: body.seoDeskripsi?.trim() || null,
          seoKeywords: body.seoKeywords?.trim() || null,
          seoH1: body.seoH1?.trim() || null,
          seoH2: body.seoH2?.trim() || null,
          seoH3: body.seoH3?.trim() || null,
          seoKeywordsList: body.seoKeywordsList || null,
          seoKeywordsVisible: !!body.seoKeywordsVisible,
          status: 'pending',
        }
      })
      return NextResponse.json({ ok: true, id: item.id, slug: item.slug })
    }

    // === Admin create ===
    const baseSlug = slugify(body.namaProduk || 'iklan')
    let slug = baseSlug
    let counter = 1
    while (await db.iklanProduk.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${counter++}`
    }

    const item = await db.iklanProduk.create({
      data: {
        slug,
        cpNama: body.cpNama || 'Admin',
        cpWhatsapp: body.cpWhatsapp || '620000000000',
        cpEmail: body.cpEmail || null,
        cpToko: body.cpToko || null,
        cpEcommerce: body.cpEcommerce || null,
        cpSosmed: body.cpSosmed || null,
        cpLokasi: body.cpLokasi || null,
        cpCatatan: body.cpCatatan || null,
        namaProduk: body.namaProduk,
        kategori: body.kategori || 'lainnya',
        harga: BigInt(String(body.harga || 0).replace(/[^\d-]/g, '') || '0'),
        hargaCoret: body.hargaCoret ? BigInt(String(body.hargaCoret).replace(/[^\d-]/g, '') || '0') : null,
        stok: Number(body.stok) || 0,
        deskripsi: body.deskripsi || '',
        gambarUrl: body.gambarUrl || null,
        gambarTambahan: body.gambarTambahan ? JSON.stringify(body.gambarTambahan) : null,
        linkProduk: body.linkProduk || null,
        linkShopee: body.linkShopee || null,
        linkTokopedia: body.linkTokopedia || null,
        linkTiktok: body.linkTiktok || null,
        linkLazada: body.linkLazada || null,
        linkBukalapak: body.linkBukalapak || null,
        linkBlibli: body.linkBlibli || null,
        // SEO fields (admin only)
        seoJudul: body.seoJudul || null,
        seoDeskripsi: body.seoDeskripsi || null,
        seoKeywords: body.seoKeywords || null,
        seoH1: body.seoH1 || null,
        seoH2: body.seoH2 || null,
        seoH3: body.seoH3 || null,
        seoKeywordsList: body.seoKeywordsList || null,
        seoKeywordsVisible: !!body.seoKeywordsVisible,
        iklanHooked: body.iklanHooked || null,
        floatingWaText: body.floatingWaText || null,
        closingIklan: body.closingIklan || null,
        backlinkSgm: body.backlinkSgm !== false,
        shareWaText: body.shareWaText || null,
        status: body.status || 'approved',
        isFeatured: !!body.isFeatured,
        isPremium: !!body.isPremium,
        expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
        // Premium-only features
        videoUrl: body.videoUrl || null,
        customBacklinkText: body.customBacklinkText || null,
        customBacklinkUrl: body.customBacklinkUrl || null,
        aiEnhanced: !!body.aiEnhanced,
        imageRotation: Number(body.imageRotation) || 0,
        imageAspect: body.imageAspect || '1:1',
        scheduledPublishAt: body.scheduledPublishAt ? new Date(body.scheduledPublishAt) : null,
      }
    })
    // Ping IndexNow real-time kalau langsung di-approve (admin create dgn status approved)
    let indexNow: unknown = null
    if (item.status === 'approved') indexNow = await pingIklanIndexNow(item.slug)
    return NextResponse.json({ ok: true, id: item.id, slug: item.slug, indexNow })
  } catch (e: any) {
    console.error('POST /api/ruangiklan error:', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// PATCH — admin update (SEO + status)
export async function PATCH(req: NextRequest) {
  try {
    const session = getSession(req.headers.get('cookie'))
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await req.json()
    const { id, ...data } = body
    if (!id) return NextResponse.json({ error: 'id wajib' }, { status: 400 })

    // Allowed fields
    const allowed: any = {}
    const fields = [
      'cpNama', 'cpWhatsapp', 'cpEmail', 'cpToko', 'cpEcommerce', 'cpSosmed', 'cpLokasi', 'cpCatatan',
      'namaProduk', 'kategori', 'harga', 'hargaCoret', 'stok', 'deskripsi',
      'gambarUrl', 'gambarTambahan', 'linkProduk', 'linkShopee', 'linkTokopedia', 'linkTiktok',
      'linkLazada', 'linkBukalapak', 'linkBlibli',
      'seoJudul', 'seoDeskripsi', 'seoKeywords', 'seoH1', 'seoH2', 'seoH3',
      'seoKeywordsList', 'seoKeywordsVisible',
      'iklanHooked', 'floatingWaText', 'closingIklan', 'backlinkSgm', 'shareWaText',
      'status', 'isFeatured', 'isPremium', 'expiresAt',
      'videoUrl', 'customBacklinkText', 'customBacklinkUrl', 'aiEnhanced',
      'imageRotation', 'imageAspect', 'scheduledPublishAt',
      'googleIndexed', 'googleRank', 'lastCheckedAt', 'gscSubmittedAt',
      'paket',
      // Mode Harga (form Batch 4) — sebelumnya TIDAK ada di sini → pilihan
      // Call for Price / Konsultasikan / Range di form edit tidak pernah tersimpan.
      'priceLabel', 'priceMin', 'priceMax',
    ]
    for (const f of fields) {
      if (f in data) {
        if (f === 'gambarTambahan' && Array.isArray(data[f])) {
          allowed[f] = JSON.stringify(data[f])
        } else if (['harga', 'hargaCoret'].includes(f)) {
          allowed[f] = data[f] !== null && data[f] !== undefined && data[f] !== '' ? BigInt(String(data[f]).replace(/[^\d-]/g, '') || '0') : null
        } else if (['priceMin', 'priceMax'].includes(f)) {
          // Range harga (nullable BigInt) — '' / null / string "null" → SQL NULL
          const raw = data[f]
          allowed[f] = (raw === null || raw === undefined || raw === '' || String(raw).trim().toLowerCase() === 'null')
            ? null
            : BigInt(String(raw).replace(/[^\d-]/g, '') || '0')
        } else if (f === 'priceLabel') {
          // FIX bug harga "null": String(null) → "null" (STRING) tersimpan → tampilan
          // harga jadi literal "null". Bersihkan: null/''/'null' → SQL NULL.
          const raw = data[f]
          allowed[f] = (raw === null || raw === undefined || String(raw).trim() === '' || String(raw).trim().toLowerCase() === 'null')
            ? null
            : String(raw).trim()
        } else if (['stok', 'imageRotation', 'googleRank'].includes(f)) {
        } else if (['backlinkSgm', 'isFeatured', 'isPremium', 'aiEnhanced', 'googleIndexed', 'seoKeywordsVisible'].includes(f)) {
          allowed[f] = !!data[f]
        } else if (f === 'expiresAt' || f === 'scheduledPublishAt' || f === 'lastCheckedAt' || f === 'gscSubmittedAt') {
          allowed[f] = data[f] ? new Date(data[f]) : null
        } else {
          allowed[f] = data[f]
        }
      }
    }

    // Auto set approvedAt / rejectedAt
    if (allowed.status === 'approved') allowed.approvedAt = new Date()
    if (allowed.status === 'rejected') allowed.rejectedAt = new Date()

    // Ambil status lama sebelum update — untuk deteksi "baru di-approve" (transisi
    // → approved). Ping IndexNow real-time HANYA saat transisi ini, supaya toggle
    // featured/premium + edit SEO pada iklan yg sudah approved tetap cepat (tidak
    // nunggu ~3s ping). Cron harian 03:00 jadi safety net untuk perubahan lain.
    const before = await db.iklanProduk.findUnique({ where: { id }, select: { status: true } })
    const oldStatus = before?.status

    const updated = await db.iklanProduk.update({
      where: { id },
      data: allowed,
    })
    let indexNow: unknown = null
    if (oldStatus !== 'approved' && updated.status === 'approved') {
      indexNow = await pingIklanIndexNow(updated.slug)
    }
    return NextResponse.json({ ok: true, slug: updated.slug, indexNow })
  } catch (e: any) {
    console.error('PATCH /api/ruangiklan error:', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// DELETE — admin delete
export async function DELETE(req: NextRequest) {
  try {
    const session = getSession(req.headers.get('cookie'))
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const url = new URL(req.url)
    const id = url.searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'id wajib' }, { status: 400 })

    // Master-Slave antar website: hapus iklan ini TIDAK boleh mengganggu data website lain.
    // UNLINK semua slave yang menunjuk ke iklan ini (masterId → null) → slave jadi
    // standalone di website masing-masing; barulah hapus iklan terpilih.
    await db.product.updateMany({ where: { masterId: id }, data: { masterId: null } }).catch(() => {})
    await db.iklanProduk.updateMany({ where: { masterId: id }, data: { masterId: null } }).catch(() => {})
    await db.iklanProduk.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    console.error('DELETE /api/ruangiklan error:', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
