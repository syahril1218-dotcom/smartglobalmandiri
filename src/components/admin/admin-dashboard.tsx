'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  LayoutDashboard, Package, Megaphone, MessageSquare, Settings, LogOut,
  Store, Menu, X, ChevronRight, TrendingUp, AlertCircle, CheckCircle2,
  Clock, Eye, DollarSign, Send, Users, Activity, Layout, Plug, BarChart3,
  FileText, Reply, FolderOpen, Mail, User, Globe
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Logo } from '@/components/shared/logo'
import { AdminProducts } from './admin-products'
import { AdminBroadcast } from './admin-broadcast'
import { AdminChat } from './admin-chat'
import { AdminSettings } from './admin-settings'
import { AdminStats } from './admin-stats'
import { AdminCustomers } from './admin-customers'
import { AdminTraffic } from './admin-traffic'
import { AdminSiteContent } from './admin-site-content'
import { AdminPlatformSetup } from './admin-platform-setup'
import { AdminAnalytics } from './admin-analytics'
import { AdminQuickReply } from './admin-quick-reply'
import { AdminArticles } from './admin-articles'
import { AdminCategories } from './admin-categories'
import { AdminSubscribers } from './admin-subscribers'
import { AdminRankTracker } from './admin-rank-tracker'
import { AdminDigitalCard } from './admin-digital-card'
import { AdminRuangIklan } from './admin-ruang-iklan'
import { AdminImages } from './admin-images'
import { AdminMultiSite } from './admin-multi-site'
import { ImageIcon } from 'lucide-react'

type Tab = 'stats' | 'products' | 'categories' | 'articles' | 'subscribers' | 'rank-tracker' | 'broadcast' | 'chat' | 'customers' | 'traffic' | 'platform-setup' | 'site-content' | 'analytics' | 'quick-reply' | 'digital-card' | 'ruang-iklan' | 'images' | 'multi-site' | 'settings'

interface AdminDashboardProps {
  onExit: () => void
  onLogout: () => void
}

const TABS: Array<{ id: Tab; label: string; icon: any }> = [
  { id: 'stats', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'products', label: 'Produk', icon: Package },
  { id: 'categories', label: 'Kategori', icon: FolderOpen },
  { id: 'articles', label: 'Artikel', icon: FileText },
  { id: 'subscribers', label: 'Subscriber', icon: Mail },
  { id: 'rank-tracker', label: 'Rank Tracker', icon: TrendingUp },
  { id: 'broadcast', label: 'Broadcast', icon: Megaphone },
  { id: 'chat', label: 'Chat Inbox', icon: MessageSquare },
  { id: 'customers', label: 'Customer CRM', icon: Users },
  { id: 'traffic', label: 'Live Traffic', icon: Activity },
  { id: 'platform-setup', label: 'Platform Setup', icon: Plug },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'quick-reply', label: 'Quick Reply', icon: Reply },
  { id: 'digital-card', label: 'Kartu Nama Digital', icon: User },
  { id: 'ruang-iklan', label: 'Ruang Iklan', icon: Megaphone },
  { id: 'multi-site', label: 'Website Marketplace', icon: Globe },
  { id: 'images', label: 'Gambar & SEO Keywords', icon: ImageIcon },
  { id: 'site-content', label: 'Konten Website', icon: Layout },
  { id: 'settings', label: 'Settings', icon: Settings },
]


