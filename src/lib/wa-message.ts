/**
 * WhatsApp inquiry message builder per segmen.
 *
 * Format universal (sesuai permintaan user):
 *   "Halo [Segmen], saya tertarik dengan [PRODUCT] yang saya lihat di [Segmen],
 *    link [FULL_URL]. Apakah masih tersedia?"
 *
 * - Link halaman SELALU disertakan (ditambahkan otomatis kalau custom text belum ada link).
 * - Produk dinamis sesuai item yang diklik.
 * - Greeting per-site dari registry sub-sites.ts: "Halo Ruang Iklan" / "Halo CariRuang" / "Halo OtoHub".
 *   (Revisi: sebelumnya "Halo ruang iklan..." lowercase — sekarang capitalized per-site, sesuai spec Bab 6.)
 * - Berlaku di semua chat WhatsApp: ruang iklan, produk SGM, artikel, kartu nama, CariRuang, OtoHub.
 * - CC admin (ADMIN_WA) via server-side broadcast (api/broadcast) — BUKAN field WA, tetap hidden customer.
 *
 * PURE untuk client — hanya import sub-sites.ts (pure, no db). Aman dipakai di 'use client'.
 */
import { getSubSite, subSiteItemUrl } from './sub-sites'

export const SITE_URL = 'https://smartglobalmandiri.com'

/** Nomor WA admin SGM — penerima CC (monitor percakapan marketplace). Hidden dari customer.
 *  Implementasi CC: server-side broadcast (lihat src/app/api/broadcast + lib/broadcast.ts). */
export const ADMIN_WA = '6282122154618'

/**
 * Pastikan pesan WA selalu mengandung link halaman.
 * - Kalau customText kosong → pakai defaultText (sudah berisi link).
 * - Kalau customText sudah mengandung URL (http) → pakai apa adanya.
 * - Kalau customText tidak ada link → append " link {url}" di akhir.
 */
function withLink(customText: string | null | undefined, defaultText: string, url: string): string {
  const t = customText?.trim()
  if (!t) return defaultText
  if (/https?:\/\//i.test(t)) return t
  return `${t} link ${url}`
}

/**
 * Pesan WA per-site (Ruang Iklan / CariRuang / OtoHub). Greeting + nama site dari registry.
 * URL = `${SITE_URL}/{siteSlug}/{slug}` (subSiteItemUrl). Site tidak terdaftar → fallback slug.
 *
 * Format:
 *   "Halo [SiteName], saya tertarik dengan [produk] yang saya lihat di [SiteName],
 *    link [url]. Apakah masih tersedia?"
 */
export function waSiteText(
  siteSlug: string,
  namaProduk: string,
  slug: string,
  custom?: string | null,
): string {
  const site = getSubSite(siteSlug)
  const url = subSiteItemUrl(siteSlug, slug)
  const siteName = site?.name ?? siteSlug
  const greeting = site?.greeting ?? `Halo ${siteName}`
  return withLink(
    custom,
    `${greeting}, saya tertarik dengan ${namaProduk} yang saya lihat di ${siteName}, link ${url}. Apakah masih tersedia?`,
    url,
  )
}

/** Ruang Iklan detail — pesan ke CP (calon penjual). Wrapper waSiteText('ruangiklan').
 *  Caller lama (detail-client.tsx, promo-produk-client.tsx) tetap jalan — signature sama. */
export function waIklanText(namaProduk: string, slug: string, custom?: string | null): string {
  return waSiteText('ruangiklan', namaProduk, slug, custom)
}

/** CariRuang detail — pesan ke CP seller properti. */
export function waCariRuangText(namaProduk: string, slug: string, custom?: string | null): string {
  return waSiteText('cariruang', namaProduk, slug, custom)
}

/** OtoHub detail — pesan ke CP seller kendaraan. */
export function waOtoHubText(namaProduk: string, slug: string, custom?: string | null): string {
  return waSiteText('otohub', namaProduk, slug, custom)
}

/** Ruang Iklan contoh produk — pesan ke SGM. (URL pattern /contoh/ — tidak lewat waSiteText.) */
export function waIklanContohText(name: string, slug: string): string {
  const url = `${SITE_URL}/ruangiklan/contoh/${slug}`
  return `Halo Ruang Iklan, saya tertarik dengan ${name} yang saya lihat di Ruang Iklan (contoh), link ${url}. Apakah masih tersedia?`
}

/** Produk SGM (katalog sendiri) — pesan ke SGM Store. (Tidak direvisi — tetap seperti versi lama.) */
export function waProdukText(name: string, slug: string): string {
  const url = `${SITE_URL}/produk/${slug}`
  return `Halo produk SGM..., saya tertarik dengan ${name} yang saya lihat di Produk SGM, link ${url}. Apakah masih tersedia?`
}

/** Artikel — tanya produk setelah baca artikel. */
export function waArtikelText(title: string, slug: string): string {
  const url = `${SITE_URL}/artikel/${slug}`
  return `Halo SGM Store, saya mau tanya produk setelah baca artikel "${title}", link ${url}. Apakah masih tersedia?`
}

/** Kartu Nama Digital — perpanjangan/info kartu. */
export function waKartuText(slug: string): string {
  const url = `${SITE_URL}/card/${slug}`
  return `Halo SGM Store, saya mau info perpanjangan kartu nama digital saya, link ${url}. Apakah masih tersedia?`
}

/** Ruang Iklan list page — generic (tanpa produk spesifik). */
export function waRuangIklanGenericText(): string {
  return `Halo Ruang Iklan, saya mau tanya produk di Ruang Iklan, link ${SITE_URL}/ruangiklan. Apakah masih tersedia?`
}

/** Homepage — generic. */
export function waHomeText(): string {
  return `Halo SGM Store, saya mau tanya produk, link ${SITE_URL}. Apakah masih tersedia?`
}
