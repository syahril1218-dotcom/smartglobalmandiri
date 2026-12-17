'use client'

import { useEffect, useState } from 'react'
import { Phone, Mail, MapPin, MessageCircle, Send, Facebook, Instagram, Youtube } from 'lucide-react'
import { Logo } from '@/components/shared/logo'

interface FooterFeature {
  id: string
  title: string
  description: string | null
  icon: string | null
  bgColor: string | null
  order: number
}

export function Footer() {
  const [features, setFeatures] = useState<FooterFeature[]>([
    { id: '1', title: 'Gratis Ongkir', description: 'Min. belanja Rp 500rb', icon: '🚚', bgColor: '#10b981', order: 1 },
    { id: '2', title: '100% Original', description: 'Produk terjamin asli', icon: '✅', bgColor: '#3b82f6', order: 2 },
    { id: '3', title: 'Pembayaran Aman', description: 'Banyak metode', icon: '💳', bgColor: '#8b5cf6', order: 3 },
    { id: '4', title: '7 Hari Retur', description: 'Garansi kepuasan', icon: '🔄', bgColor: '#f59e0b', order: 4 },
  ])

  useEffect(() => {
    fetch('/api/footer').then(r => r.json()).then(d => {
      if (d.items && d.items.length > 0) setFeatures(d.items)
    }).catch(() => {})
  }, [])

  return (
    <footer className="mt-12 bg-gray-900 text-gray-300">
      {/* Top features strip - DYNAMIC from DB */}
      <div className="bg-gray-800 border-b border-gray-700">
        <div className="container mx-auto px-4 py-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          {features.map(f => (
            <div key={f.id} className="flex flex-col items-center gap-1">
              <div className="text-2xl" style={{ color: f.bgColor || undefined }}>{f.icon || '⭐'}</div>
              <div className="text-xs font-semibold">{f.title}</div>
              <div className="text-[10px] opacity-70">{f.description}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Main footer */}
      <div className="container mx-auto px-4 py-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {/* About */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Logo size={40} />
            <div>
              <div className="font-bold text-white text-lg">
                <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 bg-clip-text text-transparent">SGM</span>
              </div>
              <div className="text-[9px] text-gray-400 tracking-wider uppercase">PT. Smart Global Mandiri</div>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-gray-400">
            PT. Smart Global Mandiri (SGM) - Penyedia Telepon, PBX iPECS Ericsson & Sangoma, CCTV, Intercom, Video Intercom, Smarthome, Smart Door Lock, Nursecall, Elevator, Audio/Video Apartment System, Ina Cookies, Rendang Padang, Fashion Muslim, Property, serta segala solusi untuk kebutuhan Anda.
          </p>
        </div>

        {/* Contact */}
        <div>
          <h4 className="font-bold text-white mb-3 text-sm uppercase tracking-wider">Kontak Kami</h4>
          <ul className="space-y-2 text-xs">
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-brand" />
              <a href="tel:082122154618" className="hover:text-white">0821-2215-4618</a>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-cyan-400" />
              <a href="mailto:admin@smartglobalmandiri.com" className="hover:text-white">admin@smartglobalmandiri.com</a>
            </li>
            <li className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-green-500" />
              <a href="https://wa.me/6282122154618" target="_blank" rel="noopener noreferrer" className="hover:text-white">
                Chat WhatsApp 24/7
              </a>
              <div className="text-[10px] text-gray-500 mt-0.5">PT. Smart Global Mandiri</div>
            </li>
            <li className="flex items-start gap-2">
              <MapPin className="h-4 w-4 text-brand flex-shrink-0 mt-0.5" />
              <span>Jakarta, Indonesia · Pengiriman se-Indonesia</span>
            </li>
          </ul>
        </div>

        {/* Quick links */}
        <div>
          <h4 className="font-bold text-white mb-3 text-sm uppercase tracking-wider">Layanan</h4>
          <ul className="space-y-2 text-xs">
            <li><a href="/" className="hover:text-white">Semua Produk</a></li>
            <li><a href="/ruangiklan" className="hover:text-white font-semibold text-yellow-300">📢 Ruang Iklan (Pasang GRATIS)</a></li>
            <li><a href="/ruangiklan/promo" className="hover:text-white font-semibold text-pink-300">📣 Bagikan Promo Ruang Iklan</a></li>
            <li><a href="/cariruang" className="hover:text-white font-semibold text-teal-300">🏠 CariRuang (Sewa/Jual Properti)</a></li>
            <li><a href="/otohub" className="hover:text-white font-semibold text-amber-300">🚗 OtoHub (Mobil & Motor)</a></li>
            <li><a href="/digital-card" className="hover:text-white">Kartu Nama Digital</a></li>
            <li><a href="https://wa.me/6282122154618?text=Info%20Kerjasama" className="hover:text-white">Kerjasama / Reseller</a></li>
            <li><a href="https://wa.me/6282122154618?text=Info%20Grosir" className="hover:text-white">Harga Grosir</a></li>
            <li><a href="https://wa.me/6282122154618?text=Info%20Pengiriman" className="hover:text-white">Info Pengiriman</a></li>
            <li><a href="https://wa.me/6282122154618?text=Info%20Garansi" className="hover:text-white">Garansi & Retur</a></li>
          </ul>
        </div>

        {/* Social */}
        <div>
          <h4 className="font-bold text-white mb-3 text-sm uppercase tracking-wider">Ikuti Kami</h4>
          <div className="flex gap-2 mb-4">
            <a href="https://wa.me/6282122154618" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="h-9 w-9 rounded-full bg-green-500 hover:bg-green-600 flex items-center justify-center text-white">
              <MessageCircle className="h-5 w-5" />
            </a>
            <a href="#" aria-label="Facebook" className="h-9 w-9 rounded-full bg-blue-600 hover:bg-blue-700 flex items-center justify-center text-white">
              <Facebook className="h-5 w-5" />
            </a>
            <a href="#" aria-label="Instagram" className="h-9 w-9 rounded-full bg-gradient-to-br from-purple-600 via-pink-500 to-yellow-400 hover:opacity-90 flex items-center justify-center text-white">
              <Instagram className="h-5 w-5" />
            </a>
            <a href="#" aria-label="Telegram" className="h-9 w-9 rounded-full bg-sky-500 hover:bg-sky-600 flex items-center justify-center text-white">
              <Send className="h-5 w-5" />
            </a>
            <a href="#" aria-label="YouTube" className="h-9 w-9 rounded-full bg-red-600 hover:bg-red-700 flex items-center justify-center text-white">
              <Youtube className="h-5 w-5" />
            </a>
          </div>

          {/* Newsletter */}
          <div className="bg-gray-800 rounded-lg p-3">
            <p className="text-xs font-semibold mb-2">📧 Berlangganan promo:</p>
            <form className="flex gap-1" onSubmit={async (e) => {
              e.preventDefault()
              const input = (e.target as HTMLFormElement).querySelector('input') as HTMLInputElement
              const email = input.value.trim()
              if (!email) return
              try {
                const res = await fetch('/api/subscribers', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ email }),
                })
                const data = await res.json()
                if (data.ok) {
                  input.value = ''
                  alert('✅ Berhasil! Kami akan kirim promo terbaru ke email Anda.')
                } else {
                  alert('❌ ' + (data.error || 'Gagal subscribe'))
                }
              } catch {
                alert('❌ Gagal subscribe. Coba lagi nanti.')
              }
            }}>
              <input
                type="email"
                required
                placeholder="Email Anda"
                className="flex-1 bg-gray-700 text-white text-xs px-2 py-1.5 rounded focus:outline-none focus:ring-1 focus:ring-brand"
              />
              <button type="submit" className="bg-brand hover:bg-brand-dark text-white px-3 py-1.5 rounded text-xs font-bold">
                OK
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div className="bg-gray-950 border-t border-gray-800 py-3">
        <div className="container mx-auto px-4 text-center text-xs text-gray-500">
          © {new Date().getFullYear()} PT. Smart Global Mandiri (SGM) · All rights reserved
          <span className="hidden sm:inline"> · Powered by Next.js + AI</span>
        </div>
      </div>
    </footer>
  )
}
