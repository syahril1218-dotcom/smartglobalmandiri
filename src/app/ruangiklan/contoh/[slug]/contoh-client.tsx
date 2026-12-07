'use client'
import {
  ArrowLeft, MapPin, Store, Crown, Star, Tag, Shield, Truck, Award,
  CheckCircle2, Megaphone, MessageCircle, Package, ArrowRight,
} from 'lucide-react'
import type { DummyProduct } from '../../dummy-products'
import { ShareLinks } from '@/components/share-links'
import { waIklanContohText } from '@/lib/wa-message'
import { shareContohText } from '@/lib/share-text'

function formatRupiah(n: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n)
}

const WA = '6282122154618'

export default function ContohDetailClient({
  product, related, catLabel,
}: {
  product: DummyProduct
  related: DummyProduct[]
  catLabel: string
}) {
  const disc = product.originalPrice && product.originalPrice > product.price
    ? Math.round((1 - product.price / product.originalPrice) * 100) : 0

  const shareUrl = `https://smartglobalmandiri.com/ruangiklan/contoh/${product.slug}`
  const shareText = shareContohText(product)
  const waText = waIklanContohText(product.name, product.slug)
  const waLink = `https://wa.me/${WA}?text=${encodeURIComponent(waText)}`

  const description = `${product.name} adalah produk contoh kategori ${catLabel} di Ruang Iklan SGM Store, ditawarkan oleh ${product.toko} dari ${product.lokasi}. Produk ini hadir sebagai ilustrasi jenis produk yang bisa Anda pasang di marketplace kami. Harga tertera ${formatRupiah(product.price)}${disc > 0 ? ` (diskon ${disc}% dari harga normal ${formatRupiah(product.originalPrice!)})` : ''}. Untuk pemesanan atau pertanyaan, hubungi langsung via WhatsApp. Ingin produk Anda tampil di sini? Pasang iklan gratis sekarang — gratis, featured, atau premium.`

  return (
    <div className="min-h-screen bg-gray-50">
      {/* HEADER */}
      <header className="sticky top-0 z-30 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-2 flex items-center justify-between gap-3">
          <a href="/ruangiklan" className="flex items-center gap-2 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center text-white font-black text-sm">R</div>
            <div className="min-w-0">
              <div className="font-black text-gray-900 text-sm leading-tight truncate">Ruang Iklan</div>
              <div className="text-[10px] text-gray-500 leading-tight">SGM Store Marketplace</div>
            </div>
          </a>
          <a href="/ruangiklan/pasang-iklan" className="inline-flex items-center gap-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-bold px-3 py-2 rounded-full hover:scale-105 transition-transform shadow">
            <Megaphone className="h-4 w-4" /> Pasang Iklan
          </a>
        </div>
      </header>

      {/* BREADCRUMB */}
      <div className="max-w-6xl mx-auto px-4 py-3">
        <a href="/ruangiklan" className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-indigo-600">
          <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Ruang Iklan
        </a>
      </div>

      {/* MAIN */}
      <main className="max-w-5xl mx-auto px-4 pb-10">
        <div className="grid md:grid-cols-2 gap-6 bg-white rounded-2xl border border-gray-200 shadow-sm p-4 sm:p-6">
          {/* IMAGE */}
          <div className="relative">
            <div className="relative aspect-square bg-gray-50 rounded-xl overflow-hidden flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={product.imageUrl}
                alt={product.name}
                className="h-full w-full object-contain"
                onError={(e) => { ;(e.target as HTMLImageElement).src = `https://placehold.co/400x400/ee4d2d/white?text=${encodeURIComponent(product.name.slice(0, 20))}` }}
              />
              {disc > 0 && (
                <div className="absolute top-0 left-0 bg-brand text-white text-sm font-bold px-2 py-1 rounded-br-lg">-{disc}%</div>
              )}
              {product.isFeatured && (
                <div className="absolute top-0 right-0 bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-1 rounded-bl-lg flex items-center gap-0.5">
                  <Star className="h-3 w-3 fill-yellow-900" /> FEATURED
                </div>
              )}
            </div>
            <span className="absolute bottom-2 left-2 text-[10px] font-bold px-2 py-0.5 rounded bg-gray-700 text-white">CONTOH</span>
          </div>

          {/* INFO */}
          <div className="flex flex-col">
            <div className="text-xs text-indigo-600 font-bold mb-1">{catLabel}</div>
            <h1 className="text-xl sm:text-2xl font-black text-gray-900 leading-tight mb-2">{product.name}</h1>
            <div className="flex items-center gap-1.5 text-xs text-gray-600 mb-3">
              <Store className="h-3.5 w-3.5" /> {product.toko}
              <span className="text-gray-300">·</span>
              <MapPin className="h-3.5 w-3.5" /> {product.lokasi}
            </div>

            <div className="flex items-baseline gap-2 mb-4">
              <span className="text-2xl sm:text-3xl font-black text-brand">{formatRupiah(product.price)}</span>
              {disc > 0 && <span className="text-gray-400 text-sm line-through">{formatRupiah(product.originalPrice!)}</span>}
            </div>

            {/* Trust badges */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              {[
                { i: Shield, t: 'Aman' },
                { i: Truck, t: 'Kirim Cepat' },
                { i: Award, t: 'Berkualitas' },
              ].map((b, i) => (
                <div key={i} className="flex flex-col items-center gap-1 bg-gray-50 rounded-lg py-2 text-[10px] font-semibold text-gray-600">
                  <b.i className="h-4 w-4 text-indigo-600" /> {b.t}
                </div>
              ))}
            </div>

            {/* CTA */}
            <div className="flex flex-col sm:flex-row gap-2 mb-4">
              <a href={waLink} target="_blank" rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 bg-green-500 text-white font-bold px-4 py-3 rounded-xl hover:bg-green-600 transition-colors text-sm">
                <MessageCircle className="h-5 w-5" /> Tanya via WhatsApp
              </a>
              <a href="/ruangiklan/pasang-iklan"
                className="flex-1 inline-flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold px-4 py-3 rounded-xl hover:scale-[1.02] transition-transform text-sm">
                <Megaphone className="h-5 w-5" /> Pasang Iklan Gratis
              </a>
            </div>

            {/* SHARE */}
            <div className="border-t border-gray-100 pt-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-gray-600">Bagikan produk ini:</span>
                <ShareLinks url={shareUrl} text={shareText} size="sm" />
              </div>
            </div>
          </div>
        </div>

        {/* DESCRIPTION */}
        <section className="mt-6 bg-white rounded-2xl border border-gray-200 shadow-sm p-4 sm:p-6">
          <h2 className="text-lg font-black text-gray-900 mb-2">Deskripsi Produk</h2>
          <p className="text-sm text-gray-700 leading-relaxed">{description}</p>

          {/* SPECS */}
          <h3 className="text-sm font-bold text-gray-900 mt-5 mb-2">Spesifikasi</h3>
          <div className="grid sm:grid-cols-2 gap-2">
            {[
              { l: 'Nama Produk', v: product.name },
              { l: 'Kategori', v: catLabel },
              { l: 'Toko / Seller', v: product.toko },
              { l: 'Lokasi', v: product.lokasi },
              { l: 'Harga', v: formatRupiah(product.price) },
              { l: 'Kondisi', v: 'Baru' },
            ].map((s, i) => (
              <div key={i} className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2 text-xs">
                <span className="text-gray-500">{s.l}</span>
                <span className="font-semibold text-gray-800 text-right truncate ml-2">{s.v}</span>
              </div>
            ))}
          </div>

          {/* Contoh notice */}
          <div className="mt-5 flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800">
            <CheckCircle2 className="h-4 w-4 flex-shrink-0 mt-0.5" />
            <span>Ini adalah <strong>produk contoh</strong> di Ruang Iklan SGM Store, ditampilkan sebagai ilustrasi jenis produk yang bisa Anda pasang. Produk Anda bisa tampil di sini — pasang iklan gratis sekarang di <a href="/ruangiklan/pasang-iklan" className="font-bold underline">halaman Pasang Iklan</a>.</span>
          </div>
        </section>

        {/* RELATED */}
        {related.length > 0 && (
          <section className="mt-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-black text-gray-900">Produk Terkait</h2>
              <a href="/ruangiklan" className="text-xs text-indigo-600 font-bold inline-flex items-center gap-1">
                Lihat semua <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 sm:gap-3">
              {related.map(r => {
                const rd = r.originalPrice && r.originalPrice > r.price ? Math.round((1 - r.price / r.originalPrice) * 100) : 0
                return (
                  <a key={r.id} href={`/ruangiklan/contoh/${r.slug}`}
                    className="group relative flex flex-col overflow-hidden rounded-lg bg-white border border-gray-200 transition-all duration-300 hover:border-brand hover:shadow-lg">
                    <div className="relative overflow-hidden bg-gray-50" style={{ height: '110px' }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={r.imageUrl} alt={r.name} loading="lazy" className="h-full w-full object-contain" />
                      {rd > 0 && <div className="absolute top-0 left-0 bg-brand text-white text-[10px] font-bold px-1 py-0.5 rounded-br">-{rd}%</div>}
                    </div>
                    <div className="p-1.5">
                      <div className="text-[10px] text-gray-500 truncate">{r.toko}</div>
                      <h3 className="text-[11px] text-gray-700 line-clamp-2 leading-tight min-h-[1.6rem]">{r.name}</h3>
                      <div className="text-brand text-xs font-bold mt-0.5">{formatRupiah(r.price)}</div>
                    </div>
                  </a>
                )
              })}
            </div>
          </section>
        )}
      </main>

      <footer className="bg-gray-900 text-gray-400 py-6 text-center text-xs">
        <div className="max-w-6xl mx-auto px-4">
          <p className="mb-1">Ruang Iklan SGM Store · PT. Smart Global Mandiri</p>
          <p><a href="/ruangiklan" className="text-indigo-400 hover:underline">Ruang Iklan</a> · <a href="/ruangiklan/pasang-iklan" className="text-indigo-400 hover:underline">Pasang Iklan Gratis</a> · <a href="/" className="text-indigo-400 hover:underline">Beranda</a></p>
        </div>
      </footer>
    </div>
  )
}
