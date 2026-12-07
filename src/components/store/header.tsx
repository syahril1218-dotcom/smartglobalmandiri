'use client'

import { useState, useEffect, useRef } from 'react'
import { Search, ShoppingCart, Menu, X, Heart, Bell, User, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Logo } from '@/components/shared/logo'

interface HeaderProps {
  onSearch: (q: string) => void
  onCategoryClick: (catId: number | 'all') => void
  categories: Array<{ id: number; name: string; slug: string }>
  selectedCategory: number | 'all'
  searchQuery: string
  onAdminClick: () => void
  cartCount: number
}

export function Header({
  onSearch, onCategoryClick, categories, selectedCategory, searchQuery, onAdminClick, cartCount
}: HeaderProps) {
  const [showCatMenu, setShowCatMenu] = useState(false)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [search, setSearch] = useState(searchQuery)
  const [contact, setContact] = useState({
    whatsapp: '6282122154618',
    phoneDisplay: '0821-2215-4618',
    email: 'smartglobalmandiri@gmail.com',
  })
  const menuRef = useRef<HTMLDivElement>(null)

  // Load contact from settings
  useEffect(() => {
    fetch('/api/settings').then(r => r.json()).then(d => {
      const map: Record<string, string> = {}
      for (const s of d.settings || []) map[s.key] = s.value
      if (map.whatsapp_number || map.contact_phone || map.contact_email) {
        const wa = map.whatsapp_number || '6282122154618'
        const phone = map.contact_phone || '082122154618'
        // Format phone display: 082122154618 → 0821-2215-4618
        let display = phone
        if (phone.length >= 11 && !phone.includes('-')) {
          display = phone.slice(0, 4) + '-' + phone.slice(4, 8) + '-' + phone.slice(8)
        }
        setContact({
          whatsapp: wa,
          phoneDisplay: display,
          email: map.contact_email || 'smartglobalmandiri@gmail.com',
        })
      }
    }).catch(() => {})
  }, [])

  useEffect(() => { setSearch(searchQuery) }, [searchQuery])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowCatMenu(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault()
    onSearch(search)
  }

  return (
    <header className="sticky top-0 z-30 bg-gradient-to-r from-cyan-600 via-blue-600 to-purple-600 text-white shadow-md">
      {/* Top utility bar */}
      <div className="hidden md:block border-b border-white/20 text-xs">
        <div className="container mx-auto px-4 py-1 flex justify-between items-center">
          <div className="flex gap-4 opacity-90">
            <a href="https://smartglobalmandiri.com" className="hover:underline">Beranda</a>
            <a href="https://wa.me/6282122154618" target="_blank" rel="noopener noreferrer" className="hover:underline">Hubungi Kami</a>
            <a href="https://wa.me/6282122154618?text=Info%20Kerjasama" target="_blank" rel="noopener noreferrer" className="hover:underline">Kerjasama</a>
          </div>
          <div className="flex gap-3 items-center opacity-90">
            <span>📞 {contact.phoneDisplay}</span>
            <span>·</span>
            <span>✉️ {contact.email}</span>
          </div>
        </div>
      </div>

      {/* Main bar */}
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center gap-3 md:gap-6">
          {/* Logo */}
          <a href="/" className="flex items-center gap-2 flex-shrink-0">
            <Logo size={36} />
            <div className="hidden sm:block">
              <div className="font-bold text-lg leading-none">
                <span className="bg-gradient-to-r from-cyan-300 via-blue-200 to-purple-300 bg-clip-text text-transparent">SGM</span>
              </div>
              <div className="text-[9px] opacity-90 leading-none mt-1 tracking-wider uppercase">Smart Global Mandiri</div>
            </div>
          </a>

          {/* Search */}
          <form onSubmit={submitSearch} className="flex-1 max-w-2xl">
            <div className="relative">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari produk, kategori, atau jasa..."
                className="w-full bg-white text-gray-900 rounded-md py-2 pl-3 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-300"
              />
              <button
                type="submit"
                className="absolute right-1 top-1 bottom-1 px-3 bg-blue-800 hover:bg-blue-900 rounded text-white"
                aria-label="Cari"
              >
                <Search className="h-4 w-4" />
              </button>
            </div>
          </form>

          {/* Icons */}
          <div className="flex items-center gap-1 md:gap-3">
            <button className="p-2 hover:bg-white/10 rounded-full transition-colors relative" aria-label="Keranjang">
              <ShoppingCart className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-yellow-400 text-yellow-900 text-[10px] font-bold rounded-full h-4 min-w-4 px-1 flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
            {/* Admin button REMOVED from public UI for security */}
            {/* Admin access via direct URL with secret key only */}
            <button
              onClick={() => setMobileMenu(!mobileMenu)}
              className="p-2 hover:bg-white/10 rounded-full transition-colors md:hidden"
              aria-label="Menu"
            >
              {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Category nav (desktop) */}
      <div className="hidden md:block border-t border-white/20 bg-blue-900/30" ref={menuRef}>
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-1 text-sm relative">
            <button
              onClick={() => setShowCatMenu(!showCatMenu)}
              className="flex items-center gap-2 py-2 pr-4 hover:bg-white/10 transition-colors font-medium"
            >
              <Menu className="h-4 w-4" /> Semua Kategori <ChevronDown className="h-3 w-3" />
            </button>
            <div className="h-4 w-px bg-white/20" />
            <button
              onClick={() => onCategoryClick('all')}
              className={cn(
                'px-3 py-2 hover:bg-white/10 transition-colors',
                selectedCategory === 'all' && 'bg-white/15 font-semibold'
              )}
            >
              Semua Produk
            </button>
            {categories.slice(0, 8).map(c => (
              <button
                key={c.id}
                onClick={() => onCategoryClick(c.id)}
                className={cn(
                  'px-3 py-2 hover:bg-white/10 transition-colors whitespace-nowrap',
                  selectedCategory === c.id && 'bg-white/15 font-semibold'
                )}
              >
                {c.name}
              </button>
            ))}

            {/* Dropdown menu */}
            {showCatMenu && (
              <div className="absolute top-full left-0 w-72 bg-white text-gray-800 shadow-2xl rounded-b-lg overflow-hidden z-50 max-h-[70vh] overflow-y-auto scrollbar-thin">
                <div className="grid grid-cols-1 gap-0">
                  {categories.map(c => (
                    <button
                      key={c.id}
                      onClick={() => {
                        onCategoryClick(c.id)
                        setShowCatMenu(false)
                      }}
                      className={cn(
                        'flex items-center justify-between px-4 py-2 text-sm hover:bg-gray-50 transition-colors text-left',
                        selectedCategory === c.id && 'bg-brand/5 text-brand font-semibold'
                      )}
                    >
                      <span>{c.name}</span>
                      <ChevronDown className="h-3 w-3 -rotate-90 opacity-40" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileMenu && (
        <div className="md:hidden border-t border-white/20 bg-blue-900">
          <div className="container mx-auto px-4 py-3 max-h-[70vh] overflow-y-auto scrollbar-thin">
            <button
              onClick={() => { onCategoryClick('all'); setMobileMenu(false) }}
              className="block w-full text-left py-2 text-sm hover:bg-white/10 px-2 rounded"
            >
              🛍️ Semua Produk
            </button>
            {categories.map(c => (
              <button
                key={c.id}
                onClick={() => { onCategoryClick(c.id); setMobileMenu(false) }}
                className="block w-full text-left py-2 text-sm hover:bg-white/10 px-2 rounded"
              >
                {c.name}
              </button>
            ))}
            {/* Admin login link REMOVED from mobile menu for security */}
          </div>
        </div>
      )}
    </header>
  )
}
