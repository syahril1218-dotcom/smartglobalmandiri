'use client'

import { useState, useEffect } from 'react'
import {
  Phone, MessageCircle, Video, Mail, Globe, ShoppingBag, MapPin,
  Share2, Download, ChevronDown, ExternalLink, Copy, Check, ArrowLeft,
  Send, Instagram, Facebook, Twitter, Youtube, Music2,
  QrCode, X, Plus, Home, TrendingUp, Eye, Calendar, Activity, AlertCircle
} from 'lucide-react'
import { THEMES, FONTS, getThemeByValue, getFontByValue } from '@/lib/card-themes'
import { waKartuText } from '@/lib/wa-message'
import { MAX_VISIBLE_KEYWORDS } from '@/lib/seo-text'

interface SocialMedia {
  whatsapp?: string
  telegram?: string
  instagram?: string
  facebook?: string
  tiktok?: string
  twitter?: string
  youtube?: string
}

interface CustomerProduct {
  name: string
  image: string
  url?: string
}

interface GalleryImage {
  image: string
  caption?: string
}

interface Card {
  id: string
  slug: string
  photo: string | null
  name: string
  companyName: string | null
  position: string
  whatsapp: string
  email: string | null
  ecommerce: string | null
  website: string | null
  address: string | null
  tagline: string | null
  theme: string
  bgColor?: string | null
  textColor?: string | null
  accentColor?: string | null
  font?: string | null
  hideOrderCta?: boolean
  hideProductsSection?: boolean
  socialMedia?: string | null | SocialMedia
  productUrl?: string | null
  productImages?: string | null | CustomerProduct[]
  logoUrl?: string | null
  galleryImages?: string | null | GalleryImage[]
  startDate?: string | null
  expiryDate?: string | null
  seoKeywordsList?: string | null
  seoKeywordsVisible?: boolean
}

interface Product {
  id: string
  name: string
  slug: string
  price: number
  originalPrice: number | null
  imageUrl: string | null
  category: { name: string } | null
}

// Backward-compat THEMES map untuk komponen lama (legacy themes)
const LEGACY_THEMES: Record<string, { bg: string; card: string; accent: string; text: string; subtext: string }> = {
  navy: {
    bg: 'from-slate-900 via-blue-900 to-indigo-900',
    card: 'bg-white/10 backdrop-blur-xl border-white/20',
    accent: 'from-amber-400 to-yellow-500',
    text: 'text-white',
    subtext: 'text-white/70',
  },
  gold: {
    bg: 'from-amber-900 via-yellow-800 to-orange-900',
    card: 'bg-white/10 backdrop-blur-xl border-amber-300/30',
    accent: 'from-yellow-300 to-amber-400',
    text: 'text-white',
    subtext: 'text-amber-100/80',
  },
  dark: {
    bg: 'from-gray-900 via-zinc-900 to-black',
    card: 'bg-white/5 backdrop-blur-xl border-white/10',
    accent: 'from-cyan-400 to-blue-500',
    text: 'text-white',
    subtext: 'text-white/60',
  },
  gradient: {
    bg: 'from-purple-900 via-pink-800 to-rose-900',
    card: 'bg-white/10 backdrop-blur-xl border-white/20',
    accent: 'from-pink-300 to-rose-400',
    text: 'text-white',
    subtext: 'text-white/70',
  },
}