export function AdminDashboard({ onExit, onLogout }: AdminDashboardProps) {
  const [tab, setTab] = useState<Tab>('stats')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [chatUnread, setChatUnread] = useState(0)

  // Poll for active chat sessions count
  useEffect(() => {
    const fetchUnread = async () => {
      try {
        const res = await fetch('/api/chat/sessions?status=active')
        if (res.ok) {
          const data = await res.json()
          setChatUnread(data.sessions?.length || 0)
        }
      } catch {}
    }
    fetchUnread()
    const t = setInterval(fetchUnread, 30000)
    return () => clearInterval(t)
  }, [])

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    onLogout()
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className={cn(
        'fixed lg:static inset-y-0 left-0 z-40 w-64 bg-gray-900 text-gray-300 flex flex-col transition-transform',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      )}>
        {/* Logo */}
        <div className="p-4 border-b border-gray-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Logo size={32} />
            <div>
              <div className="font-bold text-white text-sm leading-none">
                <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 bg-clip-text text-transparent">SGM</span>
              </div>
              <div className="text-[9px] text-gray-500 leading-none mt-1 tracking-wider uppercase">Smart Global Mandiri</div>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-gray-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-2 overflow-y-auto scrollbar-thin">
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => { setTab(t.id); setSidebarOpen(false) }}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors mb-0.5',
                tab === t.id ? 'bg-brand text-white' : 'hover:bg-gray-800 text-gray-300'
              )}
            >
              <t.icon className="h-4 w-4" />
              <span className="flex-1 text-left">{t.label}</span>
              {t.id === 'chat' && chatUnread > 0 && (
                <span className="bg-red-500 text-white text-[10px] font-bold rounded-full h-5 min-w-5 px-1 flex items-center justify-center">
                  {chatUnread}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* Bottom actions */}
        <div className="p-2 border-t border-gray-800">
          <button
            onClick={() => {
              // Tab-aware: buka halaman publik di NEW TAB (admin tetap terbuka).
              if (tab === 'ruang-iklan') window.open('https://smartglobalmandiri.com/ruangiklan', '_blank', 'noopener,noreferrer')
              else if (tab === 'digital-card') window.open('https://smartglobalmandiri.com/digital-card', '_blank', 'noopener,noreferrer')
              else if (tab === 'multi-site') {
                // Multi-site (CariRuang/OtoHub) → buka sub-site utama. Default CariRuang.
                window.open('https://smartglobalmandiri.com/cariruang', '_blank', 'noopener,noreferrer')
              } else {
                // Tab lain (products, stats, categories, articles, dll) → storefront utama smartglobalmandiri.com.
                window.open('https://smartglobalmandiri.com', '_blank', 'noopener,noreferrer')
              }
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-800 text-gray-300"
          >
            <Store className="h-4 w-4" /> Lihat Toko
          </button>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-red-900/30 text-red-300"
          >
            <LogOut className="h-4 w-4" /> Keluar
          </button>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main */}
      <main className="flex-1 min-w-0 flex flex-col">
        {/* Top bar */}
        <header className="bg-white border-b sticky top-0 z-20 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-1.5 hover:bg-gray-100 rounded">
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-bold text-lg text-gray-900 flex items-center gap-2">
                {TABS.find(t => t.id === tab)?.label}
              </h1>
              <p className="text-xs text-gray-500 hidden sm:block">
                {tab === 'stats' && 'Ringkasan performa toko Anda'}
                {tab === 'products' && 'Kelola katalog produk'}
                {tab === 'categories' && 'Tambah, edit, hapus kategori produk'}
                {tab === 'articles' && 'Tulis & kelola artikel untuk SEO organic'}
                {tab === 'subscribers' && 'Daftar subscriber email + export CSV'}
                {tab === 'rank-tracker' && 'Pantau peringkat keyword di Google'}
                {tab === 'broadcast' && 'Jadwalkan & kirim broadcast ke medsos'}
                {tab === 'chat' && 'Percakapan pelanggan dari semua platform'}
                {tab === 'customers' && 'Daftar pelanggan yang menghubungi kami'}
                {tab === 'traffic' && 'Pengunjung website real-time'}
                {tab === 'platform-setup' && 'Panduan setup API WhatsApp, Telegram, FB, IG'}
                {tab === 'analytics' && 'Statistik penjualan & broadcast'}
                {tab === 'quick-reply' && 'Template balasan cepat untuk chat'}
                {tab === 'digital-card' && 'Kelola kartu nama digital customer'}
                {tab === 'ruang-iklan' && 'Sub-website pasang iklan produk — pantau CP & edit SEO'}
                {tab === 'multi-site' && 'Kelola CariRuang + OtoHub + Ruang Iklan — produk per-site, WA prefix, keyword, harga'}
                {tab === 'images' && 'Kelola gambar + keyword SEO gambar (hide/unhide per image & bulk)'}
                {tab === 'site-content' && 'Edit footer, hero, status trust, layout kategori'}
                {tab === 'settings' && 'Konfigurasi API & integrasi platform'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline text-xs text-gray-500">
              {new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })}
            </span>
            <Button onClick={() => {
              if (tab === 'ruang-iklan') window.open('https://smartglobalmandiri.com/ruangiklan', '_blank', 'noopener,noreferrer')
              else if (tab === 'digital-card') window.open('https://smartglobalmandiri.com/digital-card', '_blank', 'noopener,noreferrer')
              else if (tab === 'multi-site') window.open('https://smartglobalmandiri.com/cariruang', '_blank', 'noopener,noreferrer')
              else window.open('https://smartglobalmandiri.com', '_blank', 'noopener,noreferrer')
            }} variant="outline" size="sm">
              <Store className="h-4 w-4 sm:mr-1" /> <span className="hidden sm:inline">Lihat Toko</span>
            </Button>
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 p-4 overflow-x-hidden">
          {tab === 'stats' && <AdminStats />}
          {tab === 'products' && <AdminProducts />}
          {tab === 'categories' && <AdminCategories />}
          {tab === 'articles' && <AdminArticles />}
          {tab === 'subscribers' && <AdminSubscribers />}
          {tab === 'rank-tracker' && <AdminRankTracker />}
          {tab === 'broadcast' && <AdminBroadcast />}
          {tab === 'chat' && <AdminChat />}
          {tab === 'customers' && <AdminCustomers />}
          {tab === 'traffic' && <AdminTraffic />}
          {tab === 'platform-setup' && <AdminPlatformSetup />}
          {tab === 'analytics' && <AdminAnalytics />}
          {tab === 'quick-reply' && <AdminQuickReply />}
          {tab === 'site-content' && <AdminSiteContent />}
          {tab === 'digital-card' && <AdminDigitalCard />}
          {tab === 'ruang-iklan' && <AdminRuangIklan />}
          {tab === 'multi-site' && <AdminMultiSite />}
          {tab === 'images' && <AdminImages />}
          {tab === 'settings' && <AdminSettings />}
        </div>
      </main>
    </div>
  )
}
