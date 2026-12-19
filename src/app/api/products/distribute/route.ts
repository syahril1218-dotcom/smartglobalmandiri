import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

/**
 * Master-Slave produk antar website.
 *
 * Konsep: produk di-INPUT di 1 website (master), lalu "ditarik" ke website lain
 * (slave) — muncul di semua website walau input sekali. Tiap slave punya row
 * sendiri (masterId → id master) sehingga SEO+AI bisa di-generate/edit per
 * dashboard tanpa mengubah master → judul & isi iklan TIDAK SAMA antar situs.
 *
 * TARGET SITES:
 *   'sgm'       → Product (siteId=null)      — master SGM utama
 *   'cariruang' → Product (siteId='cariruang')
 *   'otohub'    → Product (siteId='otohub')
 *   'ruangiklan'→ IklanProduk                — marketplace iklan
 *
 * Sumber bisa Product (SGM/CariRuang/OtoHub) ATAU IklanProduk (Ruang Iklan) —
 * distribusi dua arah sesuai permintaan ("atau berlaku sebaliknya").
 */

type Target = 'sgm' | 'cariruang' | 'otohub' | 'ruangiklan'

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70) || 'produk'
}

async function uniqueProductSlug(base: string): Promise<string> {
  let slug = base
  let c = 1
  while (await db.product.findUnique({ where: { slug } })) slug = `${base}-${(c++).toString(36)}`
  return slug
}

async function uniqueIklanSlug(base: string): Promise<string> {
  let slug = base
  let c = 1
  while (await db.iklanProduk.findUnique({ where: { slug } })) slug = `${base}-${(c++).toString(36)}`
  return slug
}

