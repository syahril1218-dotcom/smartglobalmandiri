'use client'
import { useState, useEffect } from 'react'
import type { JSX } from 'react'
import {
  ShoppingCart, Eye, MousePointerClick, Share2, ChevronRight,
  Crown, Star, MapPin, MessageCircle, ShoppingBag, Store, ArrowLeft,
  Zap, Shield, Truck, Award, Video, Play, Image as ImageIcon
} from 'lucide-react'
import { waIklanText } from '@/lib/wa-message'
import { shareIklanText } from '@/lib/share-text'
import { MAX_VISIBLE_KEYWORDS } from '@/lib/seo-text'
import { KndButton } from '@/components/shared/knd-button'

interface Item {
  id: string; slug: string
  cpNama: string; cpToko: string | null; cpLokasi: string | null; cpWhatsapp: string
  cpEcommerce: string | null; cpSosmed: string | null
  namaProduk: string; kategori: string
  harga: number; hargaCoret: number | null; stok: number; priceLabel?: string | null
  deskripsi: string; gambarUrl: string | null; gambarTambahan: string[]
  linkProduk: string | null; linkShopee: string | null
  linkTokopedia: string | null; linkTiktok: string | null
  linkLazada: string | null; linkBukalapak: string | null; linkBlibli: string | null
  seoH1: string | null; seoH2: string | null; seoH3: string | null
  seoKeywordsList?: string | null
  seoKeywordsVisible?: boolean
  iklanHooked: string | null; floatingWaText: string | null
  closingIklan: string | null; backlinkSgm: boolean
  masterId?: string | null // Master-Slave: non-null = salinan dari master (badge 🔗)
  shareWaText: string | null
  isFeatured: boolean; isPremium: boolean
  viewCount: number; klikWaCount: number; shareCount: number
  createdAt: string
  // Premium-only
  videoUrl?: string | null
  customBacklinkText?: string | null
  customBacklinkUrl?: string | null
  aiEnhanced?: boolean
  imageRotation?: number
  imageAspect?: string
}

function formatRupiah(n: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n)
}

const KATEGORI_LABEL: Record<string, string> = {
  elektronik: 'Elektronik', fashion: 'Fashion', makanan: 'Makanan & Minuman',
  rumah: 'Rumah & Dapur', kecantikan: 'Kecantikan', lainnya: 'Lainnya',
}

// Convert YouTube/Vimeo URL ke embed URL
function getVideoEmbed(url: string): JSX.Element {
  try {
    const u = new URL(url)
    // YouTube
    if (u.hostname.includes('youtube.com') || u.hostname.includes('youtu.be')) {
      let videoId = ''
      if (u.hostname.includes('youtu.be')) videoId = u.pathname.slice(1)
      else if (u.searchParams.get('v')) videoId = u.searchParams.get('v')!
      else if (u.pathname.includes('/embed/')) videoId = u.pathname.split('/embed/')[1]
      else if (u.pathname.includes('/shorts/')) videoId = u.pathname.split('/shorts/')[1]
      if (videoId) {
        return <iframe src={`https://www.youtube.com/embed/${videoId}`} className="w-full h-full" allowFullScreen frameBorder={0} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" />
      }
    }
    // Vimeo
    if (u.hostname.includes('vimeo.com')) {
      const videoId = u.pathname.split('/').pop()
      if (videoId) return <iframe src={`https://player.vimeo.com/video/${videoId}`} className="w-full h-full" allowFullScreen frameBorder={0} />
    }
    // TikTok
    if (u.hostname.includes('tiktok.com')) {
      return <blockquote className="tiktok-embed w-full h-full flex items-center justify-center text-white text-sm" data-video-id={u.pathname.split('/').pop()}><a href={url} target="_blank">Lihat di TikTok</a></blockquote>
    }
    // Fallback: link biasa
    return (
      <a href={url} target="_blank" className="w-full h-full flex items-center justify-center text-white bg-gradient-to-br from-purple-600 to-pink-600">
        <div className="text-center"><Play className="h-12 w-12 mx-auto mb-2" /><div className="text-sm font-bold">Tonton Video</div></div>
      </a>
    )
  } catch {
    return <div className="w-full h-full flex items-center justify-center text-white">URL video tidak valid</div>
  }
}

