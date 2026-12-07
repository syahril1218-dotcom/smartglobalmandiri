'use client'
/**
 * IklanKndCard — Kartu Nama Digital per iklan, data diambil dari CP (IklanProduk).
 * Tampilan tier berdasarkan paket iklan:
 *   basic  (gratis)   → KND Basic  (compact, navy, minimal)
 *   medium (featured) → KND Medium (gradient, + tagline/sosmed/ecommerce/galeri produk)
 *   vip    (premium)  → KND VIP    (gold luxury, + logo/gallery/email, shine animation)
 *
 * Data: cpNama, cpToko, cpWhatsapp, cpEmail, cpEcommerce, cpSosmed, cpLokasi,
 *       namaProduk, deskripsi, gambarUrl, gambarTambahan.
 */
import { useState } from 'react'
import {
  MessageCircle, Share2, Download, MapPin, Mail, ShoppingBag, Instagram,
  Crown, Sparkles, ExternalLink, Check, Store, User, Image as ImageIcon,
} from 'lucide-react'

export interface KndData {
  slug: string
  name: string
  company: string
  whatsapp: string
  email: string
  ecommerce: string
  sosmed: string
  address: string
  note: string
  productName: string
  description: string
  image: string
  additionalImages: string[]
  tier: 'basic' | 'medium' | 'premium' | 'vip'
  productUrl?: string   // link kembali ke halaman produk (iklan /ruangiklan/[slug], sgm /produk/[slug])
}

const TIER_LABEL = { basic: 'KND Basic', medium: 'KND Medium', premium: 'KND Premium', vip: 'KND VIP' } as const
const TIER_ACCENT = { basic: 'emerald', medium: 'fuchsia', premium: 'sky', vip: 'amber' } as const
const TIER_ORDER = ['basic', 'medium', 'premium', 'vip'] as const

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('') || '?'
}

