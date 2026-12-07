'use client'
import { useState } from 'react'
import {
  MessageCircle, Share2, Copy, Check, ExternalLink, Crown, Star,
  ShoppingBag, Store, ArrowRight, Sparkles, MapPin, Zap
} from 'lucide-react'
import { waIklanText } from '@/lib/wa-message'
import { sharePromoText } from '@/lib/share-text'
import { KndButton } from '@/components/shared/knd-button'

interface Item {
  id: string; slug: string
  namaProduk: string; kategori: string
  harga: number; hargaCoret: number | null; stok: number | null
  deskripsi: string; gambarUrl: string | null
  cpNama: string; cpToko: string | null; cpLokasi: string | null; cpWhatsapp: string
  linkProduk: string | null; linkShopee: string | null; linkTokopedia: string | null
  linkTiktok: string | null; linkLazada: string | null; linkBukalapak: string | null
  linkBlibli: string | null; cpEcommerce: string | null; cpSosmed: string | null
  isFeatured: boolean; isPremium: boolean
  floatingWaText: string | null; imageRotation: number; aiEnhanced: boolean
}

function formatRupiah(n: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n)
}

export default function PromoProdukClient({ item }: { item: Item }) {
  const [copied, setCopied] = useState<string | null>(null)
  const [shareCopied, setShareCopied] = useState(false)

  const productUrl = `https://smartglobalmandiri.com/ruangiklan/${item.slug}`
  const promoUrl = `https://smartglobalmandiri.com/ruangiklan/promo/${item.slug}`

  const discount = item.hargaCoret && item.hargaCoret > item.harga
    ? Math.round((1 - item.harga / item.hargaCoret) * 100) : 0

  const waText = waIklanText(item.namaProduk, item.slug, item.floatingWaText)
  const waLink = `https://wa.me/${item.cpWhatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(waText)}`

  const shareText = sharePromoText(item)

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(key)
      setTimeout(() => setCopied(null), 2000)
    } catch {}
  }

  const shareLinks = [
    { id: 'wa', label: 'WhatsApp', color: 'bg-green-500', url: `https://wa.me/?text=${encodeURIComponent(shareText)}` },
    { id: 'tg', label: 'Telegram', color: 'bg-sky-500', url: `https://t.me/share/url?url=${encodeURIComponent(promoUrl)}&text=${encodeURIComponent(shareText)}` },
    { id: 'fb', label: 'Facebook', color: 'bg-blue-600', url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(promoUrl)}&quote=${encodeURIComponent(item.namaProduk)}` },
    { id: 'x', label: 'X/Twitter', color: 'bg-gray-900', url: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}` },
  ]

  const marketplaces = [
    { name: 'Shopee', url: item.linkShopee, color: 'bg-orange-500' },
    { name: 'Tokopedia', url: item.linkTokopedia, color: 'bg-green-600' },
    { name: 'TikTok Shop', url: item.linkTiktok, color: 'bg-black' },
    { name: 'Lazada', url: item.linkLazada, color: 'bg-blue-500' },
    { name: 'Bukalapak', url: item.linkBukalapak, color: 'bg-red-600' },
    { name: 'Blibli', url: item.linkBlibli, color: 'bg-blue-700' },
  ].filter(m => m.url)

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-indigo-900 py-6 px-3">
      <div className="max-w-md mx-auto">
        {/* === POSTER CARD === */}
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
          {/* Poster image */}
          <div className="relative aspect-square bg-gradient-to-br from-gray-100 to-gray-200 overflow-hidden">
            {item.gambarUrl ? (
              // Gambar STATIS — mengikuti gaya halaman /produk/[slug] (tanpa animasi spin)
              <div className="w-full h-full flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.gambarUrl}
                  alt={item.namaProduk}
                  className="w-full h-full object-contain"
                  style={{ transform: `rotate(${item.imageRotation || 0}deg)` }}
                />
              </div>
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <ShoppingBag className="h-24 w-24 text-gray-300" />
              </div>
            )}

            {/* Badges */}
            <div className="absolute top-3 left-3 flex flex-col gap-1.5">
              {item.isPremium && (
                <span className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1 shadow-lg">
                  <Crown className="h-3 w-3" /> PREMIUM
                </span>
              )}
              {item.isFeatured && !item.isPremium && (
                <span className="bg-gradient-to-r from-pink-500 to-rose-500 text-white text-[10px] font-black px-2.5 py-1 rounded-full flex items-center gap-1 shadow-lg">
                  <Star className="h-3 w-3" /> FEATURED
                </span>
              )}
              {item.aiEnhanced && (
                <span className="bg-purple-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5 shadow-lg">
                  <Sparkles className="h-2.5 w-2.5" /> AI HD
                </span>
              )}
            </div>

            {/* Discount badge */}
            {discount > 0 && (
              <div className="absolute top-3 right-3 bg-red-500 text-white text-sm font-black px-3 py-1.5 rounded-full shadow-lg">
                -{discount}%
              </div>
            )}

            {/* Store name overlay */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3">
              <div className="flex items-center gap-1.5 text-white text-xs font-bold">
                <Store className="h-3.5 w-3.5" /> {item.cpToko || item.cpNama}
                {item.cpLokasi && (
                  <span className="flex items-center gap-0.5 opacity-80">
                    <MapPin className="h-3 w-3" /> {item.cpLokasi}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Poster content */}
          <div className="p-4 space-y-3">
            {/* Product name */}
            <h1 className="text-lg font-black text-gray-900 leading-tight">{item.namaProduk}</h1>

            {/* Price */}
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-red-600">{formatRupiah(item.harga)}</span>
              {item.hargaCoret && item.hargaCoret > item.harga && (
                <span className="text-sm text-gray-400 line-through">{formatRupiah(item.hargaCoret)}</span>
              )}
            </div>

            {/* Stok */}
            {item.stok !== null && (
              <div className={`text-xs font-bold ${item.stok > 0 ? 'text-green-600' : 'text-red-600'}`}>
                {item.stok > 0 ? `✅ Stok tersedia: ${item.stok}` : '❌ Stok habis'}
              </div>
            )}

            {/* Short description */}
            <p className="text-xs text-gray-600 line-clamp-3">{item.deskripsi}</p>

            {/* === MAIN CTA: WhatsApp === */}
            <a
              href={waLink}
              target="_blank"
              className="block w-full bg-green-500 hover:bg-green-600 text-white font-black py-3.5 rounded-xl text-center text-sm flex items-center justify-center gap-2 shadow-lg"
            >
              <MessageCircle className="h-5 w-5" /> Pesan via WhatsApp Sekarang
            </a>

            {/* === KND — Kartu Nama Digital penjual (data dari CP, tier Basic/Medium/VIP) === */}
            <KndButton href={`/knd/${item.slug}`} title="Lihat Kartu Nama Digital penjual" className="w-full" />

            {/* === MARKETPLACE BUTTONS === */}
            {marketplaces.length > 0 && (
              <div>
                <div className="text-[10px] font-bold text-gray-500 mb-1.5">🛒 Beli di Marketplace:</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {marketplaces.map(m => (
                    <a
                      key={m.name}
                      href={m.url!}
                      target="_blank"
                      className={`${m.color} text-white text-[11px] font-bold py-2 rounded-lg text-center hover:opacity-90 flex items-center justify-center gap-1`}
                    >
                      <ShoppingBag className="h-3 w-3" /> {m.name}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* === PRODUCT WEBSITE LINK === */}
            {(item.linkProduk || item.cpEcommerce) && (
              <a
                href={item.linkProduk || item.cpEcommerce!}
                target="_blank"
                className="block w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl text-center text-xs flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="h-4 w-4" /> Lihat Website Produk Lengkap
              </a>
            )}

            {/* === SOSmed seller === */}
            {item.cpSosmed && (
              <a href={item.cpSosmed} target="_blank" className="block w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-2 rounded-lg text-center text-[11px] flex items-center justify-center gap-1">
                <Store className="h-3.5 w-3.5" /> Ikuti Sosmed Seller
              </a>
            )}
          </div>
        </div>

        {/* === LINK PRODUK + COPY === */}
        <div className="bg-white/10 backdrop-blur border border-white/20 rounded-2xl p-3 mt-3 text-white">
          <div className="text-[10px] font-bold opacity-80 mb-1">🔗 Link Website Produk:</div>
          <div className="flex gap-2 mb-2">
            <input
              readOnly
              value={productUrl}
              className="flex-1 px-2 py-1.5 rounded-lg bg-white/10 border border-white/20 text-[11px] text-white font-mono"
            />
            <button
              onClick={() => handleCopy(productUrl, 'product')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold ${copied === 'product' ? 'bg-green-600' : 'bg-white text-gray-900'}`}
            >
              {copied === 'product' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>

          <div className="text-[10px] font-bold opacity-80 mb-1">🔗 Link Promo ini (share ke customer):</div>
          <div className="flex gap-2 mb-2">
            <input
              readOnly
              value={promoUrl}
              className="flex-1 px-2 py-1.5 rounded-lg bg-white/10 border border-white/20 text-[11px] text-white font-mono"
            />
            <button
              onClick={() => handleCopy(promoUrl, 'promo')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold ${copied === 'promo' ? 'bg-green-600' : 'bg-white text-gray-900'}`}
            >
              {copied === 'promo' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>

          {/* Share buttons */}
          <div className="grid grid-cols-4 gap-1.5 mt-2">
            {shareLinks.map(s => (
              <a
                key={s.id}
                href={s.url}
                target="_blank"
                className={`${s.color} hover:opacity-90 text-white text-[10px] font-bold py-2 rounded-lg text-center`}
              >
                {s.label}
              </a>
            ))}
          </div>

          {/* Copy full text */}
          <button
            onClick={() => handleCopy(shareText, 'text')}
            className={`w-full mt-2 py-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 ${shareCopied ? 'bg-green-600' : 'bg-white text-gray-900'}`}
          >
            {shareCopied ? <><Check className="h-4 w-4" /> Text tersalin! Paste di WA/IG</> : <><Copy className="h-4 w-4" /> Copy Text Promo + Link</>}
          </button>
        </div>

        {/* === CTA ke halaman detail === */}
        <a
          href={`/ruangiklan/${item.slug}`}
          className="block w-full bg-white text-indigo-900 font-black py-3 rounded-xl text-center text-sm mt-3 flex items-center justify-center gap-2 shadow-lg"
        >
          <Zap className="h-4 w-4" /> Lihat Halaman Produk Lengkap <ArrowRight className="h-4 w-4" />
        </a>

        {/* === Footer === */}
        <div className="text-center text-white/60 text-[10px] mt-4 pb-4">
          📢 Dipromosikan via <a href="/ruangiklan" className="text-yellow-300 font-bold hover:underline">Ruang Iklan SGM Store</a>
          <br />Pasang iklan produk Anda GRATIS juga!
        </div>
      </div>
    </div>
  )
}
