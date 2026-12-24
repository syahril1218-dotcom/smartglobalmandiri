/**
 * Sub-site registry (PURE — no DB/server deps, safe untuk client & server).
 *
 * Sumber kebenaran untuk branding per sub-site: Ruang Iklan, CariRuang, OtoHub.
 * Dipakai oleh:
 *   - wa-message.ts      → greeting prefix + link WA per-site
 *   - app/[siteSlug]     → generateMetadata (favicon, themeColor, OG, JSON-LD WebSite/Organization/Breadcrumb)
 *   - admin products     → filter + form site selector + panel revisi
 *   - sitemap            → URL per-site
 *
 * Aditif — tidak mengubah site-config.ts (SiteConfig utama tetap). Spec Bab 7.2/7.5/7.9.
 *
 * WAJIB DIREFRESH BERSAMA: prisma Site table (slug/name/greeting/favicon/ogImage/gradient/category).
 * DB Site = sumber dinamis (admin bisa tambah site on-the-fly); registry ini = fallback statis
 * untuk render client + default branding kalau Site row belum di-seed.
 */
export type SubSiteSlug = 'ruangiklan' | 'cariruang' | 'otohub'

export interface SubSiteTheme {
  /** slug route — juga PK Site table di DB */
  slug: SubSiteSlug | string
  /** display name + SERP site name (e.g. 'CariRuang') */
  name: string
  /** WebSite schema name + base <title> (e.g. 'CariRuang | Smart Global Mandiri') */
  siteNameSERP: string
  /** WebSite schema alternateName */
  alternateName?: string
  /** OG / meta description fallback */
  tagline: string
  /** WA prefix (e.g. 'Halo CariRuang') */
  greeting: string
  /** route path (e.g. '/cariruang') */
  path: string
  /** favicon rel icon (e.g. '/favicons/cariruang.svg') */
  favicon: string
  /** og:image (e.g. '/og/cariruang.png') */
  ogImage: string
  /** huruf monogram untuk crest SVG (e.g. 'C') */
  monogram: string
  /** [from, to] hex — dipakai untuk theme-color meta + crest SVG gradient */
  gradient: [string, string]
  /** tailwind gradient classes (e.g. 'from-teal-600 via-emerald-700 to-cyan-900') */
  gradientClass: string
  /** kategori untuk filter admin + sitemap */
  category: 'iklan' | 'properti' | 'otomotif' | string
}

/** Domain publik utama (sama dengan SITE_URL di wa-message.ts + domain di site-config.ts). */
export const PUBLIC_BASE_URL = 'https://smartglobalmandiri.com'

/**
 * Registry statis (fallback). Admin bisa tambah Site baru via DB — saat itu,
 * merge DB rows ke registry ini di layer server (lihat getSubSitesFromDB di admin route).
 * Urutan = urutan default di admin site switcher.
 */
export const SUB_SITES: Record<string, SubSiteTheme> = {
  ruangiklan: {
    slug: 'ruangiklan',
    name: 'Ruang Iklan',
    siteNameSERP: 'Ruang Iklan | Smart Global Mandiri',
    alternateName: 'Ruang Iklan SGM',
    tagline:
      'Pasang iklan online — produk, jasa, properti, otomotif. WA langsung ke seller, SEO optimal.',
    greeting: 'Halo Ruang Iklan',
    path: '/ruangiklan',
    favicon: '/favicons/ruangiklan.svg',
    ogImage: '/og/ruangiklan.png',
    monogram: 'R',
    gradient: ['#4f46e5', '#7c3aed'],
    gradientClass: 'from-indigo-600 via-purple-600 to-violet-700',
    category: 'iklan',
  },
  cariruang: {
    slug: 'cariruang',
    name: 'CariRuang',
    siteNameSERP: 'CariRuang | Smart Global Mandiri',
    alternateName: 'CariRuang SGM',
    tagline:
      'Marketplace properti Smart Global Mandiri — rumah, tanah, ruko, komersial. WA langsung ke pemilik/agen.',
    greeting: 'Halo CariRuang',
    path: '/cariruang',
    favicon: '/favicons/cariruang.svg',
    ogImage: '/og/cariruang.png',
    monogram: 'C',
    gradient: ['#0f766e', '#0a2a2a'],
    gradientClass: 'from-teal-600 via-emerald-700 to-cyan-900',
    category: 'properti',
  },
  otohub: {
    slug: 'otohub',
    name: 'OtoHub',
    siteNameSERP: 'OtoHub | Smart Global Mandiri',
    alternateName: 'OtoHub SGM',
    tagline:
      'Marketplace otomotif Smart Global Mandiri — motor, mobil, suku cadang. WA langsung ke seller.',
    greeting: 'Halo OtoHub',
    path: '/otohub',
    favicon: '/favicons/otohub.svg',
    ogImage: '/og/otohub.png',
    monogram: 'O',
    gradient: ['#b45309', '#1f2937'],
    gradientClass: 'from-amber-600 via-orange-700 to-gray-800',
    category: 'otomotif',
  },
}

/** Ambil tema sub-site by slug (null kalau tidak terdaftar di registry statis). */
export function getSubSite(slug: string): SubSiteTheme | null {
  return SUB_SITES[slug] ?? null
}

/** Semua sub-site terdaftar (admin site switcher + sitemap). */
export function allSubSites(): SubSiteTheme[] {
  return Object.values(SUB_SITES)
}

/** Validasi slug sub-site (guard route generik /[siteSlug]). */
export function isSubSiteSlug(slug: string): boolean {
  return slug in SUB_SITES
}

/** URL publik absolut sub-site (og:url + WA link + JSON-LD url). */
export function subSiteUrl(slug: string): string {
  const s = getSubSite(slug)
  return s ? `${PUBLIC_BASE_URL}${s.path}` : PUBLIC_BASE_URL
}

/** URL publik absolut item di sub-site: /{siteSlug}/{itemSlug}. */
export function subSiteItemUrl(siteSlug: string, itemSlug: string): string {
  return `${subSiteUrl(siteSlug)}/${itemSlug}`
}

/**
 * Path publik PRODUK (model Product) — satu aturan untuk semua tempat (sitemap, IndexNow,
 * link admin, KND). Produk sub-site cariruang/otohub → /{siteId}/{slug}; lainnya → /produk/{slug}.
 * `siteId='ruangiklan'` tidak punya route produk (/ruangiklan/[slug] = IklanProduk) → /produk/.
 * (Dipakai juga /produk/[slug] redirect 308 + metadata noindex/canonical.)
 */
export function productPublicPath(p: { siteId?: string | null; slug: string }): string {
  return p.siteId && p.siteId !== 'ruangiklan' ? `/${p.siteId}/${p.slug}` : `/produk/${p.slug}`
}

/** theme-color untuk <meta name="theme-color"> (gradient start). */
export function subSiteThemeColor(slug: string): string {
  return getSubSite(slug)?.gradient[0] ?? '#1e3a8a'
}

/** Bangun wa.me link dari nomor (628xxx / 08xxx / +62) + text pre-filled. PURE — aman client. */
export function waMeLink(phone: string, text: string): string {
  const clean = (phone || '').replace(/[^\d]/g, '').replace(/^0/, '62')
  return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`
}
