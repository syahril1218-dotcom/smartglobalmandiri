/** Site-wide configuration loaded from DB settings + site content. */
import { db } from './db'

export interface SiteConfig {
  siteName: string
  siteTagline: string
  whatsappNumber: string   // E.164 format: 628xxx
  whatsappDisplay: string  // Display format: 0821-xxx
  contactPhone: string     // 0821-xxx
  contactEmail: string
  domain: string           // smartglobalmandiri.com (existing domain)
  heroSlides: Array<{
    title: string
    subtitle: string
    cta: string
    bg: string
    emoji: string
  }>
  footerFeatures: Array<{
    id: string
    title: string
    description: string | null
    icon: string | null
    bgColor: string | null
    order: number
  }>
}

const DEFAULT_CONFIG: SiteConfig = {
  siteName: 'PT. Smart Global Mandiri',
  siteTagline: 'Solusi Lengkap Kebutuhan Anda',
  whatsappNumber: '6282122154618',
  whatsappDisplay: '0821-2215-4618',
  contactPhone: '082122154618',
  contactEmail: 'smartglobalmandiri@gmail.com',
  domain: 'smartglobalmandiri.com',
  heroSlides: [
    {
      title: 'PT. SMART GLOBAL MANDIRI',
      subtitle: 'Solusi Lengkap Kebutuhan Rumah, Kantor & Bisnis Anda',
      cta: 'Jelajahi Produk',
      bg: 'from-cyan-500 via-blue-600 to-purple-600',
      emoji: '🚀',
    },
    {
      title: 'SMART SECURITY & COMMUNICATION',
      subtitle: 'CCTV, Smart Door Lock, PABX, Intercom, Nursecall — Garansi Resmi',
      cta: 'Lihat Produk',
      bg: 'from-indigo-600 via-blue-600 to-cyan-500',
      emoji: '🛡️',
    },
    {
      title: 'PRODUK UNGGULAN LOKAL',
      subtitle: 'Ina Cookies, Rendang Padang, Gamis Premium — Kualitas Terjamin',
      cta: 'Belanja Sekarang',
      bg: 'from-purple-600 via-pink-500 to-orange-400',
      emoji: '🌿',
    },
  ],
  footerFeatures: [],
}

let cachedConfig: SiteConfig | null = null
let cacheTime = 0
const CACHE_TTL = 60_000 // 1 minute

/** Load site config from DB settings (cached). */
export async function getSiteConfig(): Promise<SiteConfig> {
  if (cachedConfig && Date.now() - cacheTime < CACHE_TTL) {
    return cachedConfig
  }
  try {
    const settings = await db.setting.findMany()
    const map: Record<string, string> = {}
    for (const s of settings) map[s.key] = s.value

    const heroContent = await db.siteContent.findUnique({ where: { section: 'hero' } })
    const heroSlides = heroContent ? JSON.parse(heroContent.data).slides : DEFAULT_CONFIG.heroSlides

    const footerItems = await db.footerItem.findMany({
      where: { type: 'feature', isActive: true },
      orderBy: { order: 'asc' },
    })

    cachedConfig = {
      ...DEFAULT_CONFIG,
      siteName: map.site_name || DEFAULT_CONFIG.siteName,
      siteTagline: map.site_tagline || DEFAULT_CONFIG.siteTagline,
      whatsappNumber: map.whatsapp_number || DEFAULT_CONFIG.whatsappNumber,
      contactEmail: map.contact_email || DEFAULT_CONFIG.contactEmail,
      contactPhone: map.contact_phone || DEFAULT_CONFIG.contactPhone,
      whatsappDisplay: formatPhoneDisplay(map.whatsapp_number || DEFAULT_CONFIG.whatsappNumber),
      heroSlides,
      footerFeatures: footerItems.map(f => ({
        id: f.id,
        title: f.title,
        description: f.description,
        icon: f.icon,
        bgColor: f.bgColor,
        order: f.order,
      })),
    }
    cacheTime = Date.now()
    return cachedConfig
  } catch (e) {
    return DEFAULT_CONFIG
  }
}

function formatPhoneDisplay(phone: string): string {
  // 628xxx → 0821-xxx-xxx
  const p = phone.replace(/[^\d]/g, '')
  if (p.startsWith('62')) {
    const local = '0' + p.slice(2)
    if (local.length >= 10) {
      return local.slice(0, 4) + '-' + local.slice(4, 8) + '-' + local.slice(8)
    }
    return local
  }
  return phone
}

/** Build wa.me link with pre-filled text. */
export function waLink(phone: string, text: string): string {
  const clean = phone.replace(/[^\d]/g, '').replace(/^0/, '62')
  return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`
}

/** Reset cache (after settings update). */
export function resetSiteConfigCache() {
  cachedConfig = null
  cacheTime = 0
}
