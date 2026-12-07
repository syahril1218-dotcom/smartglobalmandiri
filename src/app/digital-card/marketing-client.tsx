'use client'

import { useState, useEffect } from 'react'
import {
  Share2, MessageCircle, Video, Phone, Mail, Globe, ShoppingBag, MapPin,
  Check, X, ArrowRight, Sparkles, Zap, Shield, Smartphone, QrCode, ExternalLink,
  Send, Instagram, Facebook, Twitter, Youtube, Music2,
  Wallet, RefreshCw, TrendingUp, Copy, Linkedin
} from 'lucide-react'
import { THEMES, FONTS } from '@/lib/card-themes'

interface SampleCard {
  id: string
  slug: string
  name: string
  companyName: string | null
  position: string
  photo: string | null
  tagline: string | null
  theme: string
}

export function MarketingClient({ sampleCards, landingShortUrl }: { sampleCards: SampleCard[]; landingShortUrl?: string | null }) {
  const [form, setForm] = useState({
    name: '',
    companyName: '',
    position: '',
    whatsapp: '',
    email: '',
    ecommerce: '',
    website: '',
    address: '',
    tagline: '',
    theme: 'navy',
    bgColor: '',
    accentColor: '',
    font: 'inter',
    shortSlug: '',
    hideOrderCta: false,
    hideProductsSection: false,
    photoUrl: '',
    // Social media
    sosmedWhatsapp: '',
    sosmedTelegram: '',
    sosmedInstagram: '',
    sosmedFacebook: '',
    sosmedTiktok: '',
    sosmedTwitter: '',
    sosmedYoutube: '',
    // Customer products
    productUrl: '',
    // Reseller referral
    resellerPhone: '',
    // Pilihan paket
    selectedPackage: 'basic',
    notes: '',
  })
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [shareCopied, setShareCopied] = useState(false)
  const [trialCopied, setTrialCopied] = useState(false)
  const [shortUrl, setShortUrl] = useState<string | null>(landingShortUrl || null)
  const [generatingShort, setGeneratingShort] = useState(false)

  // Helper: cek fitur per paket
  const pkgFeatures = {
    basic: {
      customColor: false,
      shortLinkCustom: false,
      hideCTA: false,
      produkCustomer: false,
      ecommerce: false,
      logo: false,
      gallery: false,
    },
    medium: {
      customColor: false,
      shortLinkCustom: true,
      hideCTA: false,
      produkCustomer: false,
      ecommerce: true,
      logo: false,
      gallery: false,
    },
    premium: {
      customColor: true,
      shortLinkCustom: true,
      hideCTA: true,
      produkCustomer: true,
      ecommerce: true,
      logo: true,
      gallery: false,
    },
    vip: {
      customColor: true,
      shortLinkCustom: true,
      hideCTA: true,
      produkCustomer: true,
      ecommerce: true,
      logo: true,
      gallery: true,
    },
  }
  const pkgFeaturesData = pkgFeatures[form.selectedPackage as keyof typeof pkgFeatures] || pkgFeatures.basic

  // Helper: render disabled field dengan label
  const LockedField = ({ children, label }: { children: React.ReactNode; label?: string }) => (
    <div className="relative">
      <div className="opacity-40 pointer-events-none">{children}</div>
      {label && (
        <div className="absolute top-0 right-0 bg-gray-600 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-bl rounded-tr">
          🔒 {label}
        </div>
      )}
    </div>
  )

  // URL share: /free-knd-trial — URL completely baru, metadata super clean (no duplicates)
  // LANDSCAPE 1200x630 → WA LARGE PREVIEW (image full-width atas, text bawah)
  const shareUrl = 'https://smartglobalmandiri.com/free-knd-trial'

  // Copy URL — pakai direct URL (bukan TinyURL) supaya poster muncul di WA
  const copyUrlOnly = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setShareCopied(true)
      setTimeout(() => setShareCopied(false), 2500)
    } catch {}
  }

  // === TRIAL PROMO SHARE ===
  // Hooked ad text khusus untuk promo trial 1 bulan
  const trialHookedAd = `🔥 *DAPATKAN SEGERA...!!!* 🔥

🎁 _GRATIS Selama 1 Bulan!_
*KARTU NAMA DIGITAL — SGM STORE*

⚠️ JANGAN SAMPAI KEHILANGAN MOMENT!
Kartu nama digital yang akan mengubah cara Anda berbagi kontak — *GRATIS penuh 1 bulan!*

━━━━━━━━━━━━━━━━━━━━
✨ *KENAPA HARUS PILIH KARTU NAMA DIGITAL?*
━━━━━━━━━━━━━━━━━━━━

📱 *SIMPLE — Dibawa dalam HP!*
Tinggal buka link, semua kontak Anda tampil elegan. Tidak perlu bawa kartu fisik tebal yang mudah terselip & hilang.

📋 *SEMUA DATA LENGKAP dalam 1 LINK!*
WhatsApp · Telegram · Instagram · Facebook · Email · Website — semua terhubung rapi dalam satu halaman digital.

📤 *MUDAH SHARE DATA/KONTAK!*
1 link untuk semua. Share ke WhatsApp, email, sosmed — ke siapa saja, kapan saja, tanpa batas.

✏️ *MUDAH DI-EDIT!*
Ganti nomor? Pindah kantor? Ganti jabatan? Update data kapan saja — link tetap sama, semua kontak otomatis dapat info terbaru.

🔳 *TAMPILAN BARCODE + DAPAT DICETAK!*
QR Code otomatis tersedia. Scan langsung → save contact ke HP. Bisa juga di-cetak di kartu fisik, banner, atau brosur.

💧 *TIDAK MUDAH KOTOR / RUSAK!*
Berbeda dengan kartu fisik yang mudah kotor, lembab, terlipat, atau rusak — kartu digital selalu tampil sempurna 24/7.

📊 *DAPAT MELIHAT VIEW STATISTICS!*
Tahu berapa orang sudah buka kartu Anda, kapan, dari device apa. Kartu fisik tidak bisa lacak siapa yang sudah terima!

🎨 *DAN BANYAK LAGI...*
✅ 17 Tema + 12 Font pilihan
✅ Short Link siap di-share
✅ Save Contact otomatis
✅ Responsif di HP/Tablet/PC
✅ Tampil profesional & modern

━━━━━━━━━━━━━━━━━━━━
🎁 *PROMO KHUSUS — GRATIS 1 BULAN!*
━━━━━━━━━━━━━━━━━━━━

Coba sepuasnya 1 bulan penuh — *TANPA BIAYA, TANPA KOMITMEN!*
Setelah 1 bulan, bebas pilih paket Basic/Medium/Premium/VIP.
Tidak mau lanjut? Tidak apa-apa — kartu otomatis nonaktif.

⏰ *PROMO TERBATAS! SEGERA KLAIM SEBELUM HABIS!*

👉 *Klik link di bawah untuk klaim GRATIS sekarang:*`

  const copyTrialLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setTrialCopied(true)
      setTimeout(() => setTrialCopied(false), 2500)
    } catch {}
  }

  const shareTrialPromo = async (platform?: string) => {
    const url = shareUrl
    const title = '🎁 TRIAL GRATIS 1 Bulan — Kartu Nama Digital SGM Store'
    const text = `${trialHookedAd}\n\n${url}`

    if (platform === 'native' || !platform) {
      if (navigator.share) {
        try { await navigator.share({ title, text, url }); return } catch {}
      }
      try { await navigator.clipboard.writeText(text); setTrialCopied(true); setTimeout(() => setTrialCopied(false), 2500) } catch {}
      return
    }

    const encodedUrl = encodeURIComponent(url)
    let shareUrl_ = ''
    switch (platform) {
      case 'whatsapp': shareUrl_ = `https://wa.me/?text=${encodeURIComponent(text)}`; break
      case 'telegram': shareUrl_ = `https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent(title)}`; break
      case 'facebook': shareUrl_ = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`; break
      case 'twitter': shareUrl_ = `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodedUrl}`; break
      case 'email': shareUrl_ = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(text)}`; break
    }
    if (shareUrl_) window.open(shareUrl_, '_blank', 'noopener')
  }

  // Share landing page — pakai DIRECT URL (bukan TinyURL) supaya OG poster muncul
  const shareLandingPage = async (platform?: string) => {
    const url = shareUrl
    const title = '🚀 Kartu Nama Digital Profesional — Mulai Rp 50.000!'
    const text = `${title}\n\n${url}`

    if (platform === 'native' || !platform) {
      if (navigator.share) {
        try { await navigator.share({ title, text: url, url }); return } catch {}
      }
      try { await navigator.clipboard.writeText(url); setShareCopied(true); setTimeout(() => setShareCopied(false), 2500) } catch {}
      return
    }

    const encodedUrl = encodeURIComponent(url)
    let shareUrl_ = ''
    switch (platform) {
      case 'whatsapp': shareUrl_ = `https://wa.me/?text=${encodeURIComponent(text)}`; break
      case 'telegram': shareUrl_ = `https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent(title)}`; break
      case 'facebook': shareUrl_ = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`; break
      case 'twitter': shareUrl_ = `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodedUrl}`; break
      case 'email': shareUrl_ = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(text)}`; break
    }
    if (shareUrl_) window.open(shareUrl_, '_blank', 'noopener')
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name || !form.whatsapp) return
    setSubmitting(true)

    // Build social media object — only non-empty
    const socialMedia: Record<string, string> = {}
    if (form.sosmedWhatsapp) socialMedia.whatsapp = form.sosmedWhatsapp
    if (form.sosmedTelegram) socialMedia.telegram = form.sosmedTelegram
    if (form.sosmedInstagram) socialMedia.instagram = form.sosmedInstagram
    if (form.sosmedFacebook) socialMedia.facebook = form.sosmedFacebook
    if (form.sosmedTiktok) socialMedia.tiktok = form.sosmedTiktok
    if (form.sosmedTwitter) socialMedia.twitter = form.sosmedTwitter
    if (form.sosmedYoutube) socialMedia.youtube = form.sosmedYoutube
    const socialMediaStr = Object.keys(socialMedia).length > 0
      ? Object.entries(socialMedia).map(([k, v]) => `  ${k}: ${v}`).join('\n')
      : '  (tidak ada)'

    // Package info
    const packageInfo: Record<string, { name: string; price: string; duration: string; features: string[] }> = {
      basic: { name: 'Basic', price: 'Rp 50.000', duration: '6 bulan', features: ['1 Kartu', '17 Tema + 12 Font', '7 Sosmed + WA', 'Short Link Random', 'QR Code', 'Save Contact', 'Stats Views', '3 Foto Produk'] },
      medium: { name: 'Medium', price: 'Rp 100.000', duration: '12 bulan', features: ['Semua Basic', 'Short Link Custom', 'Stats Real-time', 'E-Commerce Link', '6 Foto Produk', 'Update 5x gratis', 'Custom Tagline'] },
      premium: { name: 'Premium', price: 'Rp 300.000', duration: '12 bulan', features: ['Semua Medium', 'SEO + Google Index', 'Custom Color', 'Hide CTA & Backlink', '9 Foto Produk', 'Logo Perusahaan', 'QR Code Generator', 'Update Unlimited', 'Priority Support'] },
      vip: { name: 'VIP', price: 'Rp 500.000', duration: '12 bulan', features: ['Semua Premium', 'Multi-Photo Gallery (12 foto)', 'Video Profil Perusahaan', 'Regenerate Short Link', 'Custom Domain', 'Hide Footer SGM', 'Konsultasi Branding 1jam', 'Priority Queue 6 jam', 'Support 24/7'] },
    }
    const pkg = packageInfo[form.selectedPackage] || packageInfo.basic

    // Send via WhatsApp to SGM admin — format pesan lengkap
    const message = `*🎉 PERMINTAAN KARTU NAMA DIGITAL*

━━━━━━━━━━━━━━━━━━
📦 PAKET DIPILIH
━━━━━━━━━━━━━━━━━━
Paket: ${pkg.name}
Harga: ${pkg.price}
Masa Aktif: ${pkg.duration}
Fitur: ${pkg.features.join(', ')}

━━━━━━━━━━━━━━━━━━
📋 DATA PRIBADI
━━━━━━━━━━━━━━━━━━
Nama: ${form.name}
Jabatan: ${form.position || '-'}
Tagline: ${form.tagline || '-'}

━━━━━━━━━━━━━━━━━━
🏢 PERUSAHAAN
━━━━━━━━━━━━━━━━━━
Nama Perusahaan: ${form.companyName || '-'}
Website: ${form.website || '-'}
Alamat Kantor: ${form.address || '-'}

━━━━━━━━━━━━━━━━━━
📞 KONTAK
━━━━━━━━━━━━━━━━━━
WhatsApp: ${form.whatsapp}
Email: ${form.email || '-'}
E-Commerce: ${form.ecommerce || '-'}

━━━━━━━━━━━━━━━━━━
📱 SOSIAL MEDIA
━━━━━━━━━━━━━━━━━━
${socialMediaStr}

━━━━━━━━━━━━━━━━━━
🎨 DESAIN
━━━━━━━━━━━━━━━━━━
Tema Warna: ${form.theme}${form.theme === 'custom' ? `
Warna Background: ${form.bgColor || '-'}
Warna Aksen: ${form.accentColor || '-'}` : ''}
Font: ${form.font}
Custom Short Link: tinyurl.com/${form.shortSlug || '(default: nama customer)'}
Foto Profil: ${form.photoUrl ? form.photoUrl : 'Akan dikirim via WhatsApp'}

━━━━━━━━━━━━━━━━━━
🛍️ PRODUK CUSTOMER
━━━━━━━━━━━━━━━━━━
URL Website/E-commerce Produk: ${form.productUrl || '-'}

━━━━━━━━━━━━━━━━━━
🤝 RESELLER REFERRAL (untuk komisi 10%)
━━━━━━━━━━━━━━━━━━
Nomor HP Reseller: ${form.resellerPhone || '(tidak ada — customer langsung)'}

━━━━━━━━━━━━━━━━━━
📝 CATATAN / REQUEST KHUSUS
━━━━━━━━━━━━━━━━━━
${form.notes || '-'}

━━━━━━━━━━━━━━━━━━
Mohon info detail & harga. Terima kasih! 🙏`

    const waLink = `https://wa.me/6282122154618?text=${encodeURIComponent(message)}`
    window.open(waLink, '_blank')

    setSubmitting(false)
    setSubmitted(true)
  }

  const features = [
    { icon: Wallet, title: 'Hemat Biaya', desc: 'Berlaku 6 bulan - 1 tahun. Tidak perlu cetak ulang kalau ganti nomor/jabatan. Kartu fisik habis = harus cetak lagi.' },
    { icon: RefreshCw, title: 'Update Berdasarkan Paket', desc: 'Ganti nomor WhatsApp, email, atau jabatan? Update sesuai paket (Basic: tidak, Medium: 5x, Premium/VIP: unlimited). Kartu fisik harus buang yang lama.' },
    { icon: Share2, title: 'Share Tak Terbatas', desc: '1 link bisa di-share ke ribuan orang via WhatsApp, email, sosmed. Tidak terbatas stok seperti kartu fisik.' },
    { icon: TrendingUp, title: 'Statistik Real-time', desc: 'Tahu berapa orang sudah buka kartu Anda, kapan, dan dari mana. Kartu fisik tidak bisa track siapa yang sudah terima.' },
    { icon: Globe, title: 'SEO & Google Index', desc: 'Kartu digital terindex Google (Paket Premium & VIP). Orang bisa ketemu Anda saat search nama/perusahaan. Kartu fisik tidak ada SEO value.' },
    { icon: Smartphone, title: 'Semua Kontak dalam 1 Link', desc: 'WhatsApp, Telegram, IG, FB, TikTok, X, YouTube, email, e-commerce, alamat, produk — semua di satu halaman. Kartu fisik space terbatas.' },
    { icon: QrCode, title: 'QR Code Ready', desc: 'Cetak QR code ke kartu fisik, brosur, banner, toko. Scan → buka kartu digital. Hybrid digital + fisik.' },
    { icon: Sparkles, title: 'Tampil Profesional & Modern', desc: 'Desain elegant, responsif di HP/tablet/PC, animasi smooth, tema warna custom. Kartu fisik ketinggalan zaman.' },
  ]

  const contactTypes = [
    { icon: MessageCircle, label: 'WhatsApp', color: 'bg-green-500' },
    { icon: Send, label: 'Telegram', color: 'bg-sky-500' },
    { icon: Phone, label: 'Voice Call', color: 'bg-blue-500' },
    { icon: Video, label: 'Video Call', color: 'bg-purple-500' },
    { icon: Instagram, label: 'Instagram', color: 'bg-pink-500' },
    { icon: Facebook, label: 'Facebook', color: 'bg-blue-600' },
    { icon: Music2, label: 'TikTok', color: 'bg-black border border-white/20' },
    { icon: Linkedin, label: 'LinkedIn', color: 'bg-blue-700' },
    { icon: Twitter, label: 'X / Twitter', color: 'bg-gray-900 border border-white/20' },
    { icon: Youtube, label: 'YouTube', color: 'bg-red-600' },
    { icon: Mail, label: 'Email', color: 'bg-amber-500' },
    { icon: ShoppingBag, label: 'E-Commerce', color: 'bg-orange-500' },
    { icon: Globe, label: 'Website', color: 'bg-cyan-500' },
    { icon: MapPin, label: 'Alamat', color: 'bg-red-500' },
    { icon: Share2, label: 'Share', color: 'bg-pink-500' },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 text-white">
      {/* POSTER BOMBASTIS ELEGAN — paling atas, full-width visual */}
      <section className="relative overflow-hidden bg-gradient-to-br from-black via-amber-950 to-yellow-900">
        {/* Gold particle pattern */}
        <div className="absolute inset-0 pointer-events-none opacity-30">
          <div className="absolute top-10 left-10 w-2 h-2 bg-amber-400 rounded-full animate-pulse"></div>
          <div className="absolute top-32 left-1/4 w-1.5 h-1.5 bg-yellow-300 rounded-full animate-pulse" style={{ animationDelay: '0.5s' }}></div>
          <div className="absolute top-20 right-1/4 w-2 h-2 bg-amber-300 rounded-full animate-pulse" style={{ animationDelay: '1s' }}></div>
          <div className="absolute top-48 right-10 w-1.5 h-1.5 bg-yellow-400 rounded-full animate-pulse" style={{ animationDelay: '1.5s' }}></div>
          <div className="absolute bottom-20 left-1/3 w-2 h-2 bg-amber-400 rounded-full animate-pulse" style={{ animationDelay: '2s' }}></div>
          <div className="absolute bottom-32 right-1/3 w-1.5 h-1.5 bg-yellow-300 rounded-full animate-pulse" style={{ animationDelay: '2.5s' }}></div>
        </div>

        {/* Glow background */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-amber-500/20 blur-3xl"></div>
        </div>

        <div className="relative container mx-auto px-4 py-12 sm:py-16 max-w-5xl">
          {/* Top badge */}
          <div className="flex justify-center mb-6">
            <div className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-400 to-yellow-500 text-gray-900 text-[10px] font-black px-4 py-1.5 rounded-full shadow-2xl uppercase tracking-widest">
              ✨ Layanan Premium Eksklusif ✨
            </div>
          </div>

          {/* Main poster content — 2 column layout */}
          <div className="grid lg:grid-cols-2 gap-8 items-center">
            {/* LEFT — Big bold typography + CTA */}
            <div className="text-center lg:text-left">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black mb-3 leading-none">
                <span className="block text-white drop-shadow-2xl">KARTU NAMA</span>
                <span className="block bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 bg-clip-text text-transparent text-5xl sm:text-6xl lg:text-7xl">
                  DIGITAL
                </span>
                <span className="block text-white/90 text-2xl sm:text-3xl lg:text-4xl mt-2 font-bold">Profesional & Elegan</span>
              </h1>

              <p className="text-sm sm:text-base text-amber-100/80 max-w-md mx-auto lg:mx-0 mb-5">
                Satu link untuk semua kontak Anda. Share ke siapa saja, di mana saja. Terhubung 7 sosmed, email, website, e-commerce & semua produk Anda.
              </p>

              {/* Price tag */}
              <div className="inline-flex items-center gap-3 bg-black/40 backdrop-blur border border-amber-400/30 rounded-2xl px-5 py-3 mb-5">
                <div className="text-left">
                  <div className="text-[9px] text-amber-300 uppercase tracking-wider font-bold">Mulai dari</div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-amber-500/60 line-through text-sm">Rp 150rb</span>
                    <span className="text-3xl font-black bg-gradient-to-r from-amber-300 to-yellow-500 bg-clip-text text-transparent">Rp 50rb</span>
                  </div>
                </div>
                <div className="bg-red-600 text-white text-[10px] font-bold px-2 py-1 rounded animate-pulse">
                  DISC 67%
                </div>
              </div>

              {/* CTA Button — link ke landing page */}
              <div className="flex flex-wrap gap-3 justify-center lg:justify-start">
                <a
                  href="#order"
                  className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-400 to-yellow-500 text-gray-900 font-black px-8 py-4 rounded-full hover:scale-110 transition-transform shadow-2xl text-base animate-pulse"
                >
                  🚀 PESAN SEKARANG <ArrowRight className="h-5 w-5" />
                </a>
                <a
                  href="#pricing"
                  className="inline-flex items-center gap-2 bg-white/10 border-2 border-amber-400/50 text-white px-6 py-4 rounded-full hover:bg-white/20 transition-colors text-sm font-semibold"
                >
                  💰 Lihat Harga
                </a>
              </div>

              {/* Trust badges */}
              <div className="flex flex-wrap gap-3 justify-center lg:justify-start mt-5 text-[10px] text-amber-200/80">
                <div className="flex items-center gap-1">
                  <Check className="h-3 w-3 text-green-400" /> Garansi 1 Tahun
                </div>
                <div className="flex items-center gap-1">
                  <Check className="h-3 w-3 text-green-400" /> Update Gratis
                </div>
                <div className="flex items-center gap-1">
                  <Check className="h-3 w-3 text-green-400" /> SEO Friendly
                </div>
                <div className="flex items-center gap-1">
                  <Check className="h-3 w-3 text-green-400" /> 17 Tema + 12 Font
                </div>
              </div>
            </div>

            {/* RIGHT — Mockup kartu nama digital visual */}
            <div className="relative flex justify-center">
              {/* Glow behind card */}
              <div className="absolute inset-0 bg-amber-500/30 blur-3xl rounded-full"></div>

              {/* Mockup card — premium look */}
              <div className="relative w-full max-w-sm">
                <div className="bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 rounded-3xl p-6 shadow-2xl border-2 border-amber-400/30 transform hover:scale-105 transition-transform">
                  {/* Top decoration */}
                  <div className="absolute -top-2 -right-2 bg-gradient-to-r from-amber-400 to-yellow-500 text-gray-900 text-[9px] font-black px-3 py-1 rounded-full shadow-lg uppercase tracking-wider">
                    ⭐ Premium
                  </div>

                  {/* Avatar + name — photo asli Budi Santoso */}
                  <div className="text-center mb-4">
                    <div className="mx-auto w-24 h-24 rounded-full bg-gradient-to-br from-amber-400 to-yellow-500 p-1 mb-3 shadow-xl ring-2 ring-amber-300/50">
                      <div className="w-full h-full rounded-full overflow-hidden bg-white/10 flex items-center justify-center relative">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="https://i.pravatar.cc/300?img=33"
                          alt="Budi Santoso — CEO & Founder PT. Santoso Group"
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                          loading="eager"
                          onError={(e) => {
                            const t = e.currentTarget as HTMLImageElement
                            t.style.display = 'none'
                            const parent = t.parentElement
                            if (parent) {
                              const fallback = document.createElement('span')
                              fallback.className = 'text-3xl font-black text-white'
                              fallback.textContent = 'B'
                              parent.appendChild(fallback)
                            }
                          }}
                        />
                        {/* Online badge */}
                        <div className="absolute bottom-0 right-0 w-5 h-5 bg-green-500 rounded-full border-2 border-slate-900 flex items-center justify-center">
                          <div className="w-2 h-2 bg-white rounded-full"></div>
                        </div>
                      </div>
                    </div>
                    <h3 className="font-black text-lg text-white tracking-tight" style={{ fontFamily: 'Georgia, serif' }}>Budi Santoso</h3>
                    <div className="flex items-center justify-center gap-2 my-1">
                      <div className="h-0.5 w-6 bg-gradient-to-r from-amber-400 to-yellow-500"></div>
                      <p className="text-xs font-semibold text-amber-300" style={{ fontFamily: 'Georgia, serif' }}>CEO & Founder</p>
                      <div className="h-0.5 w-6 bg-gradient-to-r from-amber-400 to-yellow-500"></div>
                    </div>
                    <p className="text-[10px] text-white/60" style={{ fontFamily: 'Georgia, serif' }}>PT. Santoso Group</p>
                    <p className="text-[9px] italic text-white/50 mt-1" style={{ fontFamily: 'Georgia, serif' }}>"Building Tomorrow's Business"</p>
                  </div>

                  {/* Contact buttons mini */}
                  <div className="grid grid-cols-4 gap-2 mb-3">
                    <div className="bg-green-500/20 rounded-lg p-1.5 flex items-center justify-center">
                      <MessageCircle className="h-3.5 w-3.5 text-green-400" />
                    </div>
                    <div className="bg-pink-500/20 rounded-lg p-1.5 flex items-center justify-center">
                      <Instagram className="h-3.5 w-3.5 text-pink-400" />
                    </div>
                    <div className="bg-blue-600/20 rounded-lg p-1.5 flex items-center justify-center">
                      <Facebook className="h-3.5 w-3.5 text-blue-400" />
                    </div>
                    <div className="bg-red-600/20 rounded-lg p-1.5 flex items-center justify-center">
                      <Youtube className="h-3.5 w-3.5 text-red-400" />
                    </div>
                  </div>

                  {/* Mini stats */}
                  <div className="grid grid-cols-3 gap-1.5 bg-white/5 rounded-lg p-2">
                    <div className="text-center">
                      <div className="text-xs font-black text-white">128</div>
                      <div className="text-[7px] text-white/50">Views</div>
                    </div>
                    <div className="text-center">
                      <div className="text-xs font-black text-amber-300">42</div>
                      <div className="text-[7px] text-white/50">Hari Ini</div>
                    </div>
                    <div className="text-center">
                      <div className="text-xs font-black text-green-400">7</div>
                      <div className="text-[7px] text-white/50">Sosmed</div>
                    </div>
                  </div>

                  {/* QR Code mini */}
                  <div className="flex items-center justify-center gap-2 mt-3 bg-white/5 rounded-lg p-2">
                    <div className="bg-white rounded p-1">
                      <QrCode className="h-6 w-6 text-gray-900" />
                    </div>
                    <div className="text-left flex-1">
                      <div className="text-[9px] font-bold text-white">Scan QR Code</div>
                      <div className="text-[7px] text-white/50">Atau klik link di bawah</div>
                    </div>
                  </div>
                </div>

                {/* Floating accent dots */}
                <div className="absolute -top-4 -left-4 w-3 h-3 bg-amber-400 rounded-full animate-pulse shadow-lg"></div>
                <div className="absolute -bottom-4 -right-4 w-3 h-3 bg-yellow-300 rounded-full animate-pulse shadow-lg" style={{ animationDelay: '1s' }}></div>
              </div>
            </div>
          </div>

          {/* IKLAN HOOKED BOMBASTIS — di bawah poster, di atas link */}
          <div className="mt-8 max-w-2xl mx-auto">
            <div className="bg-gradient-to-r from-red-600 via-orange-500 to-amber-500 rounded-3xl p-5 shadow-2xl border-2 border-amber-300">
              <div className="text-center">
                <div className="text-2xl sm:text-3xl font-black text-white mb-2 drop-shadow-lg">
                  🔥 JANGAN SAMPAI KETINGALAN!
                </div>
                <div className="text-sm text-white/90 mb-3">
                  Profesional lain sudah mulai beralih ke kartu nama digital. Masih gunakan kartu fisik yang ribet dibawa, cepat habis, mudah kotor/rusak, tercecer &amp; mudah hilang?
                </div>
                <div className="grid grid-cols-3 gap-2 mb-3">
                  <div className="bg-white/20 backdrop-blur rounded-xl p-2">
                    <div className="text-xs font-bold text-white">⏰ Cepat</div>
                    <div className="text-[9px] text-white/80">Jadi dalam 1 hari</div>
                  </div>
                  <div className="bg-white/20 backdrop-blur rounded-xl p-2">
                    <div className="text-xs font-bold text-white">💰 Murah</div>
                    <div className="text-[9px] text-white/80">Mulai Rp 50rb</div>
                  </div>
                  <div className="bg-white/20 backdrop-blur rounded-xl p-2">
                    <div className="text-xs font-bold text-white">🚀 Profesional</div>
                    <div className="text-[9px] text-white/80">17 tema + 12 font</div>
                  </div>
                </div>
                <div className="bg-black/30 rounded-xl p-2 mb-3">
                  <div className="text-[10px] text-amber-200 font-bold">
                    ⚡ PROMO BERAKHIR SEGERA — DISC 67%!
                  </div>
                  <div className="text-[9px] text-white/70">
                    10 customer pertama dapat BONUS Update 3x gratis
                  </div>
                </div>
                <a
                  href="#order"
                  className="inline-flex items-center gap-2 bg-white text-gray-900 font-black px-6 py-3 rounded-full hover:scale-110 transition-transform shadow-xl text-sm animate-pulse"
                >
                  🚀 KLAIM PROMO SEKARANG <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>

          {/* Link landing page jelas di bawah iklan */}
          <div className="mt-6 text-center">
            <div className="inline-block bg-white/5 backdrop-blur border border-amber-400/30 rounded-2xl px-5 py-3">
              <div className="text-[10px] text-amber-300 uppercase tracking-wider font-bold mb-1">🔗 Link Landing Page</div>
              <a
                href={shareUrl}
                className="text-sm font-mono text-white hover:text-amber-300 transition-colors break-all"
              >
                {shareUrl.replace(/^https?:\/\//, '')}
              </a>
              <div className="mt-2 text-[10px] text-white/60">
                Klik link di atas → atau klik tombol "🚀 KLAIM PROMO SEKARANG"
              </div>
            </div>
          </div>

          {/* Stats counter row */}
          <div className="grid grid-cols-4 gap-3 max-w-3xl mx-auto mt-8">
            <div className="text-center bg-white/5 backdrop-blur border border-amber-400/20 rounded-2xl p-3">
              <div className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-amber-300 to-yellow-500 bg-clip-text text-transparent">17</div>
              <div className="text-[9px] text-amber-200/70 uppercase tracking-wider">Tema</div>
            </div>
            <div className="text-center bg-white/5 backdrop-blur border border-amber-400/20 rounded-2xl p-3">
              <div className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-amber-300 to-yellow-500 bg-clip-text text-transparent">12</div>
              <div className="text-[9px] text-amber-200/70 uppercase tracking-wider">Font</div>
            </div>
            <div className="text-center bg-white/5 backdrop-blur border border-amber-400/20 rounded-2xl p-3">
              <div className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-amber-300 to-yellow-500 bg-clip-text text-transparent">7+</div>
              <div className="text-[9px] text-amber-200/70 uppercase tracking-wider">Sosmed</div>
            </div>
            <div className="text-center bg-white/5 backdrop-blur border border-amber-400/20 rounded-2xl p-3">
              <div className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-amber-300 to-yellow-500 bg-clip-text text-transparent">4</div>
              <div className="text-[9px] text-amber-200/70 uppercase tracking-wider">Paket</div>
            </div>
          </div>
        </div>

        {/* Bottom gradient fade */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-slate-900 to-transparent pointer-events-none"></div>
      </section>

      {/* HERO BOMBASTIS (existing) */}
      <section className="relative overflow-hidden">
        {/* Animated background blobs */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 rounded-full bg-amber-500/20 blur-3xl animate-pulse"></div>
          <div className="absolute top-1/2 right-1/4 w-96 h-96 rounded-full bg-pink-500/20 blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
          <div className="absolute bottom-0 left-1/3 w-96 h-96 rounded-full bg-cyan-500/20 blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
        </div>

        <div className="relative container mx-auto px-4 py-12 sm:py-20 max-w-5xl">
          {/* Urgency badge */}
          <div className="flex justify-center mb-4">
            <div className="inline-flex items-center gap-2 bg-gradient-to-r from-red-500 to-orange-500 text-white text-xs font-bold px-4 py-2 rounded-full shadow-lg animate-pulse">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
              </span>
              🎉 PROMO LAUNCHING — LIMITED TIME!
            </div>
          </div>

          {/* Title with gradient + glow */}
          <div className="text-center mb-6">
            <h2 className="text-4xl sm:text-6xl font-black mb-3 leading-tight">
              <span className="block text-white drop-shadow-2xl">Kartu Nama Digital</span>
              <span className="block bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 bg-clip-text text-transparent mt-2 text-5xl sm:text-7xl">
                Profesional & Elegan
              </span>
            </h2>
            <p className="text-sm sm:text-lg text-white/80 max-w-3xl mx-auto mb-2">
              Satu link untuk semua kontak Anda. Share ke siapa saja, di mana saja.
            </p>
            <p className="text-xs sm:text-sm text-amber-300 max-w-3xl mx-auto">
              ✨ Terhubung WhatsApp, Telegram, Facebook, IG, TikTok, X, YouTube, email, website, e-commerce & semua produk Anda
            </p>
          </div>

          {/* Stats counter — social proof */}
          <div className="grid grid-cols-3 gap-3 max-w-2xl mx-auto mb-6">
            <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-3 text-center">
              <div className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-amber-300 to-yellow-500 bg-clip-text text-transparent">17</div>
              <div className="text-[10px] text-white/60 uppercase tracking-wider">Tema Warna</div>
            </div>
            <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-3 text-center">
              <div className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-amber-300 to-yellow-500 bg-clip-text text-transparent">12</div>
              <div className="text-[10px] text-white/60 uppercase tracking-wider">Font Family</div>
            </div>
            <div className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-3 text-center">
              <div className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-amber-300 to-yellow-500 bg-clip-text text-transparent">7+</div>
              <div className="text-[10px] text-white/60 uppercase tracking-wider">Sosial Media</div>
            </div>
          </div>

          {/* Price highlight */}
          <div className="text-center mb-6">
            <div className="inline-block bg-gradient-to-r from-amber-400 to-yellow-500 rounded-2xl px-6 py-3 shadow-2xl">
              <div className="flex items-center gap-3">
                <div className="text-left">
                  <div className="text-[10px] text-gray-800 uppercase tracking-wider font-bold">Mulai dari</div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-gray-700 line-through text-sm">Rp 150rb</span>
                    <span className="text-3xl font-black text-gray-900">Rp 50rb</span>
                  </div>
                </div>
                <div className="bg-red-600 text-white text-[10px] font-bold px-2 py-1 rounded animate-pulse">
                  DISC 67%
                </div>
              </div>
            </div>
          </div>

          {/* CTA buttons */}
          <div className="flex flex-wrap justify-center gap-3 mb-6">
            <a
              href="#order"
              className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-400 to-yellow-500 text-gray-900 font-bold px-8 py-4 rounded-full hover:scale-110 transition-transform shadow-2xl text-base animate-pulse"
            >
              🚀 Pesan Sekarang <ArrowRight className="h-5 w-5" />
            </a>
            <a
              href="#pricing"
              className="inline-flex items-center gap-2 bg-white/10 border-2 border-white/30 px-6 py-4 rounded-full hover:bg-white/20 transition-colors text-sm font-semibold"
            >
              💰 Lihat Harga
            </a>
          </div>

          {/* SHARE LANDING PAGE SECTION */}
          <div className="bg-gradient-to-r from-purple-900/40 via-pink-900/40 to-amber-900/40 backdrop-blur border-2 border-amber-400/30 rounded-3xl p-5 max-w-2xl mx-auto">
            <div className="text-center mb-3">
              <div className="text-xs font-bold text-amber-300 uppercase tracking-wider mb-1">📢 Bantu Sebarkan Info Ini — Dapat Komisi 10%!</div>
              <p className="text-xs text-white/70 mb-2">Share landing page ini ke teman/kolega. Setiap ada closing dari calon customer yang Anda referensikan, Anda dapat komisi <strong className="text-amber-300">10% setelah transfer pembayaran diterima</strong>.</p>
              <div className="inline-block bg-amber-500/20 border border-amber-400/30 rounded-full px-3 py-1 text-[10px] text-amber-200 font-semibold">
                💰 Contoh: Customer beli Premium Rp 300rb → Anda dapat Rp 30rb
              </div>
            </div>

            {/* TOMBOL COPY LINK — PALING DIREKOMENDASIKAN */}
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 text-gray-900 rounded-2xl p-3 mb-3 border-2 border-green-400">
              <div className="text-[10px] font-bold text-green-700 uppercase tracking-wider mb-1.5">✅ COPY LINK INI → PASTE KE WA → POSTER OTOMATIS MUNCUL</div>
              <div className="flex items-center gap-2 bg-white rounded-lg p-2 border border-green-200">
                <code className="flex-1 text-xs text-gray-700 font-mono truncate">
                  {shareUrl.replace(/^https?:\/\//, '')}
                </code>
                <button
                  onClick={copyUrlOnly}
                  className="bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-4 py-1.5 rounded inline-flex items-center gap-1 flex-shrink-0"
                >
                  {shareCopied ? <><Check className="h-3 w-3" /> Tersalin!</> : <><Copy className="h-3 w-3" /> Copy Link</>}
                </button>
              </div>
              <p className="text-[10px] text-green-700 mt-1.5">
                💡 Copy link ini → paste ke chat WA/Telegram/Facebook → tunggu 5-10 detik → <strong>poster premium otomatis muncul</strong> (bisa diklik) + link di bawah poster.
              </p>
            </div>

            {/* Atau share via tombol platform */}
            <div className="text-center text-[10px] text-white/50 mb-2">— ATAU SHARE VIA TOMBOL —</div>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                onClick={() => shareLandingPage('whatsapp')}
                className="inline-flex items-center gap-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-4 py-2.5 rounded-full transition-colors shadow-lg"
              >
                <MessageCircle className="h-4 w-4" /> WhatsApp
              </button>
              <button
                onClick={() => shareLandingPage('telegram')}
                className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold px-4 py-2.5 rounded-full transition-colors shadow-lg"
              >
                <Send className="h-4 w-4" /> Telegram
              </button>
              <button
                onClick={() => shareLandingPage('facebook')}
                className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5 rounded-full transition-colors shadow-lg"
              >
                <Facebook className="h-4 w-4" /> Facebook
              </button>
              <button
                onClick={() => shareLandingPage('twitter')}
                className="inline-flex items-center gap-1.5 bg-gray-900 hover:bg-black text-white text-xs font-bold px-4 py-2.5 rounded-full transition-colors shadow-lg border border-white/20"
              >
                <Twitter className="h-4 w-4" /> X / Twitter
              </button>
              <button
                onClick={() => shareLandingPage('email')}
                className="inline-flex items-center gap-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-4 py-2.5 rounded-full transition-colors shadow-lg"
              >
                <Mail className="h-4 w-4" /> Email
              </button>
            </div>
            <div className="mt-3 text-center">
              <code className="text-[10px] text-white/50 font-mono break-all">
                {shareUrl.replace(/^https?:\/\//, '')}
              </code>
            </div>
          </div>

          {/* Trust badges */}
          <div className="flex flex-wrap justify-center gap-4 mt-6 text-[10px] text-white/60">
            <div className="flex items-center gap-1">
              <Check className="h-3 w-3 text-green-400" /> Garansi 1 Tahun
            </div>
            <div className="flex items-center gap-1">
              <Check className="h-3 w-3 text-green-400" /> Update Gratis
            </div>
            <div className="flex items-center gap-1">
              <Check className="h-3 w-3 text-green-400" /> SEO Friendly
            </div>
            <div className="flex items-center gap-1">
              <Check className="h-3 w-3 text-green-400" /> Support 24/7
            </div>
          </div>
        </div>
      </section>

      {/* Contact types preview */}
      <section className="container mx-auto px-4 py-8 max-w-5xl">
        <div className="text-center mb-4">
          <h2 className="text-lg font-bold mb-1">Satu Link. Semua Kontak.</h2>
          <p className="text-xs text-white/60">14 jenis kontak terintegrasi dalam 1 kartu nama digital</p>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 sm:gap-3 max-w-3xl mx-auto">
          {contactTypes.map((c, i) => (
            <div
              key={i}
              className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-3 flex flex-col items-center gap-1 hover:scale-110 hover:bg-white/10 transition-all"
            >
              <div className={`h-9 w-9 rounded-full ${c.color} flex items-center justify-center shadow-lg`}>
                <c.icon className="h-4 w-4 text-white" />
              </div>
              <span className="text-[10px] text-white/70 text-center">{c.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="container mx-auto px-4 py-12 sm:py-16 max-w-5xl">
        <h2 className="text-2xl sm:text-3xl font-bold text-center mb-2">Kenapa Pilih Kartu Nama Digital?</h2>
        <p className="text-center text-white/60 text-sm mb-8">8 keuntungan dibanding kartu nama fisik biasa</p>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((f, i) => (
            <div
              key={i}
              className="bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-5 hover:bg-white/10 transition-colors"
            >
              <div className="h-10 w-10 rounded-full bg-gradient-to-br from-amber-400 to-yellow-500 flex items-center justify-center mb-3">
                <f.icon className="h-5 w-5 text-gray-900" />
              </div>
              <h3 className="font-bold text-sm mb-1">{f.title}</h3>
              <p className="text-xs text-white/70 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* === SHOWCASE KND PER PAKET — Panduan Pilih Sesuai Selera === */}
      <section className="container mx-auto px-4 py-12 sm:py-16 max-w-6xl">
        <div className="text-center mb-8">
          <div className="inline-block bg-gradient-to-r from-amber-400 to-yellow-500 text-gray-900 text-[10px] font-black px-3 py-1 rounded-full mb-3 uppercase tracking-wider">
            🎨 Panduan Memilih KND
          </div>
          <h2 className="text-2xl sm:text-4xl font-black mb-2 bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-200 bg-clip-text text-transparent">
            Pilih Sesuai Selera Anda
          </h2>
          <p className="text-xs sm:text-sm text-white/60 max-w-2xl mx-auto">
            Setiap paket punya karakter berbeda — dari yang simpel & clean hingga mewah & eksklusif.
            Lihat preview di bawah untuk membantu Anda memilih tema, font, dan style yang paling cocok.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* === BASIC — Simpel & Modern (Charcoal theme, Inter font) === */}
          <a href="/demo-basic" target="_blank" rel="noopener noreferrer" className="block group">
            <div className="bg-gradient-to-br from-gray-800 via-zinc-800 to-gray-900 rounded-2xl overflow-hidden shadow-xl border border-white/10 group-hover:border-gray-400 transition-all group-hover:scale-[1.02]">
              {/* Badge */}
              <div className="bg-gray-700 text-white text-[9px] font-black px-3 py-1.5 text-center uppercase tracking-wider flex items-center justify-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-gray-300 rounded-full"></span>
                🥉 Basic · Rp 50rb
              </div>
              {/* Card content */}
              <div className="p-4 text-center" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
                <div className="mx-auto w-16 h-16 rounded-full bg-gradient-to-br from-gray-300 to-white p-0.5 mb-2.5">
                  <div className="w-full h-full rounded-full overflow-hidden bg-gray-900 flex items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="https://i.pravatar.cc/200?img=12"
                      alt="Andi Pratama"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                    />
                  </div>
                </div>
                <div className="font-bold text-sm text-white tracking-tight">Andi Pratama</div>
                <div className="flex items-center justify-center gap-1.5 my-1">
                  <div className="h-px w-3 bg-gray-400"></div>
                  <div className="text-[10px] text-gray-300 font-medium">Sales Executive</div>
                  <div className="h-px w-3 bg-gray-400"></div>
                </div>
                <div className="text-[9px] text-white/50">CV Maju Jaya</div>
                <div className="grid grid-cols-4 gap-1 mt-3 mb-2">
                  <div className="bg-green-500/15 rounded p-1 flex items-center justify-center"><MessageCircle className="h-2.5 w-2.5 text-green-400" /></div>
                  <div className="bg-pink-500/15 rounded p-1 flex items-center justify-center"><Instagram className="h-2.5 w-2.5 text-pink-400" /></div>
                  <div className="bg-blue-500/15 rounded p-1 flex items-center justify-center"><Facebook className="h-2.5 w-2.5 text-blue-400" /></div>
                  <div className="bg-white/10 rounded p-1 flex items-center justify-center"><QrCode className="h-2.5 w-2.5 text-white/60" /></div>
                </div>
                <div className="bg-white/5 rounded-lg py-1.5 px-2 flex justify-around text-[8px] text-white/60">
                  <span><b className="text-white text-[10px]">85</b> views</span>
                  <span><b className="text-white text-[10px]">5</b> hari ini</span>
                </div>
              </div>
              <div className="bg-gray-700/50 py-2 text-center">
                <span className="text-[10px] font-bold text-gray-200">Tema: Charcoal · Font: Inter</span>
              </div>
              <div className="bg-gradient-to-r from-gray-200 to-white py-1.5 text-center">
                <span className="text-[10px] font-black text-gray-900 inline-flex items-center gap-1">
                  Lihat Full Kartu <ExternalLink className="h-2.5 w-2.5" />
                </span>
              </div>
            </div>
            <div className="mt-2 text-center">
              <p className="text-[10px] text-white/60">Simpel · Modern · Cocok untuk Personal</p>
            </div>
          </a>

          {/* === MEDIUM — Clean & Professional (Ocean theme, Poppins font) === */}
          <a href="/demo-medium" target="_blank" rel="noopener noreferrer" className="block group">
            <div className="bg-gradient-to-br from-cyan-900 via-blue-900 to-indigo-900 rounded-2xl overflow-hidden shadow-xl border border-cyan-400/30 group-hover:border-cyan-300 transition-all group-hover:scale-[1.02]">
              <div className="bg-cyan-600 text-white text-[9px] font-black px-3 py-1.5 text-center uppercase tracking-wider flex items-center justify-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-cyan-200 rounded-full"></span>
                🥈 Medium · Rp 100rb
              </div>
              <div className="p-4 text-center" style={{ fontFamily: 'Poppins, system-ui, sans-serif' }}>
                <div className="mx-auto w-16 h-16 rounded-full bg-gradient-to-br from-cyan-300 to-blue-400 p-0.5 mb-2.5">
                  <div className="w-full h-full rounded-full overflow-hidden bg-cyan-900 flex items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="https://i.pravatar.cc/200?img=45"
                      alt="Siti Nurhaliza"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                    />
                  </div>
                </div>
                <div className="font-bold text-sm text-white tracking-tight">Siti Nurhaliza</div>
                <div className="flex items-center justify-center gap-1.5 my-1">
                  <div className="h-px w-3 bg-cyan-400"></div>
                  <div className="text-[10px] text-cyan-300 font-semibold">Marketing Manager</div>
                  <div className="h-px w-3 bg-cyan-400"></div>
                </div>
                <div className="text-[9px] text-white/60">PT. Cantik Sejahtera</div>
                <div className="text-[8px] italic text-cyan-200/70 mt-0.5">"Your Beauty, Our Priority"</div>
                <div className="grid grid-cols-5 gap-1 mt-3 mb-2">
                  <div className="bg-green-500/15 rounded p-1 flex items-center justify-center"><MessageCircle className="h-2.5 w-2.5 text-green-400" /></div>
                  <div className="bg-pink-500/15 rounded p-1 flex items-center justify-center"><Instagram className="h-2.5 w-2.5 text-pink-400" /></div>
                  <div className="bg-blue-500/15 rounded p-1 flex items-center justify-center"><Facebook className="h-2.5 w-2.5 text-blue-400" /></div>
                  <div className="bg-red-500/15 rounded p-1 flex items-center justify-center"><ShoppingBag className="h-2.5 w-2.5 text-red-300" /></div>
                  <div className="bg-white/10 rounded p-1 flex items-center justify-center"><QrCode className="h-2.5 w-2.5 text-white/60" /></div>
                </div>
                <div className="bg-white/5 rounded-lg py-1.5 px-2 flex justify-around text-[8px] text-white/70">
                  <span><b className="text-white text-[10px]">214</b> views</span>
                  <span><b className="text-cyan-300 text-[10px]">28</b> hari ini</span>
                  <span><b className="text-white text-[10px]">4</b> sosmed</span>
                </div>
              </div>
              <div className="bg-cyan-900/60 py-2 text-center">
                <span className="text-[10px] font-bold text-cyan-200">Tema: Ocean · Font: Poppins</span>
              </div>
              <div className="bg-gradient-to-r from-cyan-300 to-blue-400 py-1.5 text-center">
                <span className="text-[10px] font-black text-white inline-flex items-center gap-1">
                  Lihat Full Kartu <ExternalLink className="h-2.5 w-2.5" />
                </span>
              </div>
            </div>
            <div className="mt-2 text-center">
              <p className="text-[10px] text-white/60">Clean · Professional · +E-Commerce</p>
            </div>
          </a>

          {/* === PREMIUM — Mewah & Eksklusif (Gold-Lux theme, Playfair font) === */}
          <a href="/demo-premium" target="_blank" rel="noopener noreferrer" className="block group relative">
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 bg-gradient-to-r from-amber-400 to-yellow-500 text-gray-900 text-[9px] font-black px-3 py-0.5 rounded-full shadow-lg uppercase tracking-wider whitespace-nowrap">
              ⭐ POPULER
            </div>
            <div className="bg-gradient-to-br from-black via-amber-950 to-yellow-900 rounded-2xl overflow-hidden shadow-2xl border-2 border-amber-400/50 group-hover:border-amber-300 transition-all group-hover:scale-[1.02]">
              <div className="bg-gradient-to-r from-amber-500 to-yellow-500 text-gray-900 text-[9px] font-black px-3 py-1.5 text-center uppercase tracking-wider flex items-center justify-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-gray-900 rounded-full"></span>
                🥇 Premium · Rp 300rb
              </div>
              <div className="p-4 text-center" style={{ fontFamily: 'Playfair Display, Georgia, serif' }}>
                <div className="mx-auto w-16 h-16 rounded-full bg-gradient-to-br from-yellow-400 to-amber-500 p-1 mb-2.5 shadow-lg ring-1 ring-amber-300/50">
                  <div className="w-full h-full rounded-full overflow-hidden bg-black flex items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="https://i.pravatar.cc/200?img=33"
                      alt="Budi Santoso"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                    />
                  </div>
                </div>
                <div className="font-bold text-base text-white tracking-tight" style={{ fontFamily: 'Playfair Display, Georgia, serif' }}>Budi Santoso</div>
                <div className="flex items-center justify-center gap-1.5 my-1">
                  <div className="h-px w-4 bg-gradient-to-r from-transparent to-amber-400"></div>
                  <div className="text-[10px] text-amber-300 font-semibold tracking-wider uppercase">CEO & Founder</div>
                  <div className="h-px w-4 bg-gradient-to-l from-transparent to-amber-400"></div>
                </div>
                <div className="text-[9px] text-amber-100/70">PT. Santoso Group</div>
                <div className="text-[8px] italic text-amber-200/60 mt-0.5" style={{ fontFamily: 'Playfair Display, Georgia, serif' }}>"Building Tomorrow's Business"</div>
                <div className="grid grid-cols-4 gap-1 mt-3 mb-2">
                  <div className="bg-green-500/20 rounded p-1 flex items-center justify-center"><MessageCircle className="h-2.5 w-2.5 text-green-400" /></div>
                  <div className="bg-pink-500/20 rounded p-1 flex items-center justify-center"><Instagram className="h-2.5 w-2.5 text-pink-400" /></div>
                  <div className="bg-blue-500/20 rounded p-1 flex items-center justify-center"><Facebook className="h-2.5 w-2.5 text-blue-400" /></div>
                  <div className="bg-amber-500/20 rounded p-1 flex items-center justify-center"><QrCode className="h-2.5 w-2.5 text-amber-400" /></div>
                </div>
                {/* Gallery preview — 3 Photo Produk (Premium) */}
                <div className="mb-2 mt-1">
                  <div className="text-[8px] font-bold text-amber-300 mb-1 uppercase tracking-wider flex items-center gap-1">
                    <span>🛍️ 3 Produk</span>
                    <span className="bg-amber-500 text-gray-900 px-1 rounded text-[7px] font-black">PREMIUM</span>
                  </div>
                  <div className="grid grid-cols-3 gap-0.5">
                    <div className="relative aspect-square overflow-hidden rounded bg-amber-900">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=200&q=80"
                        alt="Smartphone Pro Max"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).style.opacity = '0' }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent pointer-events-none"></div>
                      <div className="absolute bottom-0 left-0 right-0 text-[6px] text-white font-bold px-0.5 py-0.5 truncate text-center bg-black/50">Smartphone</div>
                    </div>
                    <div className="relative aspect-square overflow-hidden rounded bg-amber-900">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=200&q=80"
                        alt="Wireless Headphones"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).style.opacity = '0' }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent pointer-events-none"></div>
                      <div className="absolute bottom-0 left-0 right-0 text-[6px] text-white font-bold px-0.5 py-0.5 truncate text-center bg-black/50">Headphones</div>
                    </div>
                    <div className="relative aspect-square overflow-hidden rounded bg-amber-900">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&q=80"
                        alt="Smart Watch Series 7"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).style.opacity = '0' }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent pointer-events-none"></div>
                      <div className="absolute bottom-0 left-0 right-0 text-[6px] text-white font-bold px-0.5 py-0.5 truncate text-center bg-black/50">Smart Watch</div>
                    </div>
                  </div>
                </div>
                <div className="bg-amber-500/10 border border-amber-400/30 rounded-lg py-1.5 px-2 flex justify-around text-[8px] text-amber-200/80">
                  <span><b className="text-white text-[10px]">1.2K</b> views</span>
                  <span><b className="text-amber-300 text-[10px]">128</b> hari ini</span>
                  <span><b className="text-white text-[10px]">7</b> sosmed</span>
                </div>
              </div>
              <div className="bg-black/60 py-2 text-center border-t border-amber-400/20">
                <span className="text-[10px] font-bold text-amber-200">Tema: Gold-Lux · Font: Playfair</span>
              </div>
              <div className="bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 py-1.5 text-center">
                <span className="text-[10px] font-black text-gray-900 inline-flex items-center gap-1">
                  Lihat Full Kartu <ExternalLink className="h-2.5 w-2.5" />
                </span>
              </div>
            </div>
            <div className="mt-2 text-center">
              <p className="text-[10px] text-amber-300/80 font-semibold">Mewah · Eksklusif · +SEO & Logo</p>
            </div>
          </a>

          {/* === VIP — Elegan & Premium (Sakura theme, Josefin font) === */}
          <a href="/demo-vip" target="_blank" rel="noopener noreferrer" className="block group relative">
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 bg-gradient-to-r from-purple-500 to-pink-500 text-white text-[9px] font-black px-3 py-0.5 rounded-full shadow-lg uppercase tracking-wider whitespace-nowrap">
              💎 EKSKLUSIF
            </div>
            <div className="bg-gradient-to-br from-pink-50 via-rose-100 to-pink-200 rounded-2xl overflow-hidden shadow-2xl border-2 border-pink-300 group-hover:border-pink-400 transition-all group-hover:scale-[1.02]">
              <div className="bg-gradient-to-r from-purple-500 to-pink-500 text-white text-[9px] font-black px-3 py-1.5 text-center uppercase tracking-wider flex items-center justify-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-pink-200 rounded-full"></span>
                💎 VIP · Rp 500rb
              </div>
              <div className="p-4 text-center" style={{ fontFamily: 'Josefin Sans, system-ui, sans-serif' }}>
                <div className="mx-auto w-16 h-16 rounded-full bg-gradient-to-br from-pink-400 to-rose-500 p-1 mb-2.5 shadow-lg ring-2 ring-pink-300/50">
                  <div className="w-full h-full rounded-full overflow-hidden bg-pink-100 flex items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="https://i.pravatar.cc/200?img=49"
                      alt="Dewi Lestari"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                    />
                  </div>
                </div>
                <div className="font-bold text-base text-rose-800 tracking-tight" style={{ fontFamily: 'Josefin Sans, system-ui, sans-serif' }}>Dewi Lestari</div>
                <div className="flex items-center justify-center gap-1.5 my-1">
                  <div className="h-px w-4 bg-gradient-to-r from-transparent to-pink-500"></div>
                  <div className="text-[10px] text-pink-600 font-semibold tracking-wider uppercase">Founder & Creative Dir.</div>
                  <div className="h-px w-4 bg-gradient-to-l from-transparent to-pink-500"></div>
                </div>
                <div className="text-[9px] text-rose-700/70">PT. Dewi Lestari International</div>
                <div className="text-[8px] italic text-pink-600/80 mt-0.5" style={{ fontFamily: 'Josefin Sans, system-ui, sans-serif' }}>"Empowering Women, Inspiring Lives"</div>
                <div className="grid grid-cols-4 gap-1 mt-3 mb-2">
                  <div className="bg-green-500/15 rounded p-1 flex items-center justify-center"><MessageCircle className="h-2.5 w-2.5 text-green-600" /></div>
                  <div className="bg-pink-500/15 rounded p-1 flex items-center justify-center"><Instagram className="h-2.5 w-2.5 text-pink-600" /></div>
                  <div className="bg-blue-500/15 rounded p-1 flex items-center justify-center"><Facebook className="h-2.5 w-2.5 text-blue-600" /></div>
                  <div className="bg-purple-500/15 rounded p-1 flex items-center justify-center"><QrCode className="h-2.5 w-2.5 text-purple-600" /></div>
                </div>
                {/* Gallery preview — 9 Photo Produk Asli (VIP only) */}
                <div className="mb-2 mt-2">
                  <div className="text-[8px] font-bold text-pink-700 mb-1 uppercase tracking-wider flex items-center gap-1">
                    <span>🛍️ 9 Produk</span>
                    <span className="bg-pink-500 text-white px-1 rounded text-[7px]">VIP</span>
                  </div>
                  <div className="grid grid-cols-3 gap-0.5">
                    {/* 1. Kebaya */}
                    <div className="relative aspect-square overflow-hidden rounded bg-pink-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/fdf77101aa6c.jpg"
                        alt="Kebaya Premium Royal"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).style.opacity = '0' }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent pointer-events-none"></div>
                      <div className="absolute bottom-0 left-0 right-0 text-[6px] text-white font-bold px-0.5 py-0.5 truncate text-center bg-black/50">Kebaya</div>
                    </div>
                    {/* 2. Dress */}
                    <div className="relative aspect-square overflow-hidden rounded bg-pink-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/92901041eeea.jpg"
                        alt="Dress Modern Elegance"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).style.opacity = '0' }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent pointer-events-none"></div>
                      <div className="absolute bottom-0 left-0 right-0 text-[6px] text-white font-bold px-0.5 py-0.5 truncate text-center bg-black/50">Dress</div>
                    </div>
                    {/* 3. Hijab */}
                    <div className="relative aspect-square overflow-hidden rounded bg-pink-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/c9484d471212.jpg"
                        alt="Hijab Luxury Collection"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).style.opacity = '0' }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent pointer-events-none"></div>
                      <div className="absolute bottom-0 left-0 right-0 text-[6px] text-white font-bold px-0.5 py-0.5 truncate text-center bg-black/50">Hijab</div>
                    </div>
                    {/* 4. Accessories */}
                    <div className="relative aspect-square overflow-hidden rounded bg-pink-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/a146e6bc4343.jpg"
                        alt="Accessories Gold Edition"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).style.opacity = '0' }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent pointer-events-none"></div>
                      <div className="absolute bottom-0 left-0 right-0 text-[6px] text-white font-bold px-0.5 py-0.5 truncate text-center bg-black/50">Accessories</div>
                    </div>
                    {/* 5. Handbag */}
                    <div className="relative aspect-square overflow-hidden rounded bg-pink-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/d6d7e584536a.jpg"
                        alt="Handbag Designer Series"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).style.opacity = '0' }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent pointer-events-none"></div>
                      <div className="absolute bottom-0 left-0 right-0 text-[6px] text-white font-bold px-0.5 py-0.5 truncate text-center bg-black/50">Handbag</div>
                    </div>
                    {/* 6. Shoes */}
                    <div className="relative aspect-square overflow-hidden rounded bg-pink-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/7479077ec4ce.jpg"
                        alt="Shoes Stiletto Premium"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).style.opacity = '0' }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent pointer-events-none"></div>
                      <div className="absolute bottom-0 left-0 right-0 text-[6px] text-white font-bold px-0.5 py-0.5 truncate text-center bg-black/50">Shoes</div>
                    </div>
                    {/* 7. Skirt */}
                    <div className="relative aspect-square overflow-hidden rounded bg-pink-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/c59936ad48bd.jpg"
                        alt="Skirt Premium Edition"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).style.opacity = '0' }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent pointer-events-none"></div>
                      <div className="absolute bottom-0 left-0 right-0 text-[6px] text-white font-bold px-0.5 py-0.5 truncate text-center bg-black/50">Skirt</div>
                    </div>
                    {/* 8. Blouse */}
                    <div className="relative aspect-square overflow-hidden rounded bg-pink-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/8bf13aab5aa2.jpg"
                        alt="Blouse Silk Edition"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).style.opacity = '0' }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent pointer-events-none"></div>
                      <div className="absolute bottom-0 left-0 right-0 text-[6px] text-white font-bold px-0.5 py-0.5 truncate text-center bg-black/50">Blouse</div>
                    </div>
                    {/* 9. Scarf */}
                    <div className="relative aspect-square overflow-hidden rounded bg-pink-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/be020c7c2aa8.jpg"
                        alt="Scarf Cashmere Edition"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).style.opacity = '0' }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent pointer-events-none"></div>
                      <div className="absolute bottom-0 left-0 right-0 text-[6px] text-white font-bold px-0.5 py-0.5 truncate text-center bg-black/50">Scarf</div>
                    </div>
                  </div>
                </div>
                <div className="bg-pink-500/10 border border-pink-400/30 rounded-lg py-1.5 px-2 flex justify-around text-[8px] text-pink-700">
                  <span><b className="text-rose-800 text-[10px]">3.5K</b> views</span>
                  <span><b className="text-pink-600 text-[10px]">312</b> hari ini</span>
                  <span><b className="text-rose-800 text-[10px]">7</b> sosmed</span>
                </div>
              </div>
              <div className="bg-pink-200/60 py-2 text-center border-t border-pink-300/40">
                <span className="text-[10px] font-bold text-rose-700">Tema: Sakura · Font: Josefin</span>
              </div>
              <div className="bg-gradient-to-r from-purple-500 to-pink-500 py-1.5 text-center">
                <span className="text-[10px] font-black text-white inline-flex items-center gap-1">
                  Lihat Full Kartu <ExternalLink className="h-2.5 w-2.5" />
                </span>
              </div>
            </div>
            <div className="mt-2 text-center">
              <p className="text-[10px] text-pink-300/80 font-semibold">Elegan · Premium · +Gallery & Analytics</p>
            </div>
          </a>
        </div>

        {/* Comparison summary */}
        <div className="mt-8 bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-5 max-w-4xl mx-auto">
          <h3 className="text-center text-sm font-bold text-amber-300 mb-3 uppercase tracking-wider">📊 Perbandingan Karakter Setiap Paket</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[10px]">
            <div className="text-center">
              <div className="text-lg mb-1">🥉</div>
              <div className="font-bold text-gray-300">Basic</div>
              <div className="text-white/60 mt-1">Simpel, modern, fokus ke kontak inti. Cocok untuk personal/uji coba.</div>
            </div>
            <div className="text-center">
              <div className="text-lg mb-1">🥈</div>
              <div className="font-bold text-cyan-300">Medium</div>
              <div className="text-white/60 mt-1">Clean, profesional, +e-commerce & short link custom. Cocok untuk UKM/freelancer.</div>
            </div>
            <div className="text-center">
              <div className="text-lg mb-1">🥇</div>
              <div className="font-bold text-amber-300">Premium</div>
              <div className="text-white/60 mt-1">Mewah, eksklusif, +SEO, logo & produk. Cocok untuk eksekutif & profesional.</div>
            </div>
            <div className="text-center">
              <div className="text-lg mb-1">💎</div>
              <div className="font-bold text-pink-300">VIP</div>
              <div className="text-white/60 mt-1">Elegan, premium penuh, +gallery, analytics detail & custom domain. Untuk brand top.</div>
            </div>
          </div>
        </div>

        <p className="text-center text-[10px] text-white/40 mt-4">
          💡 Masih bingung? Coba <a href="#order" className="text-green-400 underline">Trial Gratis 1 Bulan</a> dulu, lalu pilih paket yang sesuai setelahnya.
        </p>
      </section>

      {/* TRIAL PROMO — 1 bulan gratis */}
      <section className="container mx-auto px-4 py-6 max-w-3xl">
        <div className="bg-gradient-to-r from-green-600 via-emerald-600 to-teal-600 rounded-3xl p-5 shadow-2xl border-2 border-green-400 text-center">
          <div className="inline-block bg-white text-green-700 text-[10px] font-black px-3 py-1 rounded-full mb-3 uppercase tracking-wider">
            🎁 PROMO TRIAL GRATIS
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white mb-2">
            Coba GRATIS 1 Bulan — Fitur Basic!
          </h2>
          <p className="text-xs text-white/80 mb-3">
            Mau lihat seperti apa kartu nama digital Anda? Coba dulu 1 bulan gratis dengan fitur Basic.
            Tanpa biaya, tanpa komitmen. Setelah 1 bulan, pilih paket yang sesuai.
          </p>
          <div className="grid grid-cols-3 gap-2 mb-3">
            <div className="bg-white/15 rounded-lg p-2">
              <div className="text-xs font-bold text-white">✅ 1 Kartu</div>
              <div className="text-[9px] text-white/70">17 Tema + 12 Font</div>
            </div>
            <div className="bg-white/15 rounded-lg p-2">
              <div className="text-xs font-bold text-white">✅ 7 Sosmed</div>
              <div className="text-[9px] text-white/70">+ WA + Email</div>
            </div>
            <div className="bg-white/15 rounded-lg p-2">
              <div className="text-xs font-bold text-white">✅ QR Code</div>
              <div className="text-[9px] text-white/70">+ Save Contact</div>
            </div>
          </div>
          <a
            href="#order"
            className="inline-flex items-center gap-2 bg-white text-green-700 font-black px-6 py-3 rounded-full hover:scale-105 transition-transform shadow-xl text-sm"
          >
            🎁 Klaim Trial Gratis 1 Bulan <ArrowRight className="h-4 w-4" />
          </a>
          <p className="text-[10px] text-white/60 mt-2">
            ⚡ Pilih paket "Basic" di form → tulis "TRIAL GRATIS" di catatan → kami aktifkan 1 bulan gratis
          </p>

          {/* === SHARE/COPY LINK — Otomatis include poster (via OG image) + iklan hooked saat di-share === */}
          <div className="mt-4 bg-white/15 backdrop-blur rounded-2xl p-3 border border-white/20">
            <div className="flex items-center gap-2 bg-white/90 rounded-lg p-1.5 border border-green-200 mb-2">
              <code className="flex-1 text-[11px] text-gray-700 font-mono truncate text-left">
                {shareUrl.replace(/^https?:\/\//, '')}
              </code>
              <button
                onClick={copyTrialLink}
                className="bg-green-600 hover:bg-green-700 text-white text-[11px] font-bold px-3 py-1.5 rounded inline-flex items-center gap-1 flex-shrink-0"
              >
                {trialCopied ? <><Check className="h-3 w-3" /> Tersalin!</> : <><Copy className="h-3 w-3" /> Copy Link</>}
              </button>
            </div>
            <p className="text-[9px] text-white/85 mb-2 leading-snug">
              💡 Copy link → paste ke WA/sosmed → <strong>poster trial + iklan hooked otomatis muncul</strong>
            </p>
            <div className="flex flex-wrap justify-center gap-1.5">
              <button
                onClick={() => shareTrialPromo('whatsapp')}
                className="inline-flex items-center gap-1 bg-green-600 hover:bg-green-700 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-full transition-colors"
              >
                <MessageCircle className="h-3 w-3" /> WhatsApp
              </button>
              <button
                onClick={() => shareTrialPromo('telegram')}
                className="inline-flex items-center gap-1 bg-sky-600 hover:bg-sky-700 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-full transition-colors"
              >
                <Send className="h-3 w-3" /> Telegram
              </button>
              <button
                onClick={() => shareTrialPromo('facebook')}
                className="inline-flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-full transition-colors"
              >
                <Facebook className="h-3 w-3" /> Facebook
              </button>
              <button
                onClick={() => shareTrialPromo('twitter')}
                className="inline-flex items-center gap-1 bg-gray-900 hover:bg-black text-white text-[10px] font-bold px-2.5 py-1.5 rounded-full transition-colors border border-white/30"
              >
                <Twitter className="h-3 w-3" /> X
              </button>
              <button
                onClick={() => shareTrialPromo('email')}
                className="inline-flex items-center gap-1 bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-full transition-colors"
              >
                <Mail className="h-3 w-3" /> Email
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* PRICING SECTION — 4 paket */}
      <section id="pricing" className="container mx-auto px-4 py-12 sm:py-16 max-w-6xl">
        <div className="text-center mb-8">
          <div className="inline-block bg-red-500/20 text-red-300 text-xs font-bold px-3 py-1 rounded-full mb-3 border border-red-400/30 animate-pulse">
            🔥 PROMO LAUNCHING — LIMITED TIME!
          </div>
          <h2 className="text-2xl sm:text-4xl font-black mb-2">Pilih Paket Anda</h2>
          <p className="text-xs sm:text-sm text-white/60">4 pilihan paket sesuai kebutuhan. Update gratis selama masa aktif.</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* BASIC */}
          <div className="bg-white/5 backdrop-blur border border-white/10 rounded-3xl p-5 flex flex-col">
            <div className="text-center mb-4">
              <div className="inline-block bg-gray-700 text-white text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider mb-2">Basic</div>
              <h3 className="text-lg font-black mb-1">🥉 Starter</h3>
              <p className="text-[10px] text-white/60">Personal / uji coba</p>
            </div>
            <div className="text-center mb-3">
              <div className="text-gray-500 line-through text-xs">Rp 150.000</div>
              <div className="text-3xl font-black text-white">Rp 50<span className="text-base">rb</span></div>
              <div className="text-[10px] text-green-400 font-bold">Hemat 67%!</div>
              <div className="inline-block bg-gray-700 text-white text-[9px] font-bold px-2 py-0.5 rounded-full mt-1.5">⏱️ Masa aktif 6 bulan</div>
            </div>
            <ul className="text-[10px] space-y-1.5 mb-4 flex-1">
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> 1 Kartu Nama Digital</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> 17 Tema + 12 Font</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> 7 Sosmed + Email + WA</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> QR Code + Save Contact</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> Stats Views (total)</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> Short Link Random</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> Responsif HP/Tablet/PC</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> 📦 3 Foto Produk</li>
              <li className="flex items-start gap-1.5 text-white/40"><X className="h-3 w-3 mt-0.5 flex-shrink-0" /> SEO + Google Index</li>
              <li className="flex items-start gap-1.5 text-white/40"><X className="h-3 w-3 mt-0.5 flex-shrink-0" /> Short Link Custom</li>
              <li className="flex items-start gap-1.5 text-white/40"><X className="h-3 w-3 mt-0.5 flex-shrink-0" /> E-Commerce Link</li>
            </ul>
            <a href="/demo-basic" target="_blank" rel="noopener noreferrer" className="block text-center bg-white/10 hover:bg-white/20 border border-white/20 text-white text-[10px] font-semibold py-2 rounded-full mb-2">
              👁️ Lihat Contoh
            </a>
            <a href="#order" className="block text-center bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold py-2.5 rounded-full transition-colors">
              Pilih Basic
            </a>
          </div>

          {/* MEDIUM */}
          <div className="bg-gradient-to-br from-cyan-500/10 to-blue-600/10 backdrop-blur border border-cyan-400/30 rounded-3xl p-5 flex flex-col">
            <div className="text-center mb-4">
              <div className="inline-block bg-cyan-600 text-white text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider mb-2">Medium</div>
              <h3 className="text-lg font-black mb-1">🥈 Plus</h3>
              <p className="text-[10px] text-white/60">Bisnis kecil / freelancer</p>
            </div>
            <div className="text-center mb-3">
              <div className="text-gray-500 line-through text-xs">Rp 250.000</div>
              <div className="text-3xl font-black text-cyan-300">Rp 100<span className="text-base">rb</span></div>
              <div className="text-[10px] text-green-400 font-bold">Hemat 60%!</div>
              <div className="inline-block bg-cyan-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full mt-1.5">⏱️ Masa aktif 12 bulan</div>
            </div>
            <ul className="text-[10px] space-y-1.5 mb-4 flex-1">
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> Semua fitur Basic</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> ⚡ Short Link Custom Nama</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> 📊 Stats Real-time</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> 🛒 E-Commerce Link</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> 📦 6 Foto Produk</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> 🔄 Update 5x gratis</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> ✍️ Custom Tagline</li>
              <li className="flex items-start gap-1.5 text-white/40"><X className="h-3 w-3 mt-0.5 flex-shrink-0" /> Custom Color</li>
              <li className="flex items-start gap-1.5 text-white/40"><X className="h-3 w-3 mt-0.5 flex-shrink-0" /> Hide CTA & Backlink</li>
              <li className="flex items-start gap-1.5 text-white/40"><X className="h-3 w-3 mt-0.5 flex-shrink-0" /> 9 Foto Produk (Premium)</li>
            </ul>
            <a href="/demo-medium" target="_blank" rel="noopener noreferrer" className="block text-center bg-white/10 hover:bg-white/20 border border-white/20 text-white text-[10px] font-semibold py-2 rounded-full mb-2">
              👁️ Lihat Contoh
            </a>
            <a href="#order" className="block text-center bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold py-2.5 rounded-full transition-colors">
              Pilih Medium
            </a>
          </div>

          {/* PREMIUM — RECOMMENDED */}
          <div className="bg-gradient-to-br from-amber-500/20 to-yellow-600/20 backdrop-blur border-2 border-amber-400 rounded-3xl p-5 flex flex-col relative shadow-2xl lg:scale-105">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              <div className="bg-gradient-to-r from-amber-400 to-yellow-500 text-gray-900 text-[10px] font-black px-3 py-1 rounded-full shadow-lg uppercase tracking-wider">
                ⭐ Most Popular
              </div>
            </div>
            <div className="text-center mb-4 mt-2">
              <div className="inline-block bg-amber-500 text-gray-900 text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider mb-2">Premium</div>
              <h3 className="text-lg font-black mb-1">🥇 Professional</h3>
              <p className="text-[10px] text-white/70">Bisnis / profesional</p>
            </div>
            <div className="text-center mb-3">
              <div className="text-gray-500 line-through text-xs">Rp 500.000</div>
              <div className="text-3xl font-black bg-gradient-to-r from-amber-300 to-yellow-500 bg-clip-text text-transparent">Rp 300<span className="text-base">rb</span></div>
              <div className="text-[10px] text-green-400 font-bold">Hemat 40%!</div>
              <div className="inline-block bg-amber-500 text-gray-900 text-[9px] font-bold px-2 py-0.5 rounded-full mt-1.5">⏱️ Masa aktif 12 bulan</div>
            </div>
            <ul className="text-[10px] space-y-1.5 mb-4 flex-1">
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> Semua fitur Medium</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> 🔍 SEO + Google Index</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> 🎨 Custom Color (pilih sendiri)</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> 🔴 Hide CTA & Backlink</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> 🛍️ 9 Foto Produk (SEO Google)</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> 🏢 Logo Perusahaan</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> 📱 QR Code Generator</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> 🔄 Update Unlimited</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> 🎯 Priority Support</li>
              <li className="flex items-start gap-1.5 text-white/40"><X className="h-3 w-3 mt-0.5 flex-shrink-0" /> Multi-Photo Gallery (12 foto)</li>
              <li className="flex items-start gap-1.5 text-white/40"><X className="h-3 w-3 mt-0.5 flex-shrink-0" /> Video Profil Perusahaan</li>
            </ul>
            <a href="/demo-premium" target="_blank" rel="noopener noreferrer" className="block text-center bg-white/10 hover:bg-white/20 border border-white/20 text-white text-[10px] font-semibold py-2 rounded-full mb-2">
              👁️ Lihat Contoh
            </a>
            <a href="#order" className="block text-center bg-gradient-to-r from-amber-400 to-yellow-500 text-gray-900 text-xs font-black py-2.5 rounded-full hover:scale-105 transition-transform shadow-lg">
              🚀 Pilih Premium
            </a>
          </div>

          {/* VIP */}
          <div className="bg-gradient-to-br from-purple-600/20 to-pink-600/20 backdrop-blur border border-purple-400/30 rounded-3xl p-5 flex flex-col">
            <div className="text-center mb-4">
              <div className="inline-block bg-gradient-to-r from-purple-500 to-pink-500 text-white text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider mb-2">VIP</div>
              <h3 className="text-lg font-black mb-1">👑 Executive</h3>
              <p className="text-[10px] text-white/60">Korporat / eksekutif</p>
            </div>
            <div className="text-center mb-3">
              <div className="text-gray-500 line-through text-xs">Rp 1.000.000</div>
              <div className="text-3xl font-black text-white">Rp 500<span className="text-base">rb</span></div>
              <div className="text-[10px] text-green-400 font-bold">Hemat 50%!</div>
              <div className="inline-block bg-gradient-to-r from-purple-500 to-pink-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full mt-1.5">⏱️ Masa aktif 12 bulan</div>
            </div>
            <ul className="text-[10px] space-y-1.5 mb-4 flex-1">
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> Semua fitur Premium</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> 🖼️ Multi-Photo Gallery (12 foto)</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> 🎥 Video Profil Perusahaan</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> 🔄 Regenerate Short Link</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> 🌐 Custom Domain (opsional)</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> 🚫 Hide Footer SGM</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> ⚡ Priority Queue (jadi 6 jam)</li>
              <li className="flex items-start gap-1.5"><Check className="h-3 w-3 text-green-400 mt-0.5 flex-shrink-0" /> 👑 Konsultasi Branding + 24/7</li>
            </ul>
            <a href="/demo-vip" target="_blank" rel="noopener noreferrer" className="block text-center bg-white/10 hover:bg-white/20 border border-white/20 text-white text-[10px] font-semibold py-2 rounded-full mb-2">
              👁️ Lihat Contoh
            </a>
            <a href="#order" className="block text-center bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs font-black py-2.5 rounded-full hover:scale-105 transition-transform shadow-lg">
              Pilih VIP
            </a>
          </div>
        </div>

        {/* Pricing notes */}
        <div className="mt-6 bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
          <p className="text-[10px] text-white/60 mb-2">
            💡 <strong>Catatan:</strong> Pembayaran hanya via Transfer bank PT. Smart Global Mandiri
          </p>
          <p className="text-[10px] text-amber-300">
            🎁 <strong>BONUS:</strong> 10 customer pertama dapat Update 3x/gratis.
          </p>
        </div>
      </section>

      {/* ORDER FORM */}
      <section id="order" className="container mx-auto px-4 py-12 sm:py-20 max-w-2xl">
        <div className="bg-white/5 backdrop-blur border-2 border-amber-400/30 rounded-3xl p-6 sm:p-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-2">Pesan Kartu Nama Digital</h2>
          <p className="text-center text-white/60 text-xs mb-6">
            Isi form di bawah — kami akan kontak via WhatsApp untuk detail & harga
          </p>

          {submitted ? (
            <div className="text-center py-8">
              <div className="h-16 w-16 rounded-full bg-green-500 mx-auto flex items-center justify-center mb-4">
                <Check className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-lg font-bold mb-2">Permintaan Terkirim! 🎉</h3>
              <p className="text-sm text-white/70 mb-4">
                Terima kasih! Tim SGM akan menghubungi Anda via WhatsApp segera.
              </p>
              <a
                href="https://smartglobalmandiri.com/ruangiklan"
                className="inline-block bg-white/10 border border-white/20 px-5 py-2 rounded-full text-xs font-semibold hover:bg-white/20"
              >
                ← Kembali ke SGM Store
              </a>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              {/* Section: PILIH PAKET — paling atas */}
              <div className="border-l-4 border-amber-400 pl-3 space-y-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">📦 Pilih Paket Anda *</div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'basic', name: '🥉 Basic', price: 'Rp 50rb', duration: '6 bln', color: 'gray' },
                    { id: 'medium', name: '🥈 Medium', price: 'Rp 100rb', duration: '12 bln', color: 'cyan' },
                    { id: 'premium', name: '🥇 Premium', price: 'Rp 300rb', duration: '12 bln', color: 'amber' },
                    { id: 'vip', name: '👑 VIP', price: 'Rp 500rb', duration: '12 bln', color: 'purple' },
                  ].map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setForm({ ...form, selectedPackage: p.id })}
                      className={`border-2 rounded-lg p-2 text-left transition-all ${
                        form.selectedPackage === p.id
                          ? p.id === 'basic' ? 'border-gray-400 bg-gray-700/30'
                          : p.id === 'medium' ? 'border-cyan-400 bg-cyan-900/30'
                          : p.id === 'premium' ? 'border-amber-400 bg-amber-900/30'
                          : 'border-purple-400 bg-purple-900/30'
                          : 'border-white/20 bg-white/5 hover:border-white/40'
                      }`}
                    >
                      <div className="text-xs font-bold text-white">{p.name}</div>
                      <div className="text-[10px] text-white/60">{p.price} / {p.duration}</div>
                    </button>
                  ))}
                </div>
                {/* Fitur yang didapat per paket */}
                <div className="bg-white/5 border border-white/10 rounded-lg p-2 text-[10px] text-white/70">
                  {form.selectedPackage === 'basic' && (
                    <><strong className="text-gray-300">Basic:</strong> 1 Kartu, 17 Tema + 12 Font, 7 Sosmed + WA, QR Code, Save Contact, Stats Views, Short Link Random. <span className="text-yellow-400">Website: Excluded SEO + Google Index</span></>
                  )}
                  {form.selectedPackage === 'medium' && (
                    <><strong className="text-cyan-300">Medium:</strong> Semua Basic + Short Link Custom, Stats Real-time, E-Commerce Link, 6 Foto Produk, Update 5x, Custom Tagline. <span className="text-yellow-400">Website: Excluded SEO + Google Index</span></>
                  )}
                  {form.selectedPackage === 'premium' && (
                    <><strong className="text-amber-300">Premium:</strong> Semua Medium + SEO + Google Index, Custom Color, Hide CTA & Backlink, 9 Foto Produk, Logo Perusahaan, QR Generator, Update Unlimited</>
                  )}
                  {form.selectedPackage === 'vip' && (
                    <><strong className="text-purple-300">VIP:</strong> Semua Premium + Multi-Photo Gallery (12 foto), Video Profil, Regenerate Short Link, Custom Domain, Hide Footer, Priority Queue, Konsultasi + 24/7</>
                  )}
                </div>
              </div>

              {/* Section: Data Pribadi */}
              <div className="border-l-2 border-amber-400 pl-3 space-y-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">📋 Data Pribadi</div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-white/70 block mb-1">Nama Lengkap *</label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400"
                      placeholder="Budi Santoso"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-white/70 block mb-1">Jabatan / Posisi</label>
                    <input
                      type="text"
                      value={form.position}
                      onChange={(e) => setForm({ ...form, position: e.target.value })}
                      className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400"
                      placeholder="Sales Manager"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-white/70 block mb-1">Tagline / Quote (opsional)</label>
                  <input
                    type="text"
                    value={form.tagline}
                    onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400"
                    placeholder='"Melayani dengan sepenuh hati"'
                  />
                </div>
              </div>

              {/* Section: Perusahaan */}
              <div className="border-l-2 border-cyan-400 pl-3 space-y-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">🏢 Perusahaan</div>
                <div>
                  <label className="text-xs text-white/70 block mb-1">Nama Perusahaan</label>
                  <input
                    type="text"
                    value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400"
                    placeholder="PT. Smart Global Mandiri"
                  />
                </div>
                <div>
                  <label className="text-xs text-white/70 block mb-1">Website</label>
                  <input
                    type="url"
                    value={form.website}
                    onChange={(e) => setForm({ ...form, website: e.target.value })}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400"
                    placeholder="https://perusahaan-anda.com"
                  />
                </div>
                <div>
                  <label className="text-xs text-white/70 block mb-1">Alamat Kantor</label>
                  <textarea
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    rows={2}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400 resize-none"
                    placeholder="Jl. Raya Bekasi No. 123, Bekasi, Jawa Barat"
                  />
                </div>
              </div>

              {/* Section: Kontak */}
              <div className="border-l-2 border-green-400 pl-3 space-y-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-green-300">📞 Kontak</div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-white/70 block mb-1">Nomor WhatsApp * (format: 62xxx)</label>
                    <input
                      type="tel"
                      required
                      value={form.whatsapp}
                      onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                      className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400 font-mono"
                      placeholder="6282122154618"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-white/70 block mb-1">Email</label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400"
                      placeholder="anda@email.com"
                    />
                  </div>
                </div>
                <div className={!pkgFeaturesData.ecommerce ? 'opacity-40 pointer-events-none' : ''}>
                  <label className="text-xs text-white/70 block mb-1">
                    E-Commerce (Tokopedia/Shopee/dll)
                    {!pkgFeaturesData.ecommerce && <span className="text-[9px] text-yellow-400 ml-2">🔒 Medium+</span>}
                  </label>
                  <input
                    type="url"
                    disabled={!pkgFeaturesData.ecommerce}
                    value={form.ecommerce}
                    onChange={(e) => setForm({ ...form, ecommerce: e.target.value })}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400 disabled:cursor-not-allowed"
                    placeholder={pkgFeaturesData.ecommerce ? "https://tokopedia.com/yourstore" : "Upgrade ke Medium+ untuk fitur ini"}
                  />
                </div>
              </div>

              {/* Section: Sosial Media */}
              <div className="border-l-2 border-pink-400 pl-3 space-y-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-pink-300">📱 Sosial Media (opsional)</div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-white/70 block mb-1">💬 WhatsApp (62xxx)</label>
                    <input
                      type="text"
                      value={form.sosmedWhatsapp}
                      onChange={(e) => setForm({ ...form, sosmedWhatsapp: e.target.value })}
                      className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400 font-mono"
                      placeholder="6282122154618"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-white/70 block mb-1">✈️ Telegram</label>
                    <input
                      type="text"
                      value={form.sosmedTelegram}
                      onChange={(e) => setForm({ ...form, sosmedTelegram: e.target.value })}
                      className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400"
                      placeholder="@username atau https://t.me/..."
                    />
                  </div>
                  <div>
                    <label className="text-xs text-white/70 block mb-1">📷 Instagram</label>
                    <input
                      type="text"
                      value={form.sosmedInstagram}
                      onChange={(e) => setForm({ ...form, sosmedInstagram: e.target.value })}
                      className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400"
                      placeholder="@username atau URL"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-white/70 block mb-1">📘 Facebook</label>
                    <input
                      type="text"
                      value={form.sosmedFacebook}
                      onChange={(e) => setForm({ ...form, sosmedFacebook: e.target.value })}
                      className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400"
                      placeholder="username atau URL"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-white/70 block mb-1">🎵 TikTok</label>
                    <input
                      type="text"
                      value={form.sosmedTiktok}
                      onChange={(e) => setForm({ ...form, sosmedTiktok: e.target.value })}
                      className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400"
                      placeholder="@username atau URL"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-white/70 block mb-1">🐦 X / Twitter</label>
                    <input
                      type="text"
                      value={form.sosmedTwitter}
                      onChange={(e) => setForm({ ...form, sosmedTwitter: e.target.value })}
                      className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400"
                      placeholder="@username atau URL"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs text-white/70 block mb-1">▶️ YouTube</label>
                    <input
                      type="text"
                      value={form.sosmedYoutube}
                      onChange={(e) => setForm({ ...form, sosmedYoutube: e.target.value })}
                      className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400"
                      placeholder="https://youtube.com/@channel atau @channel"
                    />
                  </div>
                </div>
                <p className="text-[10px] text-white/50">Isi yang aktif saja. Yang kosong tidak akan tampil di kartu.</p>
              </div>

              {/* Section: Desain */}
              <div className="border-l-2 border-purple-400 pl-3 space-y-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-purple-300">🎨 Desain Kartu</div>

                {/* TEMA — grid preview */}
                <div>
                  <label className="text-xs text-white/70 block mb-1">Tema Warna (17 pilihan)</label>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
                    {THEMES.map(t => (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() => setForm({ ...form, theme: t.value })}
                        className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all flex items-center justify-center p-1 ${
                          form.theme === t.value ? 'border-amber-400 scale-105 shadow-lg' : 'border-white/20 hover:border-white/40'
                        }`}
                        style={{
                          background: t.value === 'custom'
                            ? 'linear-gradient(135deg, #f0f9ff 0%, #faf5ff 50%, #fef3c7 100%)'
                            : t.preview.bg,
                          color: t.textColor === 'dark' ? '#111827' : '#ffffff',
                        }}
                        title={t.desc}
                      >
                        <div
                          className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: t.preview.accent }}
                        ></div>
                        <span className="text-[8px] font-bold leading-tight text-center">{t.label}</span>
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-white/50 mt-1">Klik tema untuk pilih. Text auto-adjust dengan background.</p>
                  {form.theme === 'custom' && !pkgFeaturesData.customColor && (
                    <div className="bg-yellow-500/20 border border-yellow-400/30 rounded-lg p-2 mt-2">
                      <p className="text-[10px] text-yellow-200">
                        🔒 <strong>Custom Color</strong> hanya untuk paket <strong>Premium</strong> &amp; <strong>VIP</strong>.
                        <br/>Upgrade ke Premium (Rp 300rb) atau VIP (Rp 500rb) untuk pakai fitur ini.
                      </p>
                    </div>
                  )}
                </div>

                {/* Custom color picker — tampil saat theme = custom DAN paket support custom color */}
                {form.theme === 'custom' && pkgFeaturesData.customColor && (
                  <div className="bg-white/5 border border-white/10 rounded-lg p-3 space-y-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">🎨 Pilih Warna Custom (Premium/VIP)</div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-white/60">Warna Background</label>
                        <div className="flex items-center gap-1.5 mt-1">
                          <input
                            type="color"
                            value={form.bgColor || '#0f172a'}
                            onChange={(e) => setForm({ ...form, bgColor: e.target.value })}
                            className="h-8 w-10 rounded border border-white/20 cursor-pointer bg-transparent"
                          />
                          <input
                            type="text"
                            value={form.bgColor}
                            onChange={(e) => setForm({ ...form, bgColor: e.target.value })}
                            placeholder="#0f172a"
                            className="flex-1 bg-white/10 border border-white/20 rounded px-2 py-1 text-xs font-mono focus:outline-none focus:border-amber-400"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-[10px] text-white/60">Warna Aksen</label>
                        <div className="flex items-center gap-1.5 mt-1">
                          <input
                            type="color"
                            value={form.accentColor || '#fbbf24'}
                            onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                            className="h-8 w-10 rounded border border-white/20 cursor-pointer bg-transparent"
                          />
                          <input
                            type="text"
                            value={form.accentColor}
                            onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                            placeholder="#fbbf24"
                            className="flex-1 bg-white/10 border border-white/20 rounded px-2 py-1 text-xs font-mono focus:outline-none focus:border-amber-400"
                          />
                        </div>
                      </div>
                    </div>
                    <p className="text-[10px] text-white/50">
                      💡 Text akan auto-adjust: putih di bg gelap, hitam di bg terang. Pilih warna yang kontras untuk hasil terbaik.
                    </p>
                  </div>
                )}

                {/* FONT PICKER */}
                <div>
                  <label className="text-xs text-white/70 block mb-1">Font Family (12 pilihan)</label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {FONTS.map(f => (
                      <button
                        key={f.value}
                        type="button"
                        onClick={() => setForm({ ...form, font: f.value })}
                        className={`border rounded-lg p-2 text-left transition-all ${
                          form.font === f.value
                            ? 'border-amber-400 bg-amber-400/10'
                            : 'border-white/20 bg-white/5 hover:border-white/40'
                        }`}
                      >
                        <div className="text-[11px] font-bold text-white" style={{ fontFamily: f.fontFamily }}>
                          {f.label}
                        </div>
                        <div className="text-[9px] text-white/60 mt-0.5 truncate" style={{ fontFamily: f.fontFamily }}>
                          {f.sample}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* SHORT LINK CUSTOM — Medium+ only */}
                <div className={!pkgFeaturesData.shortLinkCustom ? 'opacity-40 pointer-events-none' : ''}>
                  <label className="text-xs text-white/70 block mb-1">
                    ⚡ Custom Short Link
                    {!pkgFeaturesData.shortLinkCustom && <span className="text-[9px] text-yellow-400 ml-2">🔒 Medium+</span>}
                    {pkgFeaturesData.shortLinkCustom && <span className="text-[9px] text-green-400 ml-2">✓ {form.selectedPackage}</span>}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <code className="text-xs text-white/60 font-mono whitespace-nowrap">tinyurl.com/</code>
                    <input
                      type="text"
                      disabled={!pkgFeaturesData.shortLinkCustom}
                      value={form.shortSlug}
                      onChange={(e) => setForm({ ...form, shortSlug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 30) })}
                      placeholder={pkgFeaturesData.shortLinkCustom ? "nama-anda" : "Upgrade ke Medium+ untuk custom"}
                      className="flex-1 bg-white/10 border border-white/20 rounded-lg px-2 py-1.5 text-xs font-mono focus:outline-none focus:border-amber-400 disabled:cursor-not-allowed"
                    />
                  </div>
                  <p className="text-[10px] text-white/50 mt-1">
                    {pkgFeaturesData.shortLinkCustom
                      ? <>Bagian akhir short link. Default: nama customer. Contoh: <code className="text-amber-300">tinyurl.com/sri-ningsih</code></>
                      : <>🔒 Custom Short Link hanya untuk paket <strong>Medium</strong> ke atas. Basic pakai short link random.</>
                    }
                  </p>
                </div>

                <div>
                  <label className="text-xs text-white/70 block mb-1">URL Foto Profil (opsional)</label>
                  <input
                    type="url"
                    value={form.photoUrl}
                    onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400"
                    placeholder="https://...  (atau kirim foto via WA nanti)"
                  />
                  <p className="text-[10px] text-white/50 mt-1">Kosongkan jika mau kirim foto via WhatsApp nanti</p>
                </div>

                {/* URL Produk Anda — Premium+ only */}
                <div className={!pkgFeaturesData.produkCustomer ? 'opacity-40 pointer-events-none' : ''}>
                  <label className="text-xs text-white/70 block mb-1">
                    🛍️ URL Website/E-commerce Produk Anda
                    {!pkgFeaturesData.produkCustomer && <span className="text-[9px] text-yellow-400 ml-2">🔒 Premium+</span>}
                    {pkgFeaturesData.produkCustomer && <span className="text-[9px] text-green-400 ml-2">✓</span>}
                  </label>
                  <input
                    type="url"
                    disabled={!pkgFeaturesData.produkCustomer}
                    value={form.productUrl}
                    onChange={(e) => setForm({ ...form, productUrl: e.target.value })}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400 disabled:cursor-not-allowed"
                    placeholder={pkgFeaturesData.produkCustomer ? "https://tokokamu.com" : "Upgrade ke Premium+ untuk fitur ini"}
                  />
                  <p className="text-[10px] text-white/50 mt-1">
                    Jika diisi, akan muncul tombol "Lihat Semua Produk" di kartu nama digital Anda
                  </p>
                </div>

                {/* GALLERY PHOTO — VIP only */}
                <div className={!pkgFeaturesData.gallery ? 'opacity-40 pointer-events-none' : ''}>
                  <label className="text-xs text-white/70 block mb-1">
                    🖼️ Gallery Foto (URL foto untuk gallery)
                    {!pkgFeaturesData.gallery && <span className="text-[9px] text-yellow-400 ml-2">🔒 VIP only</span>}
                    {pkgFeaturesData.gallery && <span className="text-[9px] text-green-400 ml-2">✓</span>}
                  </label>
                  <textarea
                    disabled={!pkgFeaturesData.gallery}
                    value={form.notes && form.selectedPackage === 'vip' ? form.notes : ''}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    rows={3}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400 disabled:cursor-not-allowed resize-none"
                    placeholder={pkgFeaturesData.gallery ? "Masukkan URL foto gallery (1 per baris). Contoh:\nhttps://example.com/foto1.jpg - Caption foto 1\nhttps://example.com/foto2.jpg - Caption foto 2\nAtau kirim foto via WhatsApp nanti" : "Upgrade ke VIP untuk fitur Gallery Foto"}
                  />
                  <p className="text-[10px] text-white/50 mt-1">
                    {pkgFeaturesData.gallery
                      ? "Gallery foto akan tampil di kartu nama digital Anda. Bisa foto produk, portofolio, sertifikat, dll."
                      : "🔒 Gallery Foto hanya untuk paket VIP. Upgrade ke VIP (Rp 500rb) untuk fitur ini."
                    }
                  </p>
                </div>
              </div>

              {/* Section: Reseller Referral */}
              <div className="border-l-2 border-green-400 pl-3 space-y-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-green-300">🤝 Reseller Referral (Komisi 10%)</div>
                <div>
                  <label className="text-xs text-white/70 block mb-1">Nomor HP Reseller (opsional — untuk komisi 10%)</label>
                  <input
                    type="tel"
                    value={form.resellerPhone}
                    onChange={(e) => setForm({ ...form, resellerPhone: e.target.value })}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400 font-mono"
                    placeholder="6281234567890 (nomor HP reseller yang referensikan Anda)"
                  />
                  <p className="text-[10px] text-green-300 mt-1">
                    💡 Jika Anda direferensikan oleh reseller, isi nomor HP mereka di sini.
                    Reseller akan dapat komisi <strong>10% setelah transfer pembayaran diterima</strong>.
                    Kosongkan jika tidak ada reseller.
                  </p>
                </div>
              </div>

              {/* Section: Catatan */}
              <div className="border-l-2 border-amber-400 pl-3 space-y-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">📝 Catatan / Request Khusus</div>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={4}
                  className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-400 resize-none"
                  placeholder="Misalnya:&#10;- Butuh QR code di kartu&#10;- Mau tambah link sosmed (IG/FB/LinkedIn)&#10;- Mau logo perusahaan&#10;- Request desain custom&#10;- Dll"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-gradient-to-r from-amber-400 to-yellow-500 text-gray-900 font-bold py-3 rounded-full hover:scale-[1.02] transition-transform shadow-xl text-sm inline-flex items-center justify-center gap-2"
              >
                {submitting ? (
                  'Memproses...'
                ) : (
                  <>
                    <MessageCircle className="h-4 w-4" /> Kirim Permintaan via WhatsApp
                  </>
                )}
              </button>

              <p className="text-[10px] text-white/50 text-center">
                Dengan mengirim, Anda akan diarahkan ke WhatsApp SGM dengan detail permintaan Anda yang sudah terisi otomatis
              </p>
            </form>
          )}
        </div>
      </section>

      {/* CONNECT WITH SGM STORE — Media Sosial */}
      <section className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="text-center mb-4">
          <h2 className="text-lg font-bold mb-1">Terhubung dengan SGM Store</h2>
          <p className="text-xs text-white/60">Follow & hubungi kami di media sosial</p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <a href="https://wa.me/6282122154618" target="_blank" rel="noopener noreferrer"
            className="bg-green-600 hover:bg-green-700 text-white rounded-full p-3 transition-colors shadow-lg" title="WhatsApp">
            <MessageCircle className="h-5 w-5" />
          </a>
          <a href="https://instagram.com/smartglobalmandiri" target="_blank" rel="noopener noreferrer"
            className="bg-gradient-to-br from-pink-500 via-red-500 to-yellow-500 hover:scale-110 text-white rounded-full p-3 transition-transform shadow-lg" title="Instagram">
            <Instagram className="h-5 w-5" />
          </a>
          <a href="https://facebook.com/smartglobalmandiri" target="_blank" rel="noopener noreferrer"
            className="bg-blue-600 hover:bg-blue-700 text-white rounded-full p-3 transition-colors shadow-lg" title="Facebook">
            <Facebook className="h-5 w-5" />
          </a>
          <a href="https://tiktok.com/@smartglobalmandiri" target="_blank" rel="noopener noreferrer"
            className="bg-black hover:bg-gray-800 text-white rounded-full p-3 transition-colors shadow-lg border border-white/20" title="TikTok">
            <Music2 className="h-5 w-5" />
          </a>
          <a href="https://linkedin.com/company/smart-global-mandiri" target="_blank" rel="noopener noreferrer"
            className="bg-blue-700 hover:bg-blue-800 text-white rounded-full p-3 transition-colors shadow-lg" title="LinkedIn">
            <Linkedin className="h-5 w-5" />
          </a>
          <a href="https://x.com/smartglobalmandiri" target="_blank" rel="noopener noreferrer"
            className="bg-black hover:bg-gray-800 text-white rounded-full p-3 transition-colors shadow-lg border border-white/20" title="X / Twitter">
            <Twitter className="h-5 w-5" />
          </a>
          <a href="https://youtube.com/@smartglobalmandiri" target="_blank" rel="noopener noreferrer"
            className="bg-red-600 hover:bg-red-700 text-white rounded-full p-3 transition-colors shadow-lg" title="YouTube">
            <Youtube className="h-5 w-5" />
          </a>
          <a href="https://t.me/smartglobalmandiri" target="_blank" rel="noopener noreferrer"
            className="bg-sky-500 hover:bg-sky-600 text-white rounded-full p-3 transition-colors shadow-lg" title="Telegram">
            <Send className="h-5 w-5" />
          </a>
          <a href="mailto:smartglobalmandiri@gmail.com" target="_blank" rel="noopener noreferrer"
            className="bg-amber-500 hover:bg-amber-600 text-white rounded-full p-3 transition-colors shadow-lg" title="Email">
            <Mail className="h-5 w-5" />
          </a>
        </div>
      </section>

      {/* Footer */}
      <div className="text-center text-xs text-white/50 py-8 px-4">
        © {new Date().getFullYear()} PT. Smart Global Mandiri ·{' '}
        <a href="https://smartglobalmandiri.com/ruangiklan" className="underline hover:text-white">SGM Store</a>
      </div>
    </div>
  )
}