export function DigitalCardClient({ card, products }: { card: Card; products: Product[] }) {
  const [copied, setCopied] = useState(false)
  const [showProducts, setShowProducts] = useState(false)
  const [showCustomerProducts, setShowCustomerProducts] = useState(false)
  const [animateIn, setAnimateIn] = useState(false)
  const [showQRModal, setShowQRModal] = useState(false)
  const [showSaveModal, setShowSaveModal] = useState(false)
  // Hasil klik "Simpan Kontak" — menentukan headline modal:
  //   'shared'   = Web Share sukses (Share Sheet terbuka → kontak langsung)
  //   'opened'   = URL .vcf dibuka (OS membuka aplikasi Kontak langsung)
  //   'inapp'    = in-app browser → pandu buka di Chrome/Safari dulu
  //   'desktop'  = desktop → QR vCard (scan HP → kontak langsung)
  //   'cancelled'= user batal Share Sheet → tampilkan alternatif
  const [saveState, setSaveState] = useState<'shared' | 'opened' | 'android_download' | 'inapp' | 'desktop' | 'cancelled'>('desktop')
  const [installPromptEvent, setInstallPromptEvent] = useState<any>(null)
  const [installPromptShown, setInstallPromptShown] = useState(false)
  const [stats, setStats] = useState<{ totalViews: number; estimatedTodayViews: number; estimatedWeekViews: number; avgViewsPerDay: number; lastUpdated: string } | null>(null)
  const [showStatsWidget, setShowStatsWidget] = useState(true)
  const [showExpiryWarning, setShowExpiryWarning] = useState(false)
  const [expiryInfo, setExpiryInfo] = useState<{ daysLeft: number; expiryDate: string } | null>(null)

  // HAPUS service worker lama + jangan register SW baru
  // Tanpa SW → Chrome tampilkan "Tambahkan ke Layar utama" di menu ⋮ (bukan "Install app")
  // "Tambahkan ke Layar utama" = shortcut yang BISA BANYAK, buka URL spesifik per card
  useEffect(() => {
    setAnimateIn(true)

    // Unregister service worker lama
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        registrations.forEach((reg) => reg.unregister())
      })
    }

    // Track visitor — kirim IP, device, browser, OS, location ke /track endpoint
    fetch(`/api/digital-card/${card.slug}/track`, { method: 'POST' }).catch(() => {})
  }, [card.slug])

  // Check expiry date — show warning popup jika within 7 days
  useEffect(() => {
    if (!card.expiryDate) return
    const expiry = new Date(card.expiryDate)
    const now = new Date()
    const diffMs = expiry.getTime() - now.getTime()
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24))
    if (diffDays <= 7 && diffDays >= 0) {
      setExpiryInfo({ daysLeft: diffDays, expiryDate: expiry.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) })
      setShowExpiryWarning(true)
    }
  }, [card.expiryDate])

  // Fetch stats real-time — refresh setiap 30 detik
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch(`/api/digital-card/${card.slug}/stats`, { cache: 'no-store' })
        if (res.ok) {
          const data = await res.json()
          if (data.ok && data.stats) {
            setStats({
              totalViews: data.stats.totalViews,
              estimatedTodayViews: data.stats.estimatedTodayViews,
              estimatedWeekViews: data.stats.estimatedWeekViews,
              avgViewsPerDay: data.stats.avgViewsPerDay,
              lastUpdated: data.stats.lastUpdated,
            })
          }
        }
      } catch {}
    }
    fetchStats()
    const interval = setInterval(fetchStats, 30000) // refresh setiap 30 detik
    return () => clearInterval(interval)
  }, [card.slug])

  // Generate vCard string — dengan nama customer sebagai FN (Full Name).
  // Format vCard 3.0, line ending CRLF (\r\n) sesuai RFC 6350 supaya stabil
  // dikenali aplikasi Kontak di Android & iOS maupun scanner QR kamera HP.
  const generateVCard = () => {
    const siteUrl = typeof window !== 'undefined' ? window.location.href : `https://smartglobalmandiri.com/${card.slug}`
    const escape = (s: string) => (s || '').replace(/[,;\\]/g, '\\$&').replace(/\n/g, '\\n')
    const lines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `N:${escape(card.name)};;;;`,
      `FN:${escape(card.name)}`,
      `ORG:${escape(card.companyName || 'PT. Smart Global Mandiri')}`,
      `TITLE:${escape(card.position)}`,
      `TEL;TYPE=CELL,VOICE:${card.whatsapp}`,
      card.email ? `EMAIL;TYPE=INTERNET:${escape(card.email)}` : '',
      `URL;type=Website:${escape(card.website || 'https://smartglobalmandiri.com')}`,
      `URL;type=Kartu Digital:${escape(siteUrl)}`,
      card.address ? `ADR;TYPE=WORK:;;${escape(card.address)};;;;` : '',
      `NOTE:Kartu Nama Digital - ${escape(siteUrl)}`,
      'END:VCARD',
    ].filter(Boolean)
    return lines.join('\r\n')
  }

  // Download vCard as .vcf file — opsi MANUAL (alternatif bila Web Share / QR tidak
  // dipakai). File masuk ke folder Downloads → user import manual ke aplikasi Kontak.
  // Blob untuk Android Chrome; data URI fallback bila Blob gagal (iOS Safari).
  // TIDAK dipanggil otomatis oleh saveContact() — hanya dari tombol manual di modal.
  const downloadVCard = () => {
    const vcard = generateVCard()
    const fileName = `${card.name.replace(/\s+/g, '-').toLowerCase()}.vcf`
    try {
      const blob = new Blob([vcard], { type: 'text/vcard;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = fileName
      link.rel = 'noopener'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (e) {
      console.error('Blob download failed, trying data URI:', e)
      try {
        const dataUri = `data:text/vcard;charset=utf-8,${encodeURIComponent(vcard)}`
        const link2 = document.createElement('a')
        link2.href = dataUri
        link2.download = fileName
        document.body.appendChild(link2)
        link2.click()
        document.body.removeChild(link2)
      } catch (e2) {
        console.error('Data URI download failed:', e2)
      }
    }
  }

  // Detect device type + in-app browser (WhatsApp/FB/Instagram/LINE dll).
  // In-app browser TIDAK mendukung navigator.share file .vcf → tidak bisa membuka
  // aplikasi Kontak langsung; user perlu buka link di Chrome/Safari native dulu.
  const [isMobile, setIsMobile] = useState(false)
  const [isiOS, setIsIOS] = useState(false)
  const [inAppBrowser, setInAppBrowser] = useState(false)
  useEffect(() => {
    const ua = navigator.userAgent || ''
    setIsMobile(/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua))
    setIsIOS(/iPad|iPhone|iPod/.test(ua))
    setInAppBrowser(/WhatsApp|Instagram|FBNav|FBAN|FBAV|FBIOS|Line\/|MicroMessenger|TikTok|Snapchat|LinkedInApp|; wv/i.test(ua))
  }, [])

  // Trigger "Tambahkan ke Layar Utama" — pakai navigator.share di HP
  // Di Android: Share Sheet punya opsi "Tambahkan ke Layar utama"
  // Di iPhone: Share Sheet punya "Tambahkan ke Layar Utama"
  // Di laptop: tidak ada home screen → tampilkan instruksi
  const triggerInstall = async () => {
    const cardUrl = typeof window !== 'undefined' ? window.location.href : `https://smartglobalmandiri.com/${card.slug}`

    if (!isMobile) {
      // Laptop — tidak ada home screen
      try { await navigator.clipboard.writeText(cardUrl) } catch {}
      alert(
        `📱 Fitur ini hanya untuk HP!\n\n` +
        `Link kartu sudah disalin. Kirim ke HP Anda via WhatsApp, lalu buka di HP.`
      )
      return
    }

    // Di HP — buka Share Sheet
    // Share Sheet di Android & iOS punya opsi "Tambahkan ke Layar Utama"
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${card.name} - Kartu Nama Digital`,
          text: `Tambahkan ${card.name} ke Home Screen`,
          url: cardUrl,
        })
        setInstallPromptShown(true)
      } catch (e) {
        // User cancel
      }
    } else {
      // Fallback
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
      alert(
        isIOS
          ? `🍎 Tap icon Share di bawah → pilih "Tambahkan ke Layar Utama" → tap "Tambah"`
          : `📱 Tap ⋮ di kanan atas → pilih "Tambahkan ke Layar utama" → tap "Tambah"`
      )
    }
  }

  // Save Contact — PRIORITAS: langsung ke aplikasi Kontak (TANPA folder Downloads).
  //   1. Web Share API (.vcf file) — mobile native browser (Chrome Android, Safari iOS):
  //      buka Share Sheet → user tap "Tambah ke Kontak" / "Add to Contacts" → tap "Simpan"
  //      → kontak tersimpan di aplikasi Kontak. Tanpa folder Downloads.
  //      TIDAK gated pada canShare (bisa konservatif/buggy utk MIME text/vcard — return
  //      false meski share sebenarnya jalan) → langsung try navigator.share({ files }),
  //      catch error → fallback. Spec: browser yang tidak dukung share file akan THROW
  //      (bukan diam-diam share tanpa file) → aman di try/catch.
  //   2. iOS native tanpa share: buka URL .vcf (route vcard, Content-Disposition: inline)
  //      → Safari menampilkan sheet "Add to Contacts" → tap "Create New Contact" → Simpan.
  //      (Reliable di iOS Safari — Safari mengenali text/vcard.)
  //   3. Android native tanpa share: download .vcf → user buka file di Downloads → Android
  //      tawarkan "Simpan ke Kontak" → Simpan. (Android Chrome TIDAK bisa buka aplikasi
  //      Kontak langsung dari URL .vcf — hanya download. Jadi modal jujur menyuruh buka file.)
  //   4. Desktop: modal QR vCard — scan kamera HP → "Tambah ke Kontak" → Simpan.
  //   5. In-app browser (WhatsApp/FB/Instagram): pandu buka di Chrome/Safari dulu.
  //
  //   PENTING — batasan browser (kejujuran teknis): halaman web TIDAK BISA menulis
  //   langsung ke daftar kontak HP tanpa konfirmasi OS. Contact Picker API
  //   (navigator.contacts) hanya BACA (read-only). Tidak ada API "tulis kontak".
  //   Semua jalur di atas membuka aplikasi Kontak dengan data sudah terisi — user cukup
  //   tap "Simpan" (1-2 tap). Ini batasan keamanan SEMUA browser (Chrome, Safari, Firefox).
  const saveContact = async () => {
    const vcard = generateVCard()
    const fileName = `${card.name.replace(/\s+/g, '-').toLowerCase()}.vcf`
    const file = new File([vcard], fileName, { type: 'text/vcard' })

    // 1. Web Share (.vcf) → Share Sheet → user tap "Tambah ke Kontak" (langsung, tanpa Downloads)
    //    Try langsung navigator.share (canShare bisa false utk text/vcard meski share jalan).
    if (navigator.share) {
      try {
        await navigator.share({
          files: [file],
          title: `${card.name} — ${card.position}`,
          text: `Tambahkan kontak ${card.name}`,
        })
        setSaveState('shared')
        setShowSaveModal(true)
        return
      } catch (e: unknown) {
        if ((e as Error)?.name === 'AbortError') {
          // user batal share sheet → tampilkan alternatif
          setSaveState('cancelled')
          setShowSaveModal(true)
          return
        }
        // error lain (NotSupported/NotAllowed/DataError) → Web Share file tidak didukung,
        // lanjut fallback platform-specific di bawah.
      }
    }

    // 2. iOS native (tanpa share) → buka URL .vcf → Safari "Add to Contacts" sheet
    if (isiOS && !inAppBrowser) {
      try {
        window.open(vcardApiUrl, '_blank', 'noopener,noreferrer')
      } catch {
        window.location.href = vcardApiUrl
      }
      setSaveState('opened')
      setShowSaveModal(true)
      return
    }

    // 3. Android native (tanpa share) → download .vcf + pandu buka file di Downloads.
    //    (Android Chrome tidak bisa buka Kontak dari URL .vcf — hanya download.)
    if (isMobile && !inAppBrowser) {
      downloadVCard()
      setSaveState('android_download')
      setShowSaveModal(true)
      return
    }

    // 4. Desktop / in-app browser → modal (QR / panduan Chrome-Safari)
    setSaveState(inAppBrowser ? 'inapp' : 'desktop')
    setShowSaveModal(true)
  }

  // TIDAK pakai manifest di card page
  // Tanpa manifest + tanpa SW → Chrome tampilkan "Tambahkan ke Layar utama" (shortcut)
  // Shortcut bisa BANYAK, satu per card, buka URL spesifik

  // URL stabil untuk vCard API (Content-Type text/vcard, inline) + URL kartu.
  const siteBaseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://smartglobalmandiri.com'
  const cardUrl = typeof window !== 'undefined' ? window.location.href : `https://smartglobalmandiri.com/${card.slug}`
  const vcardApiUrl = `${siteBaseUrl}/api/card/${card.slug}/vcard`

  // Intent URL untuk membuka halaman ini langsung di Chrome (Android). Dipakai saat
  // user berada di in-app browser (WhatsApp/FB/Instagram) yang tidak bisa memanggil
  // aplikasi Kontak. iOS tidak punya skema serupa → pakai instruksi "Buka di Safari".
  const chromeIntentUrl = typeof window !== 'undefined'
    ? `intent://${window.location.host}${window.location.pathname}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(window.location.href)};end`
    : `intent://smartglobalmandiri.com/card/${card.slug}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(`https://smartglobalmandiri.com/card/${card.slug}`)};end`

  // QR Code (api.qrserver.com — gratis, no auth).
  // Mode 'contact' = QR berisi vCard langsung → scan kamera HP → "Tambah ke Kontak" otomatis.
  // Mode 'page'    = QR berisi URL kartu   → scan → buka halaman kartu digital.
  const [qrMode, setQrMode] = useState<'contact' | 'page'>('contact')
  const vcardString = generateVCard()
  const qrContactUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&margin=8&ecc=M&data=${encodeURIComponent(vcardString)}`
  const qrPageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&margin=10&data=${encodeURIComponent(cardUrl)}`
  const qrCodeUrl = qrMode === 'contact' ? qrContactUrl : qrPageUrl

  const waNumber = card.whatsapp.replace(/[^0-9]/g, '')
  const waLink = `https://wa.me/${waNumber}`

  // Load Google Font dynamically
  const fontDef = getFontByValue(card.font || 'inter')
  useEffect(() => {
    if (fontDef && typeof document !== 'undefined') {
      const linkId = `font-${fontDef.value}`
      // Cek apakah link sudah ada
      if (!document.getElementById(linkId)) {
        const link = document.createElement('link')
        link.id = linkId
        link.rel = 'stylesheet'
        link.href = fontDef.googleFontsUrl
        document.head.appendChild(link)
      }
    }
  }, [fontDef?.value])

  // Resolve theme — pakai THEMES dari lib, fallback ke LEGACY_THEMES
  const themeDef = getThemeByValue(card.theme)
  const isCustomTheme = card.theme === 'custom' && card.bgColor
  const customTextIsDark = card.textColor === 'dark'
  const customAccentColor = card.accentColor || (customTextIsDark ? '#1e40af' : '#fbbf24')

  // Build theme object
  const theme = (() => {
    if (isCustomTheme) {
      return {
        bg: '',
        card: 'bg-white/10 backdrop-blur-xl border-white/20',
        accent: '',
        text: customTextIsDark ? 'text-gray-900' : 'text-white',
        subtext: customTextIsDark ? 'text-gray-700' : 'text-white/70',
      }
    }
    if (themeDef && themeDef.bg) {
      // New theme dari lib
      const isLightTheme = themeDef.textColor === 'dark'
      return {
        bg: themeDef.bg,
        card: isLightTheme
          ? 'bg-black/5 backdrop-blur-xl border-black/10'
          : 'bg-white/10 backdrop-blur-xl border-white/20',
        accent: themeDef.accent,
        text: isLightTheme ? 'text-gray-900' : 'text-white',
        subtext: isLightTheme ? 'text-gray-700' : 'text-white/70',
      }
    }
    // Fallback ke LEGACY_THEMES
    return LEGACY_THEMES[card.theme] || LEGACY_THEMES.navy
  })()

  const fontFamilyStyle = fontDef ? { fontFamily: fontDef.fontFamily } : undefined

  // Parse JSON fields (socialMedia & productImages)
  const socialMedia: SocialMedia = (() => {
    if (!card.socialMedia) return {}
    if (typeof card.socialMedia === 'string') {
      try { return JSON.parse(card.socialMedia) } catch { return {} }
    }
    return card.socialMedia
  })()

  const customerProducts: CustomerProduct[] = (() => {
    if (!card.productImages) return []
    if (typeof card.productImages === 'string') {
      try { return JSON.parse(card.productImages) } catch { return [] }
    }
    return card.productImages
  })()

  const hasSocialMedia = !!(socialMedia.whatsapp || socialMedia.telegram || socialMedia.instagram ||
    socialMedia.facebook || socialMedia.tiktok || socialMedia.twitter || socialMedia.youtube)
  const hasCustomerProducts = customerProducts.length > 0 || !!card.productUrl

  // Parse gallery images
  const galleryImages: GalleryImage[] = (() => {
    if (!card.galleryImages) return []
    if (typeof card.galleryImages === 'string') {
      try { return JSON.parse(card.galleryImages) } catch { return [] }
    }
    return card.galleryImages
  })()
  const hasGallery = galleryImages.length > 0

  const waCallLink = `https://wa.me/${waNumber}?call=video`

  const shareCard = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : `https://smartglobalmandiri.com/card/${card.slug}`
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${card.name} — ${card.position}`,
          text: `Hubungi ${card.name} (${card.position}) di ${card.companyName || 'SGM Store'}`,
          url,
        })
      } catch {}
    } else {
      try {
        await navigator.clipboard.writeText(url)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      } catch {}
    }
  }

  const copyContact = async () => {
    // Deprecated — pakai saveContact() yang lebih lengkap
    saveContact()
  }

  const copyContactLegacy = async () => {
    try {
      await navigator.clipboard.writeText(generateVCard())
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  return (
    <div
      className={`min-h-screen relative overflow-hidden ${isCustomTheme ? '' : `bg-gradient-to-br ${theme.bg}`}`}
      style={{
        ...(isCustomTheme ? { backgroundColor: card.bgColor! } : {}),
        ...fontFamilyStyle,
      } as React.CSSProperties}
    >
      {/* Decorative background pattern */}
      <div className="absolute inset-0 opacity-10 pointer-events-none">
        <div className="absolute top-10 left-10 w-72 h-72 rounded-full bg-white blur-3xl"></div>
        <div className="absolute bottom-10 right-10 w-96 h-96 rounded-full bg-white blur-3xl"></div>
      </div>

      <div className="relative z-10 container mx-auto px-4 py-6 sm:py-10 max-w-5xl">
        {/* Back link */}
        <a
          href={card.website || 'https://smartglobalmandiri.com'}
          className={`inline-flex items-center gap-1 text-xs ${theme.subtext} hover:${theme.text} mb-4 transition-colors`}
        >
          <ArrowLeft className="h-3 w-3" /> SGM Store
        </a>

        {/* MAIN CARD — responsive grid */}
        <div className={`rounded-3xl ${theme.card} border shadow-2xl overflow-hidden transition-all duration-700 ${animateIn ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <div className="grid md:grid-cols-2 gap-0">
            {/* LEFT — Photo & Identity */}
            <div className="p-6 sm:p-8 flex flex-col items-center text-center md:border-r border-white/10">
              {/* Logo Perusahaan (Premium/VIP) */}
              {card.logoUrl && (
                <div className="mb-3 h-12 w-12 sm:h-14 sm:w-14 rounded-lg overflow-hidden bg-white/10 border border-white/20 flex items-center justify-center">
                  <img src={card.logoUrl} alt="Logo" className="w-full h-full object-contain p-1" />
                </div>
              )}

              {/* Photo */}
              <div className={`relative w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-gradient-to-br ${theme.accent} p-1 shadow-xl mb-4`}>
                <div className="w-full h-full rounded-full overflow-hidden bg-white/20 flex items-center justify-center">
                  {card.photo ? (
                    <img src={card.photo} alt={card.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-4xl sm:text-5xl font-bold text-white">
                      {card.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                {/* Online indicator */}
                <div className="absolute bottom-1 right-1 w-5 h-5 bg-green-400 rounded-full border-2 border-white"></div>
              </div>

              {/* Name */}
              <h1 className={`text-xl sm:text-2xl font-bold ${theme.text} mb-1`}>{card.name}</h1>

              {/* Position with accent line */}
              <div className="flex items-center gap-2 mb-1">
                <div className={`h-0.5 w-6 bg-gradient-to-r ${theme.accent}`}></div>
                <p className={`text-sm font-medium ${theme.subtext}`}>{card.position}</p>
                <div className={`h-0.5 w-6 bg-gradient-to-r ${theme.accent}`}></div>
              </div>

              {/* Company */}
              {card.companyName && (
                <p className={`text-xs ${theme.subtext} mb-2`}>{card.companyName}</p>
              )}

              {/* Tagline */}
              {card.tagline && (
                <p className={`text-[11px] italic ${theme.subtext} max-w-xs leading-relaxed mt-1`}>
                  "{card.tagline}"
                </p>
              )}

              {/* Action buttons — Share, Save Contact, QR Code */}
              <div className="flex flex-wrap gap-2 mt-4">
                <button
                  onClick={shareCard}
                  className={`inline-flex items-center gap-1 bg-gradient-to-r ${theme.accent} text-gray-900 text-xs font-bold px-3 py-2 rounded-full hover:scale-105 transition-transform shadow-lg`}
                >
                  <Share2 className="h-3.5 w-3.5" /> Bagikan
                </button>
                <button
                  onClick={saveContact}
                  className={`inline-flex items-center gap-1 bg-white/10 ${theme.text} text-xs font-semibold px-3 py-2 rounded-full hover:bg-white/20 transition-colors border border-white/20`}
                >
                  <Download className="h-3.5 w-3.5" />
                  Simpan Kontak
                </button>
                <button
                  onClick={() => setShowQRModal(true)}
                  className={`inline-flex items-center gap-1 bg-white/10 ${theme.text} text-xs font-semibold px-3 py-2 rounded-full hover:bg-white/20 transition-colors border border-white/20`}
                >
                  <QrCode className="h-3.5 w-3.5" /> QR Code
                </button>
              </div>
            </div>

            {/* RIGHT — Contact Info & Actions */}
            <div className="p-6 sm:p-8 space-y-3">
              <h2 className={`text-xs font-bold uppercase tracking-wider ${theme.subtext} mb-3`}>Hubungi Saya</h2>

              {/* WhatsApp — Chat / Call / Video Call */}
              <div className="space-y-2">
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 bg-green-500/20 hover:bg-green-500/30 border border-green-400/30 rounded-xl p-3 transition-all group"
                >
                  <div className="h-10 w-10 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0">
                    <MessageCircle className="h-5 w-5 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`text-xs ${theme.subtext}`}>WhatsApp Chat</div>
                    <div className={`text-sm font-bold ${theme.text} truncate`}>+{card.whatsapp}</div>
                  </div>
                  <ExternalLink className={`h-4 w-4 ${theme.subtext} group-hover:${theme.text}`} />
                </a>

                {/* Call + Video Call row */}
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={`tel:+${waNumber}`}
                    className="flex items-center gap-2 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-400/30 rounded-xl p-2.5 transition-all"
                  >
                    <div className="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center flex-shrink-0">
                      <Phone className="h-4 w-4 text-white" />
                    </div>
                    <div className="text-xs">
                      <div className={`${theme.subtext} text-[10px]`}>Telepon</div>
                      <div className={`font-bold ${theme.text}`}>Voice Call</div>
                    </div>
                  </a>
                  <a
                    href={waCallLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/30 rounded-xl p-2.5 transition-all"
                  >
                    <div className="h-8 w-8 rounded-full bg-purple-500 flex items-center justify-center flex-shrink-0">
                      <Video className="h-4 w-4 text-white" />
                    </div>
                    <div className="text-xs">
                      <div className={`${theme.subtext} text-[10px]`}>Video</div>
                      <div className={`font-bold ${theme.text}`}>Video Call</div>
                    </div>
                  </a>
                </div>
              </div>

              {/* Email */}
              {card.email && (
                <a
                  href={`mailto:${card.email}`}
                  className="flex items-center gap-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl p-3 transition-all group"
                >
                  <div className={`h-10 w-10 rounded-full bg-gradient-to-br ${theme.accent} flex items-center justify-center flex-shrink-0`}>
                    <Mail className="h-5 w-5 text-gray-900" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`text-xs ${theme.subtext}`}>Email</div>
                    <div className={`text-sm font-bold ${theme.text} truncate`}>{card.email}</div>
                  </div>
                  <ExternalLink className={`h-4 w-4 ${theme.subtext} group-hover:${theme.text}`} />
                </a>
              )}

              {/* E-Commerce */}
              {card.ecommerce && (
                <a
                  href={card.ecommerce}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl p-3 transition-all group"
                >
                  <div className="h-10 w-10 rounded-full bg-orange-500 flex items-center justify-center flex-shrink-0">
                    <ShoppingBag className="h-5 w-5 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`text-xs ${theme.subtext}`}>E-Commerce</div>
                    <div className={`text-sm font-bold ${theme.text} truncate`}>
                      {(() => {
                        try { return new URL(card.ecommerce).hostname.replace('www.', '') }
                        catch { return card.ecommerce }
                      })()}
                    </div>
                  </div>
                  <ExternalLink className={`h-4 w-4 ${theme.subtext} group-hover:${theme.text}`} />
                </a>
              )}

              {/* Website */}
              {card.website && (
                <a
                  href={card.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl p-3 transition-all group"
                >
                  <div className="h-10 w-10 rounded-full bg-cyan-500 flex items-center justify-center flex-shrink-0">
                    <Globe className="h-5 w-5 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`text-xs ${theme.subtext}`}>Website</div>
                    <div className={`text-sm font-bold ${theme.text} truncate`}>
                      {(() => {
                        try { return new URL(card.website).hostname.replace('www.', '') }
                        catch { return card.website }
                      })()}
                    </div>
                  </div>
                  <ExternalLink className={`h-4 w-4 ${theme.subtext} group-hover:${theme.text}`} />
                </a>
              )}

              {/* Address */}
              {card.address && (
                <div className="flex items-start gap-3 bg-white/5 border border-white/10 rounded-xl p-3">
                  <div className="h-10 w-10 rounded-full bg-red-500 flex items-center justify-center flex-shrink-0">
                    <MapPin className="h-5 w-5 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`text-xs ${theme.subtext}`}>Alamat Kantor</div>
                    <div className={`text-sm ${theme.text} leading-snug`}>{card.address}</div>
                  </div>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(card.address)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`text-xs ${theme.subtext} hover:${theme.text}`}
                  >
                    <MapPin className="h-4 w-4" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* SOCIAL MEDIA SECTION — tampil hanya jika ada sosmed yang diisi */}
        {hasSocialMedia && (
          <div className={`mt-4 rounded-2xl ${theme.card} border p-4 sm:p-5`}>
            <h3 className={`text-xs font-bold uppercase tracking-wider ${theme.subtext} mb-3`}>
              Sosial Media
            </h3>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {socialMedia.whatsapp && (
                <a href={`https://wa.me/${socialMedia.whatsapp.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer"
                  className="flex flex-col items-center gap-1 bg-green-500/20 hover:bg-green-500/30 border border-green-400/30 rounded-xl p-2 transition-all"
                  title="WhatsApp">
                  <div className="h-8 w-8 rounded-full bg-green-500 flex items-center justify-center">
                    <MessageCircle className="h-4 w-4 text-white" />
                  </div>
                  <span className={`text-[9px] ${theme.subtext}`}>WA</span>
                </a>
              )}
              {socialMedia.telegram && (
                <a href={socialMedia.telegram.startsWith('http') ? socialMedia.telegram : `https://t.me/${socialMedia.telegram.replace('@', '')}`} target="_blank" rel="noopener noreferrer"
                  className="flex flex-col items-center gap-1 bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/30 rounded-xl p-2 transition-all"
                  title="Telegram">
                  <div className="h-8 w-8 rounded-full bg-sky-500 flex items-center justify-center">
                    <Send className="h-4 w-4 text-white" />
                  </div>
                  <span className={`text-[9px] ${theme.subtext}`}>Telegram</span>
                </a>
              )}
              {socialMedia.instagram && (
                <a href={socialMedia.instagram.startsWith('http') ? socialMedia.instagram : `https://instagram.com/${socialMedia.instagram.replace('@', '')}`} target="_blank" rel="noopener noreferrer"
                  className="flex flex-col items-center gap-1 bg-pink-500/20 hover:bg-pink-500/30 border border-pink-400/30 rounded-xl p-2 transition-all"
                  title="Instagram">
                  <div className="h-8 w-8 rounded-full bg-gradient-to-br from-pink-500 via-red-500 to-yellow-500 flex items-center justify-center">
                    <Instagram className="h-4 w-4 text-white" />
                  </div>
                  <span className={`text-[9px] ${theme.subtext}`}>IG</span>
                </a>
              )}
              {socialMedia.facebook && (
                <a href={socialMedia.facebook.startsWith('http') ? socialMedia.facebook : `https://facebook.com/${socialMedia.facebook}`} target="_blank" rel="noopener noreferrer"
                  className="flex flex-col items-center gap-1 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 rounded-xl p-2 transition-all"
                  title="Facebook">
                  <div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center">
                    <Facebook className="h-4 w-4 text-white" />
                  </div>
                  <span className={`text-[9px] ${theme.subtext}`}>FB</span>
                </a>
              )}
              {socialMedia.tiktok && (
                <a href={socialMedia.tiktok.startsWith('http') ? socialMedia.tiktok : `https://tiktok.com/@${socialMedia.tiktok.replace('@', '')}`} target="_blank" rel="noopener noreferrer"
                  className="flex flex-col items-center gap-1 bg-gray-800/40 hover:bg-gray-800/60 border border-gray-600/40 rounded-xl p-2 transition-all"
                  title="TikTok">
                  <div className="h-8 w-8 rounded-full bg-black flex items-center justify-center">
                    <Music2 className="h-4 w-4 text-white" />
                  </div>
                  <span className={`text-[9px] ${theme.subtext}`}>TikTok</span>
                </a>
              )}
              {socialMedia.twitter && (
                <a href={socialMedia.twitter.startsWith('http') ? socialMedia.twitter : `https://x.com/${socialMedia.twitter.replace('@', '')}`} target="_blank" rel="noopener noreferrer"
                  className="flex flex-col items-center gap-1 bg-gray-700/30 hover:bg-gray-700/50 border border-gray-500/30 rounded-xl p-2 transition-all"
                  title="X (Twitter)">
                  <div className="h-8 w-8 rounded-full bg-black flex items-center justify-center">
                    <Twitter className="h-4 w-4 text-white" />
                  </div>
                  <span className={`text-[9px] ${theme.subtext}`}>X</span>
                </a>
              )}
              {socialMedia.youtube && (
                <a href={socialMedia.youtube.startsWith('http') ? socialMedia.youtube : `https://youtube.com/@${socialMedia.youtube.replace('@', '')}`} target="_blank" rel="noopener noreferrer"
                  className="flex flex-col items-center gap-1 bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 rounded-xl p-2 transition-all"
                  title="YouTube">
                  <div className="h-8 w-8 rounded-full bg-red-600 flex items-center justify-center">
                    <Youtube className="h-4 w-4 text-white" />
                  </div>
                  <span className={`text-[9px] ${theme.subtext}`}>YT</span>
                </a>
              )}
            </div>
          </div>
        )}

        {/* CUSTOMER PRODUCTS SECTION — tampil hanya jika ada produk customer (productImages atau productUrl) */}
        {hasCustomerProducts && (
          <div className={`mt-4 rounded-2xl ${theme.card} border p-4 sm:p-6`}>
            <button
              onClick={() => setShowCustomerProducts(!showCustomerProducts)}
              className="w-full flex items-center justify-between"
            >
              <div className="text-left">
                <h3 className={`text-base sm:text-lg font-bold ${theme.text} flex items-center gap-2`}>
                  <ShoppingBag className={`h-5 w-5 bg-gradient-to-br ${theme.accent} bg-clip-text text-transparent`} />
                  Produk {card.companyName || 'Kami'}
                </h3>
                <p className={`text-xs ${theme.subtext} mt-0.5`}>
                  Jelajahi produk unggulan — klik untuk lihat detail
                </p>
              </div>
              <ChevronDown className={`h-5 w-5 ${theme.text} transition-transform ${showCustomerProducts ? 'rotate-180' : ''}`} />
            </button>

            {showCustomerProducts && customerProducts.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mt-4 animate-slide-up">
                {customerProducts.map((p, i) => (
                  <a
                    key={i}
                    href={p.url || card.productUrl || '#'}
                    target={p.url || card.productUrl ? '_blank' : undefined}
                    rel="noopener noreferrer"
                    className={`bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl overflow-hidden transition-all hover:scale-105 group`}
                  >
                    <div className="aspect-square bg-white/5 overflow-hidden">
                      {p.image ? (
                        <img src={p.image} alt={p.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-3xl">📦</div>
                      )}
                    </div>
                    <div className="p-2">
                      <div className={`text-[11px] font-semibold ${theme.text} line-clamp-2 leading-tight min-h-[28px]`}>{p.name}</div>
                    </div>
                  </a>
                ))}
              </div>
            )}

            {card.productUrl && (
              <div className="mt-4 text-center">
                <a
                  href={card.productUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-block bg-gradient-to-r ${theme.accent} text-gray-900 text-xs font-bold px-5 py-2 rounded-full hover:scale-105 transition-transform shadow-lg`}
                >
                  Lihat Semua Produk {card.companyName || 'Kami'} →
                </a>
              </div>
            )}
          </div>
        )}

        {/* GALLERY SECTION — tampil hanya jika ada gallery images (VIP only) */}
        {hasGallery && (
          <div className={`mt-4 rounded-2xl ${theme.card} border p-4 sm:p-5`}>
            <h3 className={`text-xs font-bold uppercase tracking-wider ${theme.subtext} mb-3`}>
              🖼️ Gallery
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {galleryImages.map((g, i) => (
                <div key={i} className="relative rounded-xl overflow-hidden border border-white/10 group">
                  <div className="aspect-square bg-white/5">
                    {g.image ? (
                      <img src={g.image} alt={g.caption || `Gallery ${i+1}`} className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-2xl">📷</div>
                    )}
                  </div>
                  {g.caption && (
                    <div className={`absolute bottom-0 left-0 right-0 bg-black/60 backdrop-blur p-1.5`}>
                      <p className="text-[9px] text-white text-center truncate">{g.caption}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* BACKLINK SECTION — Produk SGM Store (conditional based on hideProductsSection flag) */}
        {!card.hideProductsSection && (
          <div className={`mt-6 rounded-2xl ${theme.card} border p-4 sm:p-6`}>
            <button
              onClick={() => setShowProducts(!showProducts)}
              className="w-full flex items-center justify-between"
            >
              <div className="text-left">
                <h3 className={`text-base sm:text-lg font-bold ${theme.text} flex items-center gap-2`}>
                  <ShoppingBag className={`h-5 w-5 bg-gradient-to-br ${theme.accent} bg-clip-text text-transparent`} />
                  Produk SGM Store
                </h3>
                <p className={`text-xs ${theme.subtext} mt-0.5`}>
                  Jelajahi produk unggulan kami — klik untuk lihat detail
                </p>
              </div>
              <ChevronDown className={`h-5 w-5 ${theme.text} transition-transform ${showProducts ? 'rotate-180' : ''}`} />
            </button>

            {showProducts && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mt-4 animate-slide-up">
                {products.map(p => (
                  <a
                    key={p.id}
                    href={`https://smartglobalmandiri.com/produk/${p.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl overflow-hidden transition-all hover:scale-105 group`}
                  >
                    <div className="aspect-square bg-white/5 overflow-hidden">
                      {p.imageUrl && !p.imageUrl.startsWith('data:') ? (
                        <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                      ) : p.imageUrl ? (
                        <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-3xl">📦</div>
                      )}
                    </div>
                    <div className="p-2">
                      <div className={`text-[11px] font-semibold ${theme.text} line-clamp-2 leading-tight min-h-[28px]`}>{p.name}</div>
                      <div className={`text-[10px] ${theme.subtext} mt-0.5`}>{p.category?.name}</div>
                      <div className={`text-xs font-bold bg-gradient-to-r ${theme.accent} bg-clip-text text-transparent mt-1`}>
                        Rp {p.price.toLocaleString('id-ID')}
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            )}

            <div className="mt-4 text-center">
              <a
                href="https://smartglobalmandiri.com/ruangiklan"
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-block bg-gradient-to-r ${theme.accent} text-gray-900 text-xs font-bold px-5 py-2 rounded-full hover:scale-105 transition-transform shadow-lg`}
              >
                Lihat Semua Produk SGM Store →
              </a>
            </div>
          </div>
        )}

        {/* ORDER CTA — conditional based on hideOrderCta flag */}
        {!card.hideOrderCta && (
          <div className={`mt-4 rounded-2xl bg-gradient-to-r ${theme.accent} p-4 sm:p-5 text-center`}>
            <h3 className="text-sm sm:text-base font-bold text-gray-900 mb-1">
              Mau kartu nama digital seperti ini?
            </h3>
            <p className="text-[11px] sm:text-xs text-gray-800 mb-3">
              Profesional, elegan, bisa di-share ke semua orang, terhubung ke WhatsApp & semua produk
            </p>
            <a
              href="https://smartglobalmandiri.com/digital-card"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block bg-gray-900 text-white text-xs font-bold px-5 py-2 rounded-full hover:bg-black transition-colors"
            >
              Pesan Kartu Nama Digital Anda →
            </a>
          </div>
        )}

        {/* KEYWORDS TERKAIT — tampil hanya jika seoKeywordsVisible & ada keyword list */}
        {card.seoKeywordsVisible && card.seoKeywordsList && (
          <div className="mt-4 border-t p-4 sm:p-6 bg-gray-50 rounded-2xl">
            <h2 className="font-bold text-base text-gray-900 mb-3">Keywords Terkait</h2>
            <div className="flex flex-wrap gap-1.5">
              {card.seoKeywordsList.split(',').map(k => k.trim()).filter(Boolean).slice(0, MAX_VISIBLE_KEYWORDS).map((kw, i) => (
                <span key={i} className="text-[11px] text-gray-600 bg-white border border-gray-200 px-2 py-0.5 rounded">{kw}</span>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className={`text-center text-[10px] ${theme.subtext} mt-6`}>
          © {new Date().getFullYear()} {card.companyName || 'PT. Smart Global Mandiri'} · Powered by{' '}
          <a href="https://smartglobalmandiri.com/ruangiklan" className="underline hover:text-white">SGM Store</a>
        </div>
      </div>

      {/* EXPIRY WARNING POPUP — muncul 1 minggu sebelum expired */}
      {showExpiryWarning && expiryInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setShowExpiryWarning(false)}>
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full relative" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setShowExpiryWarning(false)} className="absolute top-3 right-3 h-8 w-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center z-10">
              <X className="h-4 w-4 text-gray-600" />
            </button>
            <div className="text-center">
              <div className="h-16 w-16 rounded-full bg-red-100 mx-auto flex items-center justify-center mb-3">
                <AlertCircle className="h-8 w-8 text-red-600" />
              </div>
              <h3 className="font-bold text-base text-gray-900 mb-2">⚠️ Perhatian!</h3>
              <p className="text-xs text-gray-600 mb-3">
                <strong>{expiryInfo.daysLeft} hari lagi</strong> adalah tanggal expired kartu nama digital Anda
                (<strong>{expiryInfo.expiryDate}</strong>).
              </p>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-3">
                <p className="text-[11px] text-amber-800 font-semibold">
                  Pastikan untuk perpanjangan agar kartu tetap aktif!
                </p>
                <p className="text-[10px] text-amber-700 mt-1">
                  Hubungi SGM Store via WhatsApp untuk perpanjangan paket.
                </p>
              </div>
              <a
                href={`https://wa.me/6282122154618?text=${encodeURIComponent(waKartuText(card.slug))}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-2.5 rounded-full mb-2"
              >
                💬 Hubungi SGM untuk Perpanjangan
              </a>
              <button
                onClick={() => setShowExpiryWarning(false)}
                className="block w-full bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold py-2.5 rounded-full"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING QR BUTTON — sticky di pojok kanan bawah */}
      <button
        onClick={() => setShowQRModal(true)}
        className={`fixed bottom-4 right-4 z-40 h-14 w-14 rounded-full bg-gradient-to-br ${theme.accent} shadow-2xl hover:scale-110 transition-transform flex items-center justify-center`}
        title="Tampilkan QR Code"
        aria-label="QR Code"
      >
        <QrCode className="h-6 w-6 text-gray-900" />
        <span className="absolute -top-1 -right-1 h-3 w-3 bg-green-500 rounded-full border-2 border-white animate-pulse"></span>
      </button>

      {/* FLOATING STATS WIDGET — sticky di pojok kiri bawah (real-time views) */}
      {showStatsWidget && stats && (
        <div className="fixed bottom-4 left-4 z-40 bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-200 p-3 max-w-[200px] animate-slide-up">
          {/* Header dengan close button */}
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <div className="h-6 w-6 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <Activity className="h-3.5 w-3.5 text-white" />
              </div>
              <span className="text-[10px] font-bold text-gray-900 uppercase tracking-wider">Stats Live</span>
            </div>
            <button
              onClick={() => setShowStatsWidget(false)}
              className="h-5 w-5 rounded-full hover:bg-gray-200 flex items-center justify-center"
            >
              <X className="h-3 w-3 text-gray-400" />
            </button>
          </div>

          {/* Stats grid */}
          <div className="space-y-1.5">
            {/* Total views */}
            <div className="flex items-center justify-between bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg px-2 py-1.5">
              <div className="flex items-center gap-1.5">
                <Eye className="h-3 w-3 text-blue-600" />
                <span className="text-[9px] text-gray-600 font-semibold">Total Views</span>
              </div>
              <span className="text-sm font-black text-gray-900">{stats.totalViews}</span>
            </div>

            {/* Views today (estimated) */}
            <div className="flex items-center justify-between bg-green-50 rounded-lg px-2 py-1.5">
              <div className="flex items-center gap-1.5">
                <TrendingUp className="h-3 w-3 text-green-600" />
                <span className="text-[9px] text-gray-600 font-semibold">Hari Ini</span>
              </div>
              <span className="text-sm font-black text-green-700">~{stats.estimatedTodayViews}</span>
            </div>

            {/* Views this week (estimated) */}
            <div className="flex items-center justify-between bg-amber-50 rounded-lg px-2 py-1.5">
              <div className="flex items-center gap-1.5">
                <Calendar className="h-3 w-3 text-amber-600" />
                <span className="text-[9px] text-gray-600 font-semibold">Minggu Ini</span>
              </div>
              <span className="text-sm font-black text-amber-700">~{stats.estimatedWeekViews}</span>
            </div>
          </div>

          {/* Live indicator + last updated */}
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
            <div className="flex items-center gap-1">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-green-500"></span>
              </span>
              <span className="text-[8px] text-green-600 font-bold">LIVE</span>
            </div>
            <span className="text-[8px] text-gray-400">
              Update 30s · {new Date(stats.lastUpdated).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          </div>
        </div>
      )}

      {/* Floating button untuk show stats lagi kalau di-close */}
      {!showStatsWidget && (
        <button
          onClick={() => setShowStatsWidget(true)}
          className="fixed bottom-4 left-4 z-40 h-12 w-12 rounded-full bg-white/95 backdrop-blur-xl shadow-2xl border border-gray-200 hover:scale-110 transition-transform flex items-center justify-center"
          title="Tampilkan Stats"
        >
          <Activity className="h-5 w-5 text-blue-600" />
          <span className="absolute -top-1 -right-1 h-3 w-3 bg-green-500 rounded-full border-2 border-white animate-pulse"></span>
        </button>
      )}

      {/* QR CODE MODAL — scan untuk buka kartu */}
      {showQRModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setShowQRModal(false)}>
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full relative" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setShowQRModal(false)}
              className="absolute top-3 right-3 h-8 w-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center"
            >
              <X className="h-4 w-4 text-gray-600" />
            </button>
            <div className="text-center">
              <h3 className="font-bold text-base text-gray-900 mb-1">📱 QR Code Kartu Nama</h3>
              <p className="text-xs text-gray-500 mb-3">
                {qrMode === 'contact'
                  ? 'Scan dengan kamera HP → tap "Tambah ke Kontak" → kontak tersimpan otomatis di aplikasi Kontak'
                  : 'Scan dengan kamera HP → buka halaman kartu nama digital'}
              </p>
              {/* Toggle mode QR */}
              <div className="inline-flex bg-gray-100 rounded-full p-1 mb-3 text-[11px] font-bold">
                <button
                  onClick={() => setQrMode('contact')}
                  className={`px-3 py-1.5 rounded-full transition-colors ${qrMode === 'contact' ? 'bg-white text-green-700 shadow' : 'text-gray-500'}`}
                >
                  📲 Simpan Kontak
                </button>
                <button
                  onClick={() => setQrMode('page')}
                  className={`px-3 py-1.5 rounded-full transition-colors ${qrMode === 'page' ? 'bg-white text-blue-700 shadow' : 'text-gray-500'}`}
                >
                  🔗 Buka Kartu
                </button>
              </div>
              <div className="inline-block p-3 bg-white border-4 border-gray-100 rounded-2xl shadow-lg">
                <img src={qrCodeUrl} alt="QR Code" className="w-56 h-56" />
              </div>
              <div className="mt-4 space-y-2">
                <a
                  href={cardUrl}
                  className="block bg-gradient-to-r from-blue-500 to-purple-600 text-white text-xs font-bold py-2.5 rounded-full hover:scale-105 transition-transform"
                >
                  🔗 Buka Kartu Nama Digital
                </a>
                <a
                  href={qrCodeUrl}
                  download={`qr-${card.slug}-${qrMode}.png`}
                  className="block bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold py-2.5 rounded-full"
                >
                  ⬇️ Download QR Code
                </a>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(qrMode === 'contact' ? vcardString : cardUrl)
                    alert(qrMode === 'contact' ? 'Data vCard disalin!' : 'Link disalin!')
                  }}
                  className="block w-full bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold py-2.5 rounded-full"
                >
                  📋 {qrMode === 'contact' ? 'Copy vCard' : 'Copy Link'}
                </button>
              </div>
              <p className="text-[10px] text-gray-400 mt-3">
                {qrMode === 'contact'
                  ? '💡 Cetak QR ini ke kartu fisik/brosur/banner. Orang scan → kontak langsung tersimpan di HP mereka — tanpa import manual.'
                  : '💡 Cetak QR ini ke kartu fisik/brosur/banner. Orang scan → langsung buka kartu digital.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* SAVE CONTACT MODAL — sukses simpan kontak + install prompt */}
      {showSaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setShowSaveModal(false)}>
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full relative max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setShowSaveModal(false)}
              className="absolute top-3 right-3 h-8 w-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center z-10"
            >
              <X className="h-4 w-4 text-gray-600" />
            </button>
            <div className="text-center">
              {saveState === 'shared' && (
                <>
                  <div className="h-16 w-16 rounded-full bg-green-100 mx-auto flex items-center justify-center mb-3">
                    <Check className="h-8 w-8 text-green-600" />
                  </div>
                  <h3 className="font-bold text-base text-gray-900 mb-1">✅ Menu Simpan Kontak terbuka</h3>
                  <p className="text-xs text-gray-500 mb-3">
                    Menu berbagi (Share Sheet) sudah terbuka di HP Anda. <strong>Scroll cari &amp; tap "Tambah ke Kontak" / "Add to Contacts"</strong> → data <strong>{card.name}</strong> sudah terisi otomatis → tap <strong>"Simpan"</strong> → kontak tersimpan di aplikasi Kontak HP. <strong>Tanpa folder Downloads.</strong>
                  </p>
                </>
              )}
              {saveState === 'opened' && (
                <>
                  <div className="h-16 w-16 rounded-full bg-green-100 mx-auto flex items-center justify-center mb-3">
                    <Check className="h-8 w-8 text-green-600" />
                  </div>
                  <h3 className="font-bold text-base text-gray-900 mb-1">✅ Safari membuka sheet Kontak</h3>
                  <p className="text-xs text-gray-500 mb-3">
                    Safari iOS menampilkan sheet <strong>"Add to Contacts"</strong> dengan data <strong>{card.name}</strong> sudah terisi. Tap <strong>"Create New Contact"</strong> → tap <strong>"Done"</strong> / <strong>"Simpan"</strong> → kontak tersimpan langsung di aplikasi Kontak HP. Tanpa folder Downloads.
                  </p>
                </>
              )}
              {saveState === 'android_download' && (
                <>
                  <div className="h-16 w-16 rounded-full bg-blue-100 mx-auto flex items-center justify-center mb-3">
                    <Download className="h-8 w-8 text-blue-600" />
                  </div>
                  <h3 className="font-bold text-base text-gray-900 mb-1">📄 File .vcf tersimpan di Downloads</h3>
                  <p className="text-xs text-gray-500 mb-3">
                    Browser HP Anda belum mendukung simpan langsung via menu Share, jadi file <code className="bg-gray-100 px-1 rounded">{card.name.replace(/\s+/g, '-').toLowerCase()}.vcf</code> tersimpan di folder <strong>Downloads</strong>. <strong>Buka folder Downloads</strong> di HP → tap file <code className="bg-gray-100 px-1 rounded">.vcf</code> tersebut → pilih <strong>"Simpan ke Kontak"</strong> / <strong>"Save contact"</strong> → kontak <strong>{card.name}</strong> tersimpan di aplikasi Kontak HP.
                  </p>
                </>
              )}
              {saveState === 'inapp' && (
                <>
                  <div className="h-16 w-16 rounded-full bg-amber-100 mx-auto flex items-center justify-center mb-3">
                    <AlertCircle className="h-8 w-8 text-amber-600" />
                  </div>
                  <h3 className="font-bold text-base text-gray-900 mb-1">⚠️ Buka di Chrome/Safari dulu</h3>
                  <p className="text-xs text-gray-500 mb-3">
                    Anda membuka kartu dari dalam aplikasi (WhatsApp/FB/Instagram). Browser bawaan aplikasi itu <strong>tidak bisa membuka aplikasi Kontak</strong> langsung. Buka link ini di <strong>Chrome/Safari</strong> → tekan "Simpan Kontak" → kontak tersimpan langsung.
                  </p>
                </>
              )}
              {saveState === 'desktop' && (
                <>
                  <div className="h-16 w-16 rounded-full bg-blue-100 mx-auto flex items-center justify-center mb-3">
                    <QrCode className="h-8 w-8 text-blue-600" />
                  </div>
                  <h3 className="font-bold text-base text-gray-900 mb-1">📱 Scan QR → simpan langsung ke kontak</h3>
                  <p className="text-xs text-gray-500 mb-3">
                    Anda di laptop/desktop. Scan QR di bawah dengan kamera HP → pilih <strong>"Tambah ke Kontak"</strong> → kontak <strong>{card.name}</strong> tersimpan langsung di HP. Tanpa folder Downloads, tanpa import manual.
                  </p>
                </>
              )}
              {saveState === 'cancelled' && (
                <>
                  <div className="h-16 w-16 rounded-full bg-gray-100 mx-auto flex items-center justify-center mb-3">
                    <AlertCircle className="h-8 w-8 text-gray-600" />
                  </div>
                  <h3 className="font-bold text-base text-gray-900 mb-1">Pilih cara simpan kontak</h3>
                  <p className="text-xs text-gray-500 mb-3">
                    Share Sheet dibatalkan. Pilih salah satu cara di bawah untuk simpan <strong>{card.name}</strong> ke aplikasi Kontak.
                  </p>
                </>
              )}

              {/* QR vCard — PROMINENT: scan kamera HP → kontak langsung, TANPA folder Downloads */}
              <div className="flex flex-col items-center bg-blue-50 border border-blue-200 rounded-2xl p-3 mb-3">
                <img src={qrContactUrl} alt="QR vCard" className="w-44 h-44" />
                <p className="text-[10px] text-blue-800 text-center mt-2 leading-relaxed">
                  💡 Buka kamera HP → arahkan ke QR ini → tap notifikasi <strong>"Tambah ke Kontak"</strong> → kontak <strong>{card.name}</strong> tersimpan langsung di HP. Tanpa folder Downloads, tanpa import manual.
                </p>
              </div>

              {/* In-app browser guidance — WhatsApp/FB/Instagram tidak bisa buka Kontak langsung */}
              {inAppBrowser && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 mb-3 text-left">
                  <div className="text-[10px] font-bold text-amber-900 uppercase tracking-wider mb-1.5">
                    ⚠️ Buka di Chrome/Safari untuk simpan ke Kontak
                  </div>
                  <div className="text-[10px] text-amber-800 mb-2 leading-relaxed">
                    Anda membuka kartu dari dalam aplikasi (WhatsApp/FB/Instagram). Browser bawaan aplikasi itu <strong>tidak bisa membuka aplikasi Kontak</strong> langsung — file .vcf sudah tersimpan di Downloads. Untuk simpan ke Kontak, buka link ini di browser Chrome/Safari, lalu tekan "Simpan Kontak".
                  </div>
                  {isiOS ? (
                    <div className="text-[10px] text-gray-700 bg-white rounded-lg p-2 border border-amber-200 leading-relaxed">
                      🍎 Di WhatsApp: tap <strong>⋮</strong> kanan atas → <strong>"Buka di Safari"</strong>.
                    </div>
                  ) : (
                    <a href={chromeIntentUrl} className="block w-full bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-2 rounded-full text-center">
                      🌐 Buka di Chrome
                    </a>
                  )}
                </div>
              )}

              {/* Section icon Home Screen */}
              {!installPromptShown && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 mb-3 text-left">
                  <div className="text-[10px] font-bold text-amber-900 uppercase tracking-wider mb-2">
                    📱 Pasang Icon di Home Screen HP:
                  </div>

                  {!isMobile ? (
                    /* Laptop */
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-2">
                      <div className="text-[10px] text-blue-900 mb-2">
                        ⚠️ Anda di Laptop. Fitur ini hanya untuk HP.
                        <br/>Klik tombol di bawah → kirim link ke HP → buka di HP.
                      </div>
                      <button
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(typeof window !== 'undefined' ? window.location.href : `https://smartglobalmandiri.com/${card.slug}`)
                            alert('📋 Link disalin! Kirim ke HP via WhatsApp.')
                          } catch {}
                        }}
                        className="w-full bg-blue-600 text-white text-xs font-bold py-2 rounded-full"
                      >
                        📋 Copy Link (kirim ke HP)
                      </button>
                    </div>
                  ) : (
                    /* HP */
                    <>
                      <div className="bg-white rounded-lg p-2 border border-amber-200 mb-2">
                        <div className="text-[10px] font-bold text-gray-900 mb-1.5">Cara Pasang (2 langkah):</div>
                        <div className="text-[10px] text-gray-700 space-y-1.5">
                          <div>
                            <strong>📱 Android:</strong>
                            <br/>1. Tap <strong>⋮</strong> di kanan atas Chrome
                            <br/>2. Pilih <strong>"Tambahkan ke Layar utama"</strong>
                            <br/>3. Tap <strong>"Tambah"</strong>
                          </div>
                          <div className="border-t pt-1.5">
                            <strong>🍎 iPhone:</strong>
                            <br/>1. Tap icon <strong>Share</strong> (panah atas)
                            <br/>2. Pilih <strong>"Tambahkan ke Layar Utama"</strong>
                            <br/>3. Tap <strong>"Tambah"</strong>
                          </div>
                        </div>
                      </div>
                      <div className="bg-green-50 border border-green-200 rounded-lg p-2 mb-2">
                        <div className="text-[9px] text-green-800">
                          ✅ Icon <strong>{card.name}</strong> muncul di home screen
                          <br/>✅ Klik icon → langsung buka kartu {card.name}
                        </div>
                      </div>
                      <button
                        onClick={triggerInstall}
                        className="w-full bg-gray-800 hover:bg-gray-900 text-white text-xs font-bold py-2.5 rounded-full"
                      >
                        📱 Buka Menu Tambah Icon
                      </button>
                    </>
                  )}
                </div>
              )}

              <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3 mb-3 text-left">
                <div className="text-[10px] font-bold text-blue-900 uppercase tracking-wider mb-1.5">
                  Kontak belum tersimpan di aplikasi Kontak? Coba:
                </div>
                <div className="space-y-2">
                  <a
                    href={vcardApiUrl}
                    className="block w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2 rounded-full text-center"
                  >
                    📇 Buka file .vcf (aplikasi Kontak)
                  </a>
                  <button
                    onClick={downloadVCard}
                    className="block w-full bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold py-2 rounded-full"
                  >
                    ⬇️ Download file .vcf (alternatif — perlu import manual)
                  </button>
                </div>
              </div>

              {/* (mini QR dihapus — QR prominent sudah tampil di atas, kontekstual per saveState) */}

              {/* Stats Views Real-time mini */}
              {stats && (
                <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-2xl p-3 mb-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1.5">
                      <Activity className="h-3.5 w-3.5 text-blue-600" />
                      <span className="text-[10px] font-bold text-gray-900 uppercase tracking-wider">Stats Views</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-green-500"></span>
                      </span>
                      <span className="text-[8px] text-green-600 font-bold">LIVE</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <div className="bg-white rounded-lg p-1.5 text-center">
                      <div className="text-base font-black text-gray-900">{stats.totalViews}</div>
                      <div className="text-[8px] text-gray-500">Total</div>
                    </div>
                    <div className="bg-white rounded-lg p-1.5 text-center">
                      <div className="text-base font-black text-green-700">~{stats.estimatedTodayViews}</div>
                      <div className="text-[8px] text-gray-500">Hari Ini</div>
                    </div>
                    <div className="bg-white rounded-lg p-1.5 text-center">
                      <div className="text-base font-black text-amber-700">~{stats.estimatedWeekViews}</div>
                      <div className="text-[8px] text-gray-500">Minggu</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="space-y-2">
                <button
                  onClick={() => setShowQRModal(true)}
                  className="block w-full bg-gray-900 text-white text-xs font-bold py-2.5 rounded-full hover:bg-gray-800"
                >
                  📱 Tampilkan QR Code Besar
                </button>
                <button
                  onClick={() => setShowSaveModal(false)}
                  className="block w-full bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold py-2.5 rounded-full"
                >
                  Selesai
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
