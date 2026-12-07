import { NextResponse } from 'next/server'
import { getShowcaseItems, seoImageInfo, tierOf } from '@/app/ruangiklan/showcase-data'

export const dynamic = 'force-dynamic'
export const revalidate = 0

const ORIGIN = 'https://smartglobalmandiri.com'

// GET /api/ruangiklan/showcase
// Mengembalikan SEMUA produk yang tampil di /ruangiklan (sgm katalog + iklan seller + dummy),
// lengkap dengan info SEO indexability gambar (url | base64 | none) supaya bisa di-inspect
// di Google Search Console. Dipakai oleh admin Ruang Iklan → tab "Galeri Showcase (SEO)".
export async function GET() {
  const items = await getShowcaseItems()

  const enriched = items.map(it => {
    const seo = seoImageInfo(it.imageUrl)
    // publicUrl = URL halaman tempat produk ini tampil (untuk submit/inspect di GSC).
    // dummy tidak punya halaman sendiri → arahkan ke galeri /ruangiklan.
    const path =
      it.source === 'iklan' ? `/ruangiklan/${it.slug}` :
      it.source === 'sgm' ? `/produk/${it.slug}` :
      '/ruangiklan'
    return {
      ...it,
      tier: tierOf(it),
      imageType: seo.imageType,
      indexable: seo.indexable,
      seoNote: seo.note,
      publicUrl: `${ORIGIN}${path}`,
    }
  })

  const summary = {
    total: enriched.length,
    indexable: enriched.filter(i => i.indexable).length,
    base64: enriched.filter(i => i.imageType === 'base64').length,
    none: enriched.filter(i => i.imageType === 'none').length,
    premium: enriched.filter(i => i.tier === 'premium').length,
    featured: enriched.filter(i => i.tier === 'featured').length,
    gratis: enriched.filter(i => i.tier === 'gratis').length,
  }

  return NextResponse.json({ items: enriched, summary })
}
