'use client'
import { useState } from 'react'
import {
  MessageCircle, Send, Facebook, Instagram, Music2, Twitter, Mail,
  Copy, Check, Share2, Megaphone, Sparkles, ChevronRight, ArrowLeft,
  Zap, TrendingUp, Rocket, Crown
} from 'lucide-react'

const PROMO_URL = 'https://smartglobalmandiri.com/ruangiklan'
const PROMO_TEXT = `📢 PROMO RUANG IKLAN SGM STORE

🔥 Pasang Iklan Produk Anda GRATIS!

✅ Tampil di marketplace SGM Store
✅ Hubungkan ke Shopee, Tokopedia, TikTok Shop, Lazada
✅ SEO optimized (muncul di Google)
✅ Floating WhatsApp + Share WA button
✅ Tracking views, klik WA, share count real-time

🎁 GRATIS tanpa biaya! Iklan tayang setelah approved (< 24 jam)

👉 Pasang iklan sekarang:
${PROMO_URL}

— Ruang Iklan SGM Store (https://smartglobalmandiri.com)`

export default function RuangIklanPromoClient() {
  const [copied, setCopied] = useState(false)
  const [shareCopied, setShareCopied] = useState(false)

  const encodedUrl = encodeURIComponent(PROMO_URL)
  const encodedText = encodeURIComponent(PROMO_TEXT)
  const encodedTitle = encodeURIComponent('Promo Ruang Iklan SGM Store — Pasang Iklan GRATIS')

  const shareLinks = [
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      icon: MessageCircle,
      color: 'bg-green-500 hover:bg-green-600',
      url: `https://wa.me/?text=${encodedText}`,
      desc: 'Share ke chat WA / grup WA',
    },
    {
      id: 'telegram',
      label: 'Telegram',
      icon: Send,
      color: 'bg-sky-500 hover:bg-sky-600',
      url: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
      desc: 'Share ke channel/kontak TG',
    },
    {
      id: 'facebook',
      label: 'Facebook',
      icon: Facebook,
      color: 'bg-blue-600 hover:bg-blue-700',
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedTitle}`,
      desc: 'Share ke FB feed/groups',
    },
    {
      id: 'instagram',
      label: 'Instagram',
      icon: Instagram,
      color: 'bg-gradient-to-br from-purple-600 via-pink-500 to-yellow-400 hover:opacity-90',
      url: `https://wa.me/?text=${encodeURIComponent('Bagikan ke IG Story: ' + PROMO_URL)}`,
      desc: 'Copy text → paste di IG Story',
      isStory: true,
    },
    {
      id: 'tiktok',
      label: 'TikTok',
      icon: Music2,
      color: 'bg-black hover:bg-gray-800',
      url: `https://www.tiktok.com/upload?url=${encodedUrl}`,
      desc: 'Upload video TikTok + link bio',
    },
    {
      id: 'twitter',
      label: 'X / Twitter',
      icon: Twitter,
      color: 'bg-gray-900 hover:bg-black',
      url: `https://twitter.com/intent/tweet?text=${encodedText}`,
      desc: 'Tweet dengan link + hashtag',
    },
    {
      id: 'email',
      label: 'Email',
      icon: Mail,
      color: 'bg-red-500 hover:bg-red-600',
      url: `mailto:?subject=${encodedTitle}&body=${encodedText}`,
      desc: 'Kirim via email ke kontak',
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      icon: Share2,
      color: 'bg-blue-700 hover:bg-blue-800',
      url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      desc: 'Share ke LinkedIn feed',
    },
  ]

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(PROMO_URL)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {}
  }

  const handleCopyShareText = async () => {
    try {
      await navigator.clipboard.writeText(PROMO_TEXT)
      setShareCopied(true)
      setTimeout(() => setShareCopied(false), 2500)
    } catch {}
  }

  const handleShareNative = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Promo Ruang Iklan SGM Store',
          text: PROMO_TEXT,
          url: PROMO_URL,
        })
      } catch {}
    } else {
      handleCopyLink()
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      {/* Header */}
      <div className="bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 text-white">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <a href="/ruangiklan" className="inline-flex items-center gap-1 text-sm text-white/70 hover:text-white mb-4">
            <ArrowLeft className="h-4 w-4" /> Kembali ke Ruang Iklan
          </a>
          <div className="text-center">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur border border-white/20 rounded-full px-4 py-1.5 mb-4 text-xs font-medium">
              <Sparkles className="h-4 w-4 text-yellow-300" />
              Bagikan Promo Ruang Iklan
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight mb-3">
              📢 Promo <span className="bg-gradient-to-r from-yellow-300 to-orange-400 bg-clip-text text-transparent">Ruang Iklan</span>
            </h1>
            <p className="text-base sm:text-lg text-white/80 max-w-2xl mx-auto mb-6">
              Bagikan promo ini ke semua medsos — bantu teman/seller lain pasang iklan produk <strong className="text-yellow-300">GRATIS</strong> di SGM Store!
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {/* === SHARE BUTTONS === */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
          <div className="text-center mb-4">
            <h2 className="text-xl font-black text-gray-900 mb-1 flex items-center justify-center gap-2">
              <Share2 className="h-5 w-5 text-indigo-600" /> Bagikan ke Medsos
            </h2>
            <p className="text-sm text-gray-600">Klik platform di bawah → otomatis terbuka dengan text promo + link</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {shareLinks.map(s => (
              <a
                key={s.id}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`${s.color} text-white rounded-xl p-3 text-center transition-all hover:scale-105 flex flex-col items-center gap-1.5`}
              >
                <s.icon className="h-7 w-7" />
                <div className="text-xs font-bold">{s.label}</div>
              </a>
            ))}
          </div>

          {/* Native share (mobile) */}
          <button
            onClick={handleShareNative}
            className="w-full mt-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold py-3 rounded-xl text-sm hover:opacity-90 flex items-center justify-center gap-2"
          >
            <Share2 className="h-5 w-5" /> 📱 Share via HP (Native Share Sheet)
          </button>
        </div>

        {/* === COPY LINK + COPY TEXT === */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
          <h2 className="text-lg font-black text-gray-900 mb-3">📋 Copy Link / Text</h2>
          
          {/* Copy Link */}
          <div className="mb-3">
            <label className="block text-xs font-bold text-gray-700 mb-1">Link Promo (untuk paste di mana saja)</label>
            <div className="flex gap-2">
              <input
                readOnly
                value={PROMO_URL}
                className="flex-1 px-3 py-2 rounded-lg border border-gray-300 text-sm bg-gray-50 text-gray-700"
              />
              <button
                onClick={handleCopyLink}
                className={`px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-1.5 transition-colors ${
                  copied ? 'bg-green-600 text-white' : 'bg-indigo-600 text-white hover:bg-indigo-700'
                }`}
              >
                {copied ? <><Check className="h-4 w-4" /> Tersalin!</> : <><Copy className="h-4 w-4" /> Copy Link</>}
              </button>
            </div>
          </div>

          {/* Copy Full Promo Text */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Text Promo Lengkap (link + caption)</label>
            <div className="relative">
              <textarea
                readOnly
                value={PROMO_TEXT}
                rows={8}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs bg-gray-50 text-gray-700 font-mono"
              />
            </div>
            <button
              onClick={handleCopyShareText}
              className={`w-full mt-2 py-2 rounded-lg font-bold text-sm flex items-center justify-center gap-1.5 transition-colors ${
                shareCopied ? 'bg-green-600 text-white' : 'bg-purple-600 text-white hover:bg-purple-700'
              }`}
            >
              {shareCopied ? <><Check className="h-4 w-4" /> Text Tersalin! Paste di WA/IG/FB</> : <><Copy className="h-4 w-4" /> Copy Text Promo Lengkap</>}
            </button>
          </div>
        </div>

        {/* === WHY SHARE === */}
        <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl p-5 border border-indigo-100">
          <h2 className="text-lg font-black text-gray-900 mb-3">💡 Kenapa Bagikan Promo Ini?</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-white rounded-xl p-3 border border-gray-100">
              <Rocket className="h-6 w-6 text-indigo-600 mb-1" />
              <h3 className="font-bold text-sm text-gray-900 mb-1">Bantu Seller Lain</h3>
              <p className="text-xs text-gray-600">Teman/seller yang belum tahu bisa pasang iklan GRATIS di marketplace SGM Store.</p>
            </div>
            <div className="bg-white rounded-xl p-3 border border-gray-100">
              <TrendingUp className="h-6 w-6 text-purple-600 mb-1" />
              <h3 className="font-bold text-sm text-gray-900 mb-1">Lebih Banyak Produk</h3>
              <p className="text-xs text-gray-600">Makin banyak iklan, makin banyak visitor, makin besar peluang produk Anda dilihat.</p>
            </div>
            <div className="bg-white rounded-xl p-3 border border-gray-100">
              <Zap className="h-6 w-6 text-yellow-600 mb-1" />
              <h3 className="font-bold text-sm text-gray-900 mb-1">Komunitas Berkembang</h3>
              <p className="text-xs text-gray-600">Bangun ekosistem seller Indonesia yang saling mendukung & promosi.</p>
            </div>
            <div className="bg-white rounded-xl p-3 border border-gray-100">
              <Crown className="h-6 w-6 text-orange-600 mb-1" />
              <h3 className="font-bold text-sm text-gray-900 mb-1">Premium Referral</h3>
              <p className="text-xs text-gray-600">Bawa seller baru → dapat prioritas highlight untuk iklan Anda.</p>
            </div>
          </div>
        </div>

        {/* === CTA === */}
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-6 text-center text-white">
          <h2 className="text-xl font-black mb-2">Belum Pasang Iklan Sendiri?</h2>
          <p className="text-white/80 mb-4 text-sm">Pasang iklan produk Anda GRATIS sekarang juga!</p>
          <a
            href="/ruangiklan"
            className="inline-flex items-center gap-2 bg-white text-indigo-900 font-black px-6 py-3 rounded-full hover:scale-105 transition-transform shadow-xl"
          >
            <Megaphone className="h-5 w-5" /> Pasang Iklan GRATIS <ChevronRight className="h-5 w-5" />
          </a>
        </div>
      </div>
    </div>
  )
}