export default function IklanDetailClient({ item }: { item: Item }) {
  const [activeImg, setActiveImg] = useState(0)
  const [showFloating, setShowFloating] = useState(true)
  const [copied, setCopied] = useState(false)

  const allImages = [item.gambarUrl, ...item.gambarTambahan].filter(Boolean) as string[]
  const discount = item.hargaCoret && item.hargaCoret > item.harga
    ? Math.round((1 - item.harga / item.hargaCoret) * 100) : 0

  const floatingText = waIklanText(item.namaProduk, item.slug, item.floatingWaText)
  const waLink = `https://wa.me/${item.cpWhatsapp}?text=${encodeURIComponent(floatingText)}`

  const shareText = item.shareWaText
    ? (item.shareWaText.includes('http') ? item.shareWaText : `${item.shareWaText}\n\n🔗 Lihat gambar & detail lengkap:\nhttps://smartglobalmandiri.com/ruangiklan/${item.slug}`)
    : shareIklanText(item)

  const trackAction = async (action: string) => {
    try {
      await fetch(`/api/ruangiklan/${item.slug}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })
    } catch {}
  }

  const handleKlikWa = () => trackAction('klikWa')
  const handleKlikProduk = () => trackAction('klikProduk')

  const handleShareWA = async () => {
    trackAction('share')
    const shareUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`
    window.open(shareUrl, '_blank')
  }

  const handleShareNative = async () => {
    trackAction('share')
    if (navigator.share) {
      try {
        await navigator.share({
          title: item.seoH1 || item.namaProduk,
          text: shareText,
          url: `https://smartglobalmandiri.com/ruangiklan/${item.slug}`,
        })
      } catch {}
    } else {
      try {
        await navigator.clipboard.writeText(`${shareText}\n\nhttps://smartglobalmandiri.com/ruangiklan/${item.slug}`)
        setCopied(true)
        setTimeout(() => setCopied(false), 2500)
      } catch {}
    }
  }

  // Hide floating button when scroll past closing
  useEffect(() => {
    const onScroll = () => {
      setShowFloating(window.scrollY < document.body.scrollHeight - 800)
    }
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Breadcrumb */}
      <div className="bg-white border-b">
        <div className="max-w-5xl mx-auto px-4 py-2 text-xs text-gray-500 flex items-center gap-1 overflow-x-auto">
          <a href="/" className="hover:text-indigo-600 whitespace-nowrap">Home</a>
          <ChevronRight className="h-3 w-3" />
          <a href="/ruangiklan" className="hover:text-indigo-600 whitespace-nowrap">Ruang Iklan</a>
          <ChevronRight className="h-3 w-3" />
          <span className="text-gray-700 whitespace-nowrap">{KATEGORI_LABEL[item.kategori] || item.kategori}</span>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6">
        <a href="/ruangiklan" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-indigo-600 mb-4">
          <ArrowLeft className="h-4 w-4" /> Kembali ke Gallery
        </a>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* === LEFT: Gallery === */}
          <div className="space-y-3">
            <div className="aspect-square bg-white rounded-2xl border border-gray-200 overflow-hidden relative">
              {allImages[activeImg] ? (
                // Gambar STATIS — mengikuti gaya halaman /produk/[slug] (tanpa animasi spin)
                <div className="w-full h-full flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={allImages[activeImg]} alt={item.namaProduk} className="w-full h-full object-contain" style={{ transform: `rotate(${item.imageRotation || 0}deg)` }} />
                </div>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-300">
                  <ShoppingBag className="h-24 w-24" />
                </div>
              )}
              {item.isPremium && (
                <span className="absolute top-3 left-3 bg-gradient-to-r from-yellow-500 to-orange-500 text-white text-xs font-black px-3 py-1 rounded-full flex items-center gap-1 shadow-lg">
                  <Crown className="h-4 w-4" /> PREMIUM
                </span>
              )}
              {item.aiEnhanced && (
                <span className={`absolute ${item.isPremium ? 'top-12 left-3' : 'top-3 left-3'} bg-purple-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow-lg`}>
                  ✨ AI HD
                </span>
              )}
              {discount > 0 && (
                <span className="absolute top-3 right-3 bg-red-500 text-white text-xs font-black px-3 py-1 rounded-full shadow-lg">
                  -{discount}%
                </span>
              )}
            </div>
            {allImages.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {allImages.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImg(i)}
                    className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 ${
                      activeImg === i ? 'border-indigo-500' : 'border-gray-200'
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img} alt="" className="w-full h-full object-contain" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* === RIGHT: Info Produk === */}
          <div className="space-y-4">
            <div>
              <div className="text-xs text-gray-500 mb-1">{KATEGORI_LABEL[item.kategori] || item.kategori}</div>
              {/* H1 SEO */}
              <h1 className="text-2xl sm:text-3xl font-black text-gray-900 leading-tight">
                {item.seoH1 || item.namaProduk}
              </h1>
              {item.masterId && (
                <div className="mt-1.5">
                  <span className="inline-flex items-center gap-1 text-[10px] font-black text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-full" title="Produk ini tersambung ke produk master di website lain — data sama, SEO unik per website">
                    🔗 Terhubung Jaringan SGM
                  </span>
                </div>
              )}
              <div className="flex items-center gap-2 mt-2 text-sm text-gray-600">
                <Store className="h-4 w-4" />
                <span className="font-semibold">{item.cpToko || item.cpNama}</span>
                {item.cpLokasi && (
                  <>
                    <span className="text-gray-300">·</span>
                    <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {item.cpLokasi}</span>
                  </>
                )}
              </div>
            </div>

            {/* Harga */}
            <div className="bg-white rounded-2xl p-4 border border-gray-200">
              <div className="flex items-baseline gap-3 flex-wrap">
                {item.priceLabel || item.harga === 0 ? (
                  <span className="text-3xl font-black text-orange-500">📞 {item.priceLabel || 'Call for Price'}</span>
                ) : (
                  <span className="text-3xl font-black text-indigo-600">{formatRupiah(item.harga)}</span>
                )}
                {item.hargaCoret && item.hargaCoret > item.harga && (
                  <span className="text-lg text-gray-400 line-through">{formatRupiah(item.hargaCoret)}</span>
                )}
                {discount > 0 && (
                  <span className="bg-red-100 text-red-700 text-xs font-bold px-2 py-0.5 rounded-full">HEMAT {discount}%</span>
                )}
              </div>
              <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                <span>Stok: <strong className="text-gray-900">{item.stok}</strong></span>
                <span>·</span>
                <span className="flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {item.viewCount} views</span>
              </div>
            </div>

            {/* CTA WA Utama */}
            <a
              href={waLink}
              target="_blank"
              onClick={handleKlikWa}
              className="block bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-black py-4 rounded-2xl text-center shadow-lg transition-colors"
            >
              <MessageCircle className="h-5 w-5 inline mr-2" />
              Chat via WhatsApp Sekarang
            </a>

            {/* Poster Promo — share CTA utama (fitur unik visual marketing) */}
            <a
              href={`/ruangiklan/promo/${item.slug}`}
              target="_blank"
              className="block w-full bg-gradient-to-r from-pink-500 to-rose-500 text-white font-black py-3.5 rounded-2xl text-sm hover:opacity-90 flex items-center justify-center gap-2 shadow-lg"
            >
              <ImageIcon className="h-5 w-5" /> Dapatkan Poster Promo Produk
              <span className="text-[10px] font-normal bg-white/25 px-1.5 py-0.5 rounded-full">Shareable</span>
            </a>

            {/* Share ke WA — share sekunder (quick share produk+link ke kontak WA) */}
            <button
              onClick={handleShareWA}
              className="w-full bg-green-50 border-2 border-green-200 text-green-700 font-bold py-2.5 rounded-xl text-sm hover:bg-green-100 flex items-center justify-center gap-1.5"
            >
              <Share2 className="h-4 w-4" /> Share Produk Ini ke WhatsApp
            </button>

            {/* Salin Link — tersier (native share di mobile / copy link di desktop) */}
            <button
              onClick={handleShareNative}
              className="w-full text-gray-500 hover:text-indigo-600 text-xs font-medium py-1.5 flex items-center justify-center gap-1.5 transition-colors"
            >
              {copied ? '✓ Link tersalin!' : <>📋 Salin / Share Link produk ini</>}
            </button>

            {/* KND — Kartu Nama Digital penjual (data dari CP, tier Basic/Medium/VIP) */}
            <KndButton href={`/knd/${item.slug}`} title="Lihat Kartu Nama Digital penjual" className="w-full" />

            {/* Link Marketplace */}
            {(item.linkShopee || item.linkTokopedia || item.linkTiktok || item.linkLazada || item.linkBukalapak || item.linkBlibli || item.linkProduk || item.cpEcommerce) && (
              <div className="bg-white rounded-2xl p-4 border border-gray-200">
                <div className="text-sm font-bold text-gray-900 mb-2 flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4" /> Beli di Marketplace
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {item.linkShopee && <MarketplaceBtn href={item.linkShopee} onClick={handleKlikProduk} color="bg-orange-500" label="Shopee" />}
                  {item.linkTokopedia && <MarketplaceBtn href={item.linkTokopedia} onClick={handleKlikProduk} color="bg-green-600" label="Tokopedia" />}
                  {item.linkTiktok && <MarketplaceBtn href={item.linkTiktok} onClick={handleKlikProduk} color="bg-black" label="TikTok Shop" />}
                  {item.linkLazada && <MarketplaceBtn href={item.linkLazada} onClick={handleKlikProduk} color="bg-blue-600" label="Lazada" />}
                  {item.linkBukalapak && <MarketplaceBtn href={item.linkBukalapak} onClick={handleKlikProduk} color="bg-red-600" label="Bukalapak" />}
                  {item.linkBlibli && <MarketplaceBtn href={item.linkBlibli} onClick={handleKlikProduk} color="bg-blue-500" label="Blibli" />}
                  {item.linkProduk && <MarketplaceBtn href={item.linkProduk} onClick={handleKlikProduk} color="bg-gray-700" label="Website" />}
                  {item.cpEcommerce && !item.linkProduk && <MarketplaceBtn href={item.cpEcommerce} onClick={handleKlikProduk} color="bg-gray-700" label="Toko Online" />}
                </div>
              </div>
            )}

            {/* Sosmed seller */}
            {item.cpSosmed && (
              <a
                href={item.cpSosmed}
                target="_blank"
                className="block bg-pink-50 border border-pink-200 text-pink-700 text-sm font-bold py-2.5 rounded-xl text-center hover:bg-pink-100"
              >
                📱 Ikuti Sosmed Seller
              </a>
            )}
          </div>
        </div>

        {/* === H2 SEO + Deskripsi Produk === */}
        <div className="mt-8 bg-white rounded-2xl p-5 border border-gray-200">
          {item.seoH2 && <h2 className="text-xl font-black text-gray-900 mb-3">{item.seoH2}</h2>}
          {!item.seoH2 && <h2 className="text-xl font-black text-gray-900 mb-3">Deskripsi Produk</h2>}
          <div className="prose prose-sm max-w-none text-gray-700 whitespace-pre-wrap">
            {item.deskripsi}
          </div>
        </div>

        {/* === Iklan Hooked (admin edit) === */}
        {item.iklanHooked && (
          <div className="mt-6 bg-gradient-to-br from-yellow-50 via-orange-50 to-red-50 rounded-2xl p-5 border-2 border-orange-200">
            <div className="text-xs font-black text-orange-600 mb-2 flex items-center gap-1">
              <Zap className="h-4 w-4" /> PROMO SPESIAL
            </div>
            <div className="text-gray-800 whitespace-pre-wrap text-sm font-medium">
              {item.iklanHooked}
            </div>
          </div>
        )}

        {/* === H3 SEO + Trust badges === */}
        {item.seoH3 && (
          <h3 className="text-lg font-bold text-gray-900 mt-6 mb-3">{item.seoH3}</h3>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
          <TrustBadge icon={Shield} title="Aman" desc="Transaksi aman" />
          <TrustBadge icon={Truck} title="Cepat" desc="Respon cepat" />
          <TrustBadge icon={Award} title="Trusted" desc="Seller verified" />
          <TrustBadge icon={Star} title="Rating" desc="4.8/5 rata-rata" />
        </div>

        {/* === Closing Iklan === */}
        {item.closingIklan && (
          <div className="mt-6 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-6 text-white text-center">
            <div className="text-lg font-black mb-2">{item.closingIklan.split('\n')[0]}</div>
            <div className="text-sm text-white/90 whitespace-pre-wrap">
              {item.closingIklan.split('\n').slice(1).join('\n')}
            </div>
            <a
              href={waLink}
              target="_blank"
              onClick={handleKlikWa}
              className="inline-flex items-center gap-2 bg-white text-indigo-900 font-black px-6 py-2.5 rounded-full mt-4 hover:scale-105 transition-transform"
            >
              <MessageCircle className="h-5 w-5" /> Pesan Sekarang
            </a>
          </div>
        )}

        {/* === Keywords Terkait (SEO hide/unhide) === */}
        {item.seoKeywordsVisible && item.seoKeywordsList && (
          <div className="border-t p-4 sm:p-6 bg-gray-50">
            <h2 className="font-bold text-base text-gray-900 mb-3">Keywords Terkait</h2>
            <div className="flex flex-wrap gap-1.5">
              {/* Maks 24 keyword: daftar 5000 keyword = keyword stuffing menurut Google */}
              {item.seoKeywordsList.split(',').map(k => k.trim()).filter(Boolean).slice(0, MAX_VISIBLE_KEYWORDS).map((kw, i) => (
                <span key={i} className="text-[11px] text-gray-600 bg-white border border-gray-200 px-2 py-0.5 rounded">{kw}</span>
              ))}
            </div>
          </div>
        )}

        {/* === Video Produk (Premium only) === */}
        {item.isPremium && item.videoUrl && (
          <div className="mt-6 bg-white rounded-2xl p-4 border border-gray-200">
            <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
              <Video className="h-5 w-5 text-purple-600" /> Video Produk
              <span className="text-[10px] bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                <Crown className="h-3 w-3" /> PREMIUM
              </span>
            </h3>
            <div className="aspect-video bg-black rounded-xl overflow-hidden">
              {getVideoEmbed(item.videoUrl)}
            </div>
          </div>
        )}

        {/* === Backlink (SGM atau Custom Premium) === */}
        {(item.backlinkSgm || (item.isPremium && item.customBacklinkUrl)) && (
          <div className="mt-6 text-center text-xs text-gray-500 border-t border-gray-200 pt-4">
            {item.isPremium && item.customBacklinkUrl ? (
              <>
                {item.customBacklinkText || 'Dipasarkan oleh'}{' '}
                <a href={item.customBacklinkUrl} target="_blank" className="text-indigo-600 font-bold hover:underline">
                  {new URL(item.customBacklinkUrl).hostname.replace('www.', '')}
                </a>
              </>
            ) : (
              <>
                Iklan ini dipublikasikan via{' '}
                <a href="https://smartglobalmandiri.com" className="text-indigo-600 font-bold hover:underline">
                  Ruang Iklan SGM Store
                </a>{' '}
                ·{' '}
                <a href="/ruangiklan" className="text-indigo-600 hover:underline">Pasang iklan GRATIS juga →</a>
              </>
            )}
          </div>
        )}
      </div>

      {/* === FLOATING WHATSAPP BUTTON === */}
      {showFloating && (
        <a
          href={waLink}
          target="_blank"
          onClick={handleKlikWa}
          className="fixed bottom-5 right-5 z-40 bg-green-500 hover:bg-green-600 text-white rounded-full shadow-2xl flex items-center gap-2 px-4 py-3 transition-all hover:scale-105 animate-pulse"
        >
          <MessageCircle className="h-6 w-6" />
          <span className="font-bold text-sm hidden sm:inline">Chat Sekarang</span>
        </a>
      )}
    </div>
  )
}

function MarketplaceBtn({ href, onClick, color, label }: { href: string; onClick: () => void; color: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      onClick={onClick}
      className={`${color} text-white text-xs font-bold py-2.5 rounded-xl text-center hover:opacity-90 transition-opacity`}
    >
      {label}
    </a>
  )
}

function TrustBadge({ icon: Icon, title, desc }: { icon: any; title: string; desc: string }) {
  return (
    <div className="bg-white rounded-xl p-3 border border-gray-100 text-center">
      <Icon className="h-5 w-5 mx-auto text-indigo-600 mb-1" />
      <div className="text-xs font-bold text-gray-900">{title}</div>
      <div className="text-[10px] text-gray-500">{desc}</div>
    </div>
  )
}