// GET — peta master→jumlah slave (untuk badge 👑/🔗 di dashboard) ATAU daftar slave satu master.
export async function GET(req: NextRequest) {
  try {
    const masterId = req.nextUrl.searchParams.get('masterId')
    if (masterId) {
      const [productSlaves, iklanSlaves] = await Promise.all([
        db.product.findMany({
          where: { masterId },
          select: { id: true, name: true, siteId: true, slug: true },
        }),
        db.iklanProduk.findMany({
          where: { masterId },
          select: { id: true, namaProduk: true, slug: true },
        }),
      ])
      return NextResponse.json({
        products: productSlaves.map(p => ({ ...p, site: p.siteId || 'sgm' })),
        iklan: iklanSlaves.map(i => ({ ...i, site: 'ruangiklan' })),
      })
    }
    // Peta untuk badge: masterId → jumlah slave (gabung Product + IklanProduk).
    const [pg, ig] = await Promise.all([
      db.product.groupBy({ by: ['masterId'], _count: { _all: true }, where: { masterId: { not: null } } }),
      db.iklanProduk.groupBy({ by: ['masterId'], _count: { _all: true }, where: { masterId: { not: null } } }),
    ])
    const map: Record<string, number> = {}
    for (const g of pg) if (g.masterId) map[g.masterId] = (map[g.masterId] || 0) + g._count._all
    for (const g of ig) if (g.masterId) map[g.masterId] = (map[g.masterId] || 0) + g._count._all
    return NextResponse.json({ map })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// POST — distribusikan produk master ke situs target (buat slave idempotent).
export async function POST(req: NextRequest) {
  try {
    const session = getSession(req.headers.get('cookie'))
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await req.json()
    const sourceType: 'product' | 'iklan' = body.sourceType === 'iklan' ? 'iklan' : 'product'
    const id: string = body.id
    const targets: Target[] = Array.isArray(body.targets) ? body.targets : []
    if (!id || targets.length === 0) {
      return NextResponse.json({ error: 'id dan targets wajib' }, { status: 400 })
    }

    const created: Array<{ site: string; kind: string; name: string }> = []
    const skipped: string[] = []

    if (sourceType === 'product') {
      const master = await db.product.findUnique({
        where: { id },
        include: { category: { select: { name: true } } },
      })
      if (!master) return NextResponse.json({ error: 'Produk master tidak ditemukan' }, { status: 404 })
      const sourceSite: Target = (master.siteId as Target) || 'sgm'
      const base = slugify(master.name)

      for (const target of targets) {
        if (target === sourceSite) { skipped.push(target); continue }

        if (target === 'ruangiklan') {
          // Product → IklanProduk (slave di Ruang Iklan). Kategori dipetakan dgn nama
          // kategori master (kalau tidak ada kategori ruangiklan yg cocok → 'lainnya').
          const exists = await db.iklanProduk.findFirst({ where: { masterId: master.id } })
          if (exists) { skipped.push(target); continue }
          const catName = master.category?.name || 'lainnya'
          const riCat = await db.category.findFirst({
            where: { siteId: 'ruangiklan', isActive: true, name: { equals: catName, mode: 'insensitive' } },
          })
          const slug = await uniqueIklanSlug(base)
          const slave = await db.iklanProduk.create({
            data: {
              slug,
              cpNama: master.cpNama || 'SGM Store',
              cpWhatsapp: master.cpWhatsapp || '620000000000',
              cpEmail: master.cpEmail,
              cpToko: master.cpToko || 'SGM Store',
              cpEcommerce: master.cpEcommerce,
              cpSosmed: master.cpSosmed,
              cpLokasi: master.cpLokasi || master.location,
              cpCatatan: `Ditarik (slave) dari master ${sourceSite}: ${master.name}`,
              namaProduk: master.name,
              kategori: riCat?.name || 'lainnya',
              harga: master.price,
              hargaCoret: master.originalPrice,
              priceLabel: master.priceLabel,
              priceMin: master.priceMin,
              priceMax: master.priceMax,
              stok: master.stock,
              deskripsi: master.description || master.shortDesc || master.name,
              gambarUrl: master.imageUrl,
              gambarTambahan: master.images,
              // SEO diangkos kosong — di-generate via AI per dashboard supaya unik antar situs.
              status: 'approved',
              paket: 'gratis',
              masterId: master.id,
            },
          })
          created.push({ site: 'ruangiklan', kind: 'iklan', name: slave.namaProduk })
        } else {
          // Product → Product (SGM/CariRuang/OtoHub). SEO kosong — edit per dashboard.
          const exists = await db.product.findFirst({ where: { masterId: master.id, siteId: target === 'sgm' ? null : target } })
          if (exists) { skipped.push(target); continue }
          const siteSuffix = target === 'sgm' ? 'sgm' : target
          const slug = await uniqueProductSlug(`${base}-${siteSuffix}`)
          const slave = await db.product.create({
            data: {
              name: master.name,
              slug,
              description: master.description,
              shortDesc: master.shortDesc,
              price: master.price,
              originalPrice: master.originalPrice,
              priceLabel: master.priceLabel,
              priceMin: master.priceMin,
              priceMax: master.priceMax,
              imageUrl: master.imageUrl,
              images: master.images,
              stock: master.stock,
              location: master.location,
              tipe: master.tipe,
              brand: master.brand,
              spesifikasi: master.spesifikasi,
              cpNama: master.cpNama,
              cpWhatsapp: master.cpWhatsapp,
              cpEmail: master.cpEmail,
              cpToko: master.cpToko,
              cpEcommerce: master.cpEcommerce,
              cpSosmed: master.cpSosmed,
              cpLokasi: master.cpLokasi,
              isActive: true,
              categoryId: master.categoryId,
              siteId: target === 'sgm' ? null : target,
              masterId: master.id,
            },
          })
          created.push({ site: target, kind: 'product', name: slave.name })
        }
      }
    } else {
      // === Sumber IklanProduk (Ruang Iklan) → Product slave di situs lain ===
      const master = await db.iklanProduk.findUnique({ where: { id } })
      if (!master) return NextResponse.json({ error: 'Iklan master tidak ditemukan' }, { status: 404 })
      const sourceSite: Target = 'ruangiklan'
      const base = slugify(master.namaProduk)

      // Map kategori ruangiklan → kategori global Product: cari Category global dgn nama sama.
      const globalCat = await db.category.findFirst({
        where: { siteId: null, isActive: true, name: { equals: master.kategori, mode: 'insensitive' } },
      })
      const fallbackCat = globalCat || (await db.category.findFirst({ where: { siteId: null, isActive: true }, orderBy: { id: 'asc' } }))

      for (const target of targets) {
        if (target === sourceSite) { skipped.push(target); continue }
        const exists = await db.product.findFirst({ where: { masterId: master.id, siteId: target === 'sgm' ? null : target } })
        if (exists) { skipped.push(target); continue }
        const siteSuffix = target === 'sgm' ? 'sgm' : target
        const slug = await uniqueProductSlug(`${base}-${siteSuffix}`)
        const slave = await db.product.create({
          data: {
            name: master.namaProduk,
            slug,
            description: master.deskripsi,
            price: master.harga,
            originalPrice: master.hargaCoret,
            priceLabel: master.priceLabel,
            priceMin: master.priceMin,
            priceMax: master.priceMax,
            imageUrl: master.gambarUrl,
            images: master.gambarTambahan,
            stock: master.stok,
            location: master.cpLokasi,
            cpNama: master.cpNama,
            cpWhatsapp: master.cpWhatsapp,
            cpEmail: master.cpEmail,
            cpToko: master.cpToko,
            cpEcommerce: master.cpEcommerce,
            cpSosmed: master.cpSosmed,
            cpLokasi: master.cpLokasi,
            isActive: true,
            categoryId: fallbackCat?.id || 1,
            siteId: target === 'sgm' ? null : target,
            masterId: master.id,
          },
        })
        created.push({ site: target, kind: 'product', name: slave.name })
      }
    }

    return NextResponse.json({ ok: true, created, skipped })
  } catch (e: any) {
    console.error('POST /api/products/distribute error:', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