export default function IklanKndCard({ data }: { data: KndData }) {
  const {
    slug, name, company, whatsapp, email, ecommerce, sosmed, address,
    productName, description, image, additionalImages, tier,
  } = data
  const [copied, setCopied] = useState(false)
  // Tier tab picker — default = tier aktif produk (data.tier, seusai data CP). User bisa
  // klik tab lain untuk preview 4 varian KND (Basic/Medium/Premium/VIP) dgn data CP sama.
  const [activeTier, setActiveTier] = useState<'basic' | 'medium' | 'premium' | 'vip'>(tier)
  const waDigits = whatsapp.replace(/\D/g, '')
  const waLink = `https://wa.me/${waDigits}`
  const allImages = [image, ...additionalImages].filter(Boolean)
  const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}/knd/${slug}` : ''

  const handleShare = async () => {
    const text = `Kartu Nama Digital ${name}${company ? ` — ${company}` : ''}`
    if (navigator.share) {
      try { await navigator.share({ title: text, text, url: shareUrl }); return } catch { return }
    }
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true); setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  const handleSaveContact = () => {
    const vcf = [
      'BEGIN:VCARD', 'VERSION:3.0',
      `FN:${name}`,
      company ? `ORG:${company}` : '',
      `TEL;type=CELL:${whatsapp}`,
      email ? `EMAIL:${email}` : '',
      address ? `ADR:;;${address};;;;Indonesia` : '',
      `NOTE:Penjual iklan "${productName}" di Ruang Iklan SGM Store`,
      'END:VCARD',
    ].filter(Boolean).join('\n')
    const blob = new Blob([vcf], { type: 'text/vcard' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `${name.replace(/\s+/g, '_')}.vcf`; a.click()
    URL.revokeObjectURL(url)
  }

  // === TIER PICKER + TIER-SPECIFIC RENDER ===
  // 4 tab (Basic/Medium/Premium/VIP) sticky di atas; aktif = activeTier (default = tier CP).
  // Tab tier asli produk ditandai ✓ (seusai data CP). Klik tab lain → preview varian KND.
  const full = { data, waLink, allImages, email, ecommerce, sosmed, address, productName, description, copied, handleShare, handleSaveContact, shareUrl }
  return (
    <div className="min-h-screen">
      <div className="sticky top-0 z-20 bg-slate-900/95 backdrop-blur border-b border-white/10">
        <div className="max-w-2xl mx-auto px-4 py-2 flex items-center gap-2 overflow-x-auto">
          <span className="text-white/60 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap">Tier KND:</span>
          {TIER_ORDER.map(t => (
            <button key={t} onClick={() => setActiveTier(t)}
              className={`text-xs font-bold px-3 py-1.5 rounded-full whitespace-nowrap transition-colors ${activeTier === t ? 'bg-white text-slate-900' : 'bg-white/10 text-white/70 hover:bg-white/20'} ${t === tier ? 'ring-2 ring-yellow-400' : ''}`}
              title={t === tier ? 'Tier aktif produk ini (seusai data CP)' : `Preview ${TIER_LABEL[t]}`}>
              {TIER_LABEL[t].replace('KND ', '')}{t === tier ? ' ✓' : ''}
            </button>
          ))}
        </div>
      </div>
      {activeTier === 'vip' && <VipCard {...full} />}
      {activeTier === 'premium' && <PremiumCard {...full} />}
      {activeTier === 'medium' && <MediumCard {...full} />}
      {activeTier === 'basic' && <BasicCard {...{ data, waLink, address, copied, handleShare, handleSaveContact }} />}
    </div>
  )
}

/* ============================ BASIC (gratis) ============================ */
function BasicCard({ data, waLink, address, copied, handleShare, handleSaveContact }: any) {
  const { name, company, whatsapp, productName, image } = data
  return (
    <Shell tier="basic" bg="bg-slate-900">
      <div className="bg-slate-800/90 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden max-w-sm w-full">
        {/* Header band */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 h-2" />
        <div className="p-6 text-center">
          <div className="mx-auto mb-4 w-24 h-24 rounded-full overflow-hidden border-4 border-slate-700 bg-slate-900 flex items-center justify-center">
            {image ? (
              <img src={image} alt={name} className="w-full h-full object-cover" />
            ) : (
              <span className="text-2xl font-black text-emerald-400">{initials(name)}</span>
            )}
          </div>
          <h1 className="text-xl font-black text-white">{name}</h1>
          {company && <p className="text-emerald-400 font-bold text-sm mt-0.5">{company}</p>}
          <span className="inline-block mt-2 text-[10px] font-bold uppercase tracking-wider bg-slate-700 text-slate-300 px-2 py-0.5 rounded-full">
            Penjual Iklan
          </span>
          <p className="text-slate-400 text-xs mt-3 line-clamp-2">{productName}</p>

          {/* Actions */}
          <div className="mt-5 space-y-2">
            <a href={waLink} target="_blank" rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold py-3 rounded-xl shadow-lg transition-all">
              <MessageCircle className="h-5 w-5" /> Chat WhatsApp
            </a>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={handleSaveContact}
                className="flex items-center justify-center gap-1.5 bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold py-2.5 rounded-lg transition-colors">
                <Download className="h-4 w-4" /> Simpan Kontak
              </button>
              <button onClick={handleShare}
                className="flex items-center justify-center gap-1.5 bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold py-2.5 rounded-lg transition-colors">
                {copied ? <><Check className="h-4 w-4" /> Tersalin</> : <><Share2 className="h-4 w-4" /> Bagikan</>}
              </button>
            </div>
          </div>

          {address && (
            <p className="mt-4 text-slate-400 text-xs flex items-center justify-center gap-1">
              <MapPin className="h-3.5 w-3.5" /> {address}
            </p>
          )}
        </div>
        <TierFooter tier="basic" slug={data.slug} productUrl={data.productUrl} />
      </div>
    </Shell>
  )
}

/* ============================ MEDIUM (featured) ============================ */
function MediumCard({ data, waLink, allImages, email, ecommerce, sosmed, address, productName, description, copied, handleShare, handleSaveContact }: any) {
  const { name, company, image } = data
  return (
    <Shell tier="medium" bg="bg-gradient-to-br from-indigo-900 via-purple-900 to-fuchsia-900">
      <div className="bg-gradient-to-br from-white to-purple-50 border-2 border-purple-200 rounded-3xl shadow-2xl overflow-hidden max-w-md w-full">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 via-fuchsia-600 to-pink-600 p-6 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.25),transparent_60%)]" />
          <div className="relative">
            <div className="mx-auto mb-3 w-28 h-28 rounded-2xl overflow-hidden border-4 border-white/80 bg-white/20 flex items-center justify-center shadow-lg">
              {image ? (
                <img src={image} alt={name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-3xl font-black text-white">{initials(name)}</span>
              )}
            </div>
            <h1 className="text-2xl font-black text-white drop-shadow">{name}</h1>
            {company && <p className="text-white/90 font-bold text-sm">{company}</p>}
            <p className="text-white/70 text-xs italic mt-1 line-clamp-1">"{productName}"</p>
          </div>
        </div>

        <div className="p-6">
          {description && <p className="text-gray-600 text-sm line-clamp-3 mb-4 leading-relaxed">{description}</p>}

          {/* Primary actions */}
          <a href={waLink} target="_blank" rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold py-3.5 rounded-xl shadow-lg transition-all mb-3">
            <MessageCircle className="h-5 w-5" /> Hubungi via WhatsApp
          </a>
          <div className="grid grid-cols-2 gap-2 mb-4">
            <button onClick={handleSaveContact}
              className="flex items-center justify-center gap-1.5 bg-purple-100 hover:bg-purple-200 text-purple-700 text-xs font-bold py-2.5 rounded-lg transition-colors">
              <Download className="h-4 w-4" /> Simpan Kontak
            </button>
            <button onClick={handleShare}
              className="flex items-center justify-center gap-1.5 bg-purple-100 hover:bg-purple-200 text-purple-700 text-xs font-bold py-2.5 rounded-lg transition-colors">
              {copied ? <><Check className="h-4 w-4" /> Tersalin</> : <><Share2 className="h-4 w-4" /> Bagikan</>}
            </button>
          </div>

          {/* Links: sosmed + ecommerce + email */}
          <div className="space-y-2">
            {ecommerce && (
              <a href={ecommerce} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-2 w-full bg-orange-50 hover:bg-orange-100 text-orange-700 text-sm font-bold py-2.5 px-3 rounded-lg border border-orange-200 transition-colors">
                <ShoppingBag className="h-4 w-4" /> Beli di Marketplace <ExternalLink className="h-3.5 w-3.5 ml-auto" />
              </a>
            )}
            {sosmed && (
              <a href={sosmed} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-2 w-full bg-pink-50 hover:bg-pink-100 text-pink-700 text-sm font-bold py-2.5 px-3 rounded-lg border border-pink-200 transition-colors">
                <Instagram className="h-4 w-4" /> Ikuti Sosmed <ExternalLink className="h-3.5 w-3.5 ml-auto" />
              </a>
            )}
            {email && (
              <a href={`mailto:${email}`}
                className="flex items-center gap-2 w-full bg-sky-50 hover:bg-sky-100 text-sky-700 text-sm font-bold py-2.5 px-3 rounded-lg border border-sky-200 transition-colors">
                <Mail className="h-4 w-4" /> {email}
              </a>
            )}
            {address && (
              <div className="flex items-center gap-2 w-full text-gray-600 text-sm font-medium py-2 px-1">
                <MapPin className="h-4 w-4 text-purple-500" /> {address}
              </div>
            )}
          </div>

          {/* Product image showcase */}
          {allImages.length > 0 && (
            <div className="mt-5">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1">
                <ImageIcon className="h-3.5 w-3.5" /> Galeri Produk
              </p>
              <div className="grid grid-cols-3 gap-2">
                {allImages.slice(0, 6).map((img: string, i: number) => (
                  <a key={i} href={img} target="_blank" rel="noopener noreferrer"
                    className="aspect-square rounded-lg overflow-hidden bg-gray-100 border border-purple-100 hover:border-purple-400 transition-colors">
                    <img src={img} alt={`Produk ${i + 1}`} className="w-full h-full object-cover hover:scale-105 transition-transform" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
        <TierFooter tier="medium" slug={data.slug} productUrl={data.productUrl} />
      </div>
    </Shell>
  )
}

/* ============================ PREMIUM (isPremium, !isFeatured) ============================ */
function PremiumCard({ data, waLink, allImages, email, ecommerce, sosmed, address, productName, description, copied, handleShare, handleSaveContact }: any) {
  const { name, company, image } = data
  return (
    <Shell tier="premium" bg="bg-gradient-to-br from-blue-900 via-indigo-900 to-cyan-900">
      <div className="bg-gradient-to-br from-white to-sky-50 border-2 border-sky-200 rounded-3xl shadow-2xl overflow-hidden max-w-md w-full">
        {/* Header */}
        <div className="bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 p-6 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.25),transparent_60%)]" />
          <div className="relative">
            <div className="mx-auto mb-3 w-28 h-28 rounded-2xl overflow-hidden border-4 border-white/80 bg-white/20 flex items-center justify-center shadow-lg">
              {image ? (
                <img src={image} alt={name} className="w-full h-full object-cover" />
              ) : (
                <Store className="h-10 w-10 text-white" />
              )}
            </div>
            <h1 className="text-2xl font-black text-white drop-shadow">{name}</h1>
            {company && <p className="text-white/90 font-bold text-sm flex items-center justify-center gap-1.5"><Sparkles className="h-3.5 w-3.5" /> {company}</p>}
            <span className="inline-block mt-2 text-[10px] font-bold uppercase tracking-wider bg-white/20 text-white px-2.5 py-1 rounded-full">Premium</span>
            <p className="text-white/70 text-xs italic mt-1 line-clamp-1">"{productName}"</p>
          </div>
        </div>

        <div className="p-6">
          {description && <p className="text-gray-600 text-sm line-clamp-3 mb-4 leading-relaxed">{description}</p>}
          <a href={waLink} target="_blank" rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold py-3.5 rounded-xl shadow-lg transition-all mb-3">
            <MessageCircle className="h-5 w-5" /> Hubungi via WhatsApp
          </a>
          <div className="grid grid-cols-2 gap-2 mb-4">
            <button onClick={handleSaveContact} className="flex items-center justify-center gap-1.5 bg-sky-100 hover:bg-sky-200 text-sky-700 text-xs font-bold py-2.5 rounded-lg transition-colors">
              <Download className="h-4 w-4" /> Simpan Kontak
            </button>
            <button onClick={handleShare} className="flex items-center justify-center gap-1.5 bg-sky-100 hover:bg-sky-200 text-sky-700 text-xs font-bold py-2.5 rounded-lg transition-colors">
              {copied ? <><Check className="h-4 w-4" /> Tersalin</> : <><Share2 className="h-4 w-4" /> Bagikan</>}
            </button>
          </div>
          <div className="space-y-2">
            {ecommerce && (<a href={ecommerce} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 w-full bg-orange-50 hover:bg-orange-100 text-orange-700 text-sm font-bold py-2.5 px-3 rounded-lg border border-orange-200 transition-colors"><ShoppingBag className="h-4 w-4" /> Beli di Marketplace <ExternalLink className="h-3.5 w-3.5 ml-auto" /></a>)}
            {sosmed && (<a href={sosmed} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 w-full bg-pink-50 hover:bg-pink-100 text-pink-700 text-sm font-bold py-2.5 px-3 rounded-lg border border-pink-200 transition-colors"><Instagram className="h-4 w-4" /> Ikuti Sosmed <ExternalLink className="h-3.5 w-3.5 ml-auto" /></a>)}
            {email && (<a href={`mailto:${email}`} className="flex items-center gap-2 w-full bg-sky-50 hover:bg-sky-100 text-sky-700 text-sm font-bold py-2.5 px-3 rounded-lg border border-sky-200 transition-colors"><Mail className="h-4 w-4" /> {email}</a>)}
            {address && (<div className="flex items-center gap-2 w-full text-gray-600 text-sm font-medium py-2 px-1"><MapPin className="h-4 w-4 text-sky-500" /> {address}</div>)}
          </div>
          {allImages.length > 0 && (
            <div className="mt-5">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1"><ImageIcon className="h-3.5 w-3.5" /> Galeri Produk</p>
              <div className="grid grid-cols-3 gap-2">
                {allImages.slice(0, 9).map((img: string, i: number) => (
                  <a key={i} href={img} target="_blank" rel="noopener noreferrer" className="aspect-square rounded-lg overflow-hidden bg-gray-100 border border-sky-100 hover:border-sky-400 transition-colors">
                    <img src={img} alt={`Produk ${i + 1}`} className="w-full h-full object-cover hover:scale-105 transition-transform" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
        <TierFooter tier="premium" slug={data.slug} productUrl={data.productUrl} />
      </div>
    </Shell>
  )
}

/* ============================ VIP (isPremium + isFeatured) ============================ */
function VipCard({ data, waLink, allImages, email, ecommerce, sosmed, address, productName, description, copied, handleShare, handleSaveContact }: any) {
  const { name, company, image } = data
  return (
    <Shell tier="vip" bg="bg-gradient-to-br from-slate-950 via-amber-950/40 to-slate-950">
      <div className="relative max-w-lg w-full">
        {/* Shine animation */}
        <div className="absolute -inset-1 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 rounded-3xl blur opacity-40 animate-pulse" />
        <div className="relative bg-gradient-to-br from-slate-900 to-black border-2 border-amber-400/60 rounded-3xl shadow-2xl overflow-hidden">
          {/* Gold header band */}
          <div className="bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 h-3 relative">
            <div className="absolute inset-0 bg-[linear-gradient(110deg,transparent,rgba(255,255,255,0.6),transparent)] bg-[length:200%_100%] animate-[shine_3s_linear_infinite]" />
          </div>

          {/* VIP badge */}
          <div className="flex justify-center -mt-5 relative z-10">
            <span className="bg-gradient-to-r from-amber-400 to-yellow-500 text-black font-black text-xs px-4 py-1.5 rounded-full shadow-lg flex items-center gap-1.5 border-2 border-amber-200">
              <Crown className="h-4 w-4" /> VIP PREMIUM
            </span>
          </div>

          <div className="p-6 text-center">
            {/* Logo / Photo */}
            <div className="mx-auto mb-4 w-32 h-32 rounded-2xl overflow-hidden border-4 border-amber-400 bg-gradient-to-br from-amber-900 to-black flex items-center justify-center shadow-xl">
              {image ? (
                <img src={image} alt={name} className="w-full h-full object-cover" />
              ) : (
                <Store className="h-12 w-12 text-amber-400" />
              )}
            </div>

            <h1 className="text-3xl font-black bg-gradient-to-r from-amber-200 via-yellow-100 to-amber-300 bg-clip-text text-transparent">
              {name}
            </h1>
            {company && (
              <p className="text-amber-400 font-black text-lg mt-1 flex items-center justify-center gap-1.5">
                <Sparkles className="h-4 w-4" /> {company}
              </p>
            )}
            <span className="inline-block mt-2 text-[10px] font-bold uppercase tracking-widest bg-amber-400/10 text-amber-300 border border-amber-400/30 px-3 py-1 rounded-full">
              Penjual Iklan Premium
            </span>
            <p className="text-amber-100/70 text-sm mt-3 italic font-medium line-clamp-1">"{productName}"</p>
          </div>

          {/* Description */}
          {description && (
            <div className="px-6 pb-2">
              <p className="text-amber-100/60 text-sm line-clamp-4 leading-relaxed bg-amber-400/5 border border-amber-400/10 rounded-xl p-3">
                {description}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="p-6 pt-3">
            <a href={waLink} target="_blank" rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold py-4 rounded-xl shadow-lg transition-all mb-3">
              <MessageCircle className="h-5 w-5" /> Hubungi via WhatsApp
            </a>
            <div className="grid grid-cols-2 gap-2 mb-4">
              <button onClick={handleSaveContact}
                className="flex items-center justify-center gap-1.5 bg-amber-400/10 hover:bg-amber-400/20 text-amber-300 text-xs font-bold py-2.5 rounded-lg border border-amber-400/30 transition-colors">
                <Download className="h-4 w-4" /> Simpan Kontak
              </button>
              <button onClick={handleShare}
                className="flex items-center justify-center gap-1.5 bg-amber-400/10 hover:bg-amber-400/20 text-amber-300 text-xs font-bold py-2.5 rounded-lg border border-amber-400/30 transition-colors">
                {copied ? <><Check className="h-4 w-4" /> Tersalin</> : <><Share2 className="h-4 w-4" /> Bagikan</>}
              </button>
            </div>

            {/* Links */}
            <div className="space-y-2">
              {ecommerce && (
                <a href={ecommerce} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-2 w-full bg-amber-400/5 hover:bg-amber-400/10 text-amber-200 text-sm font-bold py-2.5 px-3 rounded-lg border border-amber-400/20 transition-colors">
                  <ShoppingBag className="h-4 w-4" /> Beli di Marketplace <ExternalLink className="h-3.5 w-3.5 ml-auto" />
                </a>
              )}
              {sosmed && (
                <a href={sosmed} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-2 w-full bg-amber-400/5 hover:bg-amber-400/10 text-amber-200 text-sm font-bold py-2.5 px-3 rounded-lg border border-amber-400/20 transition-colors">
                  <Instagram className="h-4 w-4" /> Ikuti Sosmed <ExternalLink className="h-3.5 w-3.5 ml-auto" />
                </a>
              )}
              {email && (
                <a href={`mailto:${email}`}
                  className="flex items-center gap-2 w-full bg-amber-400/5 hover:bg-amber-400/10 text-amber-200 text-sm font-bold py-2.5 px-3 rounded-lg border border-amber-400/20 transition-colors">
                  <Mail className="h-4 w-4" /> {email}
                </a>
              )}
              {address && (
                <div className="flex items-center gap-2 w-full text-amber-200/70 text-sm font-medium py-2 px-1">
                  <MapPin className="h-4 w-4 text-amber-400" /> {address}
                </div>
              )}
            </div>

            {/* Full gallery */}
            {allImages.length > 0 && (
              <div className="mt-5">
                <p className="text-xs font-bold text-amber-400/80 uppercase tracking-wide mb-2 flex items-center gap-1">
                  <ImageIcon className="h-3.5 w-3.5" /> Galeri Produk VIP
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {allImages.slice(0, 12).map((img: string, i: number) => (
                    <a key={i} href={img} target="_blank" rel="noopener noreferrer"
                      className="aspect-square rounded-lg overflow-hidden bg-amber-900/20 border border-amber-400/20 hover:border-amber-400 transition-colors">
                      <img src={img} alt={`Produk ${i + 1}`} className="w-full h-full object-cover hover:scale-110 transition-transform" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
          <TierFooter tier="vip" slug={data.slug} productUrl={data.productUrl} />
        </div>
      </div>
      <style>{`@keyframes shine{to{background-position:-200% 0}}`}</style>
    </Shell>
  )
}

/* ============================ Shared shell + footer ============================ */
function Shell({ tier, bg, children }: { tier: 'basic' | 'medium' | 'premium' | 'vip'; bg: string; children: React.ReactNode }) {
  return (
    <div className={`min-h-screen ${bg} flex flex-col items-center justify-center py-8 px-4`}>
      <div className="mb-4 flex items-center gap-2">
        <span className={`text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-white/10 text-white border border-white/20`}>
          {TIER_LABEL[tier]}
        </span>
      </div>
      {children}
    </div>
  )
}

function TierFooter({ tier, slug, productUrl }: { tier: 'basic' | 'medium' | 'premium' | 'vip'; slug: string; productUrl?: string }) {
  const styles: Record<string, { base: string; link: string }> = {
    basic: { base: 'border-slate-700 bg-slate-800/50 text-slate-400', link: 'text-emerald-400' },
    medium: { base: 'border-purple-100 bg-purple-50/50 text-gray-500', link: 'text-purple-600' },
    premium: { base: 'border-sky-100 bg-sky-50/50 text-gray-500', link: 'text-sky-600' },
    vip: { base: 'border-amber-400/20 bg-amber-400/5 text-amber-200/70', link: 'text-amber-400' },
  }
  const s = styles[tier] || styles.basic
  const backHref = productUrl || `/ruangiklan/${slug}`
  return (
    <div className={`px-6 py-3 border-t ${s.base} text-center text-[10px] leading-relaxed`}>
      <a href={backHref} className={`font-bold hover:underline ${s.link}`}>
        Lihat produk ini →
      </a>
      <span className="mx-1.5">·</span>
      <a href="/digital-card" className="hover:underline">Buat Kartu Nama Digital Anda</a>
      <span className="mx-1.5">·</span>
      Didukung Ruang Iklan SGM Store
    </div>
  )
}
