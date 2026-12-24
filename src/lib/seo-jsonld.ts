/**
 * JSON-LD Product — bagian `offers` yang JUJUR + helper URL gambar. Tanpa DB.
 *
 * Latar: /produk/[slug] dulu menulis `price: 1` saat harga produk 0 ("Call for Price"). Google
 * mensyaratkan data terstruktur sama dengan isi yang terlihat pembaca; harga yang tidak tampil
 * di halaman = data menyesatkan (bisa dibuang dari hasil kaya). Pedoman Google utk structured data:
 * markup harus menggambarkan konten yang memang ada di halaman.
 *
 * Aturan offers di sini (urut):
 *   1. label harga terisi ("Konsultasikan", "CALL", …) → PriceSpecification tanpa angka.
 *   2. harga range (min & max > 0) dan `range` dipanggil pemanggil → AggregateOffer lowPrice/highPrice.
 *   3. harga > 0 → Offer.price.
 *   4. selain itu → PriceSpecification "Call for Price" (tanpa mengarang angka).
 */

const CALL_TEXT = 'Call for Price'

export type OfferPrice = {
  price?: number | bigint | string | null
  priceMin?: number | bigint | string | null
  priceMax?: number | bigint | string | null
  priceLabel?: string | null
}

export type OfferInput = OfferPrice & {
  /** URL halaman penawaran (canonical). */
  url?: string
  inStock?: boolean
  sellerName?: string | null
  /** true = halaman sub-site menampilkan rentang harga → boleh AggregateOffer. */
  range?: boolean
}

const num = (v: number | bigint | string | null | undefined): number => {
  const n = Number(v ?? 0)
  return Number.isFinite(n) ? n : 0
}

/** 'null' string (bug lama String(null)) & kosong → dianggap tidak ada label. */
export function cleanPriceLabel(v: unknown): string | null {
  const s = String(v ?? '').trim()
  return !s || s.toLowerCase() === 'null' ? null : s
}

/** URL gambar hanya kalau http(s) mutlak — data:base64 tidak bisa diambil crawler. */
export function httpImageUrl(u: unknown): string | null {
  const s = String(u ?? '')
  return /^https?:\/\/\S+$/i.test(s) ? s : null
}

/** URL http(s) dari beberapa sumber (data: dilewati), tanpa duplikat. */
export function httpImageUrls(urls: unknown[]): string[] {
  const out: string[] = []
  for (const u of urls) {
    const s = httpImageUrl(u)
    if (s && !out.includes(s)) out.push(s)
  }
  return out
}

/** `offers` JSON-LD sesuai harga yang tampil di halaman (lihat aturan di atas). */
export function productOffers(o: OfferInput): Record<string, unknown> {
  const label = cleanPriceLabel(o.priceLabel)
  const min = num(o.priceMin)
  const max = num(o.priceMax)
  const price = num(o.price)

  const base: Record<string, unknown> = {
    '@type': 'Offer',
    priceCurrency: 'IDR',
    availability: o.inStock === false ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
    itemCondition: 'https://schema.org/NewCondition',
  }
  if (o.url) base.url = o.url
  if (o.sellerName) base.seller = { '@type': 'Organization', name: o.sellerName }

  if (label) {
    base.priceSpecification = { '@type': 'PriceSpecification', priceCurrency: 'IDR', description: label }
    return base
  }
  if (o.range && min > 0 && max > 0) {
    return { ...base, '@type': 'AggregateOffer', lowPrice: Math.min(min, max), highPrice: Math.max(min, max) }
  }
  if (price > 0) {
    base.price = price
    return base
  }
  base.priceSpecification = { '@type': 'PriceSpecification', priceCurrency: 'IDR', description: CALL_TEXT }
  return base
}
