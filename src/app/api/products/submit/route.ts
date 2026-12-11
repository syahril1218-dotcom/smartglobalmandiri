import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { safePrice, safeBigIntField, createProductSafe } from '@/lib/safe-price'

/**
 * POST /api/products/submit — CP (Contact Person) submit produk BARU ke sub-site
 * (CariRuang / OtoHub). PUBLIC (tanpa login) — sama seperti /api/ruangiklan POST
 * untuk Ruang Iklan, tapi tulis ke tabel Product (bukan IklanProduk) supaya masuk
 * antrian approval AdminMultiSite (isActive=false → pending review).
 *
 * Flow: CP isi form /{site}/pasang-iklan → submit ke sini → Product dibuat dgn
 * siteId + isActive=false → admin buka dashboard sub-site → approve (isActive=true)
 * → produk tayang di /{site} + ping IndexNow (saat transisi → active, di PATCH [id]).
 *
 * Spec: Sub-site CP self-service submission (paritas dgn Ruang Iklan pasang-iklan).
 */
export const dynamic = 'force-dynamic'
export const maxDuration = 10

const ALLOWED_SITES = ['cariruang', 'otohub'] as const
type AllowedSite = (typeof ALLOWED_SITES)[number]

function slugify(s: string): string {
  return s.toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    // === siteId wajib + whitelist (hanya sub-site yg punya pasang-iklan form) ===
    const siteId = String(body.siteId || '').trim()
    if (!ALLOWED_SITES.includes(siteId as AllowedSite)) {
      return NextResponse.json({ error: 'Site tidak valid' }, { status: 400 })
    }

    // === Validasi field wajib ===
    const required = ['cpNama', 'cpWhatsapp', 'name', 'description'] as const
    for (const f of required) {
      if (!body[f] || String(body[f]).trim() === '') {
        return NextResponse.json({ error: `Field ${f} wajib diisi` }, { status: 400 })
      }
    }
    if (String(body.description).trim().length < 30) {
      return NextResponse.json({ error: 'Deskripsi minimal 30 karakter' }, { status: 400 })
    }
    // WA: bersihkan ke format 62xxx
    const cpWhatsapp = String(body.cpWhatsapp).trim().replace(/^0/, '62').replace(/\D/g, '')
    if (cpWhatsapp.length < 9) {
      return NextResponse.json({ error: 'Nomor WhatsApp tidak valid' }, { status: 400 })
    }

    // === Honeypot anti-spam (field tersembunyi — bot isi → reject) ===
    if (body.website) {
      return NextResponse.json({ error: 'Spam terdeteksi' }, { status: 400 })
    }

    // === categoryId: pakai yg dipilih, atau findOrCreate default "Umum" per-site ===
    let categoryId = Number(body.categoryId) || 0
    if (!categoryId || isNaN(categoryId)) {
      const fallbackSlug = `${siteId}-umum`
      let cat = await db.category.findUnique({ where: { slug: fallbackSlug } })
      if (!cat) {
        // Buat kategori default untuk site (id = max+1)
        const max = await db.category.aggregate({ _max: { id: true } })
        const newId = (max._max.id || 0) + 1
        cat = await db.category.create({
          data: { id: newId, name: 'Umum', slug: fallbackSlug, siteId, isActive: true, order: newId },
        })
      }
      categoryId = cat.id
    } else {
      // validasi category exists
      const exists = await db.category.findUnique({ where: { id: categoryId } })
      if (!exists) {
        return NextResponse.json({ error: 'Kategori tidak ditemukan' }, { status: 400 })
      }
    }

    // === Price handling: priceLabel (CALL) > numeric price. Harga properti/mobil
    // mewah sering > Rp 2,147 Miliar (Int overflow) → simpan sebagai priceLabel
    // string (formatIDR) + price=0. Lihat safe-price.ts. ===
    const safe = safePrice(body.price, body.priceLabel)

    // === Generate unique slug ===
    const baseSlug = slugify(body.name)
    let slug = `${baseSlug}-${siteId.slice(0, 2)}`
    let counter = 1
    while (await db.product.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${siteId.slice(0, 2)}-${counter++}`
    }

    // === Create Product (isActive=false = pending admin approval) ===
    const product = await createProductSafe(db, {
      data: {
        name: String(body.name).trim(),
        slug,
        description: String(body.description).trim(),
        shortDesc: body.shortDesc?.trim()?.slice(0, 160) || null,
        price: safe.price,
        priceLabel: safe.priceLabel,
        priceMin: safeBigIntField(body.priceMin),
        priceMax: safeBigIntField(body.priceMax),
        originalPrice: safeBigIntField(body.originalPrice),
        imageUrl: body.imageUrl?.trim() || null,
        stock: Number(body.stock) || 0,
        categoryId,
        keywords: body.keywords?.trim() || null,
        location: body.cpLokasi?.trim() || body.location?.trim() || null,
        // SEO (opsional diisi CP, admin bisa edit ulang)
        seoTitle: body.seoTitle?.trim() || null,
        seoDescription: body.seoDescription?.trim() || null,
        // CP data
        cpNama: String(body.cpNama).trim(),
        cpWhatsapp,
        cpEmail: body.cpEmail?.trim() || null,
        cpToko: body.cpToko?.trim() || null,
        cpEcommerce: body.cpEcommerce?.trim() || null,
        cpSosmed: body.cpSosmed?.trim() || null,
        cpLokasi: body.cpLokasi?.trim() || null,
        cpCatatan: body.cpCatatan?.trim() || null,
        gambarTambahan: body.gambarTambahan ? JSON.stringify(body.gambarTambahan) : null,
        // Site scope + pending
        siteId,
        isActive: false,   // ← pending review (admin approve via dashboard)
        isFeatured: false,
        isPremium: false,
        tipe: body.tipe?.trim() || null,
        brand: body.cpToko?.trim() || null,
      },
    }, safe)

    return NextResponse.json({
      ok: true,
      id: product.id,
      slug: product.slug,
      status: 'pending',
      message: 'Produk terkirim. Admin akan review dalam < 24 jam.',
    })
  } catch (e: any) {
    console.error('POST /api/products/submit error:', e)
    return NextResponse.json({ error: e.message || 'Gagal submit produk' }, { status: 500 })
  }
}
