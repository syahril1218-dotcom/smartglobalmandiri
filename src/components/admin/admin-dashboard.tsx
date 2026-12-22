'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  LayoutDashboard, Package, Megaphone, MessageSquare, Settings, LogOut,
  Store, Menu, X, ChevronRight, ChevronDown, TrendingUp,
  Users, Activity, Layout, Plug, BarChart3,
  FileText, Reply, FolderOpen, Mail, User, Globe, Home, Car,
  Image as ImageIcon, Bell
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

/**
 * AdminDashboard — sidebar dgn struktur folder COLLAPSIBLE (simple, rapih, elegan).
 *
 * 4 folder utama (user req):
 *   📦 Produk           → Katalog, Kategori, Rank Tracker, Gambar & SEO Keywords
 *   👤 Kartu Nama Digital → (single page)
 *   📢 Ruang Iklan      → (single page)
 *   🌐 Website Marketplace → CariRuang, OtoHub (subfolder per-website)
 *
 * + folder pendukung:
 *   📊 Marketing & Komunikasi → Artikel, Subscriber, Broadcast, Chat, Customer CRM, Quick Reply
 *   ⚙️ Pengaturan        → Settings, Platform Setup, Konten Website, Live Traffic, Analytics
 *
 * Dashboard (stats) tetap di paling atas sebagai landing.
 * Setiap folder bisa di-collapse/expand. State disimpan di localStorage supaya persistent.
 */

type Tab =
  | 'stats' | 'products' | 'categories' | 'rank-tracker' | 'images'
  | 'digital-card'
  | 'ruang-iklan'
  | 'multi-site' | 'cariruang-products' | 'otohub-products' | 'cariruang-categories' | 'otohub-categories'
  | 'articles' | 'subscribers' | 'broadcast' | 'chat' | 'customers' | 'quick-reply'
  | 'site-content' | 'analytics' | 'traffic' | 'platform-setup' | 'settings'

interface AdminDashboardProps {
  onExit: () => void
  onLogout: () => void
}

// === Leaf tab (page) — flat lookup utk judul header + content rendering ===
const LEAF_TABS: Record<Tab, { label: string; icon: any; subtitle: string }> = {
  'stats': { label: 'Dashboard', icon: LayoutDashboard, subtitle: 'Ringkasan performa toko Anda' },
  'products': { label: 'Produk SGM', icon: Package, subtitle: 'Kelola katalog produk SGM utama' },
  'categories': { label: 'Kategori', icon: FolderOpen, subtitle: 'Tambah, edit, hapus kategori per-website (isolated)' },
  'rank-tracker': { label: 'Rank Tracker', icon: TrendingUp, subtitle: 'Pantau peringkat keyword di Google' },
  'images': { label: 'Gambar & SEO Keywords', icon: ImageIcon, subtitle: 'Kelola gambar + keyword SEO gambar (hide/unhide per image & bulk)' },
  'digital-card': { label: 'Kartu Nama Digital', icon: User, subtitle: 'Kelola kartu nama digital customer' },
  'ruang-iklan': { label: 'Ruang Iklan', icon: Megaphone, subtitle: 'Sub-website pasang iklan produk — pantau CP & edit SEO' },
  'multi-site': { label: 'Website Marketplace', icon: Globe, subtitle: 'Kelola CariRuang + OtoHub + Ruang Iklan — produk per-site, WA prefix, keyword, harga' },
  'cariruang-products': { label: 'CariRuang — Produk', icon: Home, subtitle: 'Kelola produk properti CariRuang (Rumah, Ruko, Gedung, Kavling)' },
  'otohub-products': { label: 'OtoHub — Produk', icon: Car, subtitle: 'Kelola produk otomotif OtoHub (Mobil, Motor, Sewa, Tukar Tambah)' },
  'cariruang-categories': { label: 'CariRuang — Kategori', icon: FolderOpen, subtitle: 'Kelola kategori khusus CariRuang (isolated, tidak mengganggu website lain)' },
  'otohub-categories': { label: 'OtoHub — Kategori', icon: FolderOpen, subtitle: 'Kelola kategori khusus OtoHub (isolated, tidak mengganggu website lain)' },
  'articles': { label: 'Artikel', icon: FileText, subtitle: 'Tulis & kelola artikel untuk SEO organic' },
  'subscribers': { label: 'Subscriber', icon: Mail, subtitle: 'Daftar subscriber email + export CSV' },
  'broadcast': { label: 'Broadcast', icon: Megaphone, subtitle: 'Jadwalkan & kirim broadcast ke medsos' },
  'chat': { label: 'Chat Inbox', icon: MessageSquare, subtitle: 'Percakapan pelanggan dari semua platform' },
  'customers': { label: 'Customer CRM', icon: Users, subtitle: 'Daftar pelanggan yang menghubungi kami' },
  'quick-reply': { label: 'Quick Reply', icon: Reply, subtitle: 'Template balasan cepat untuk chat' },
  'site-content': { label: 'Konten Website', icon: Layout, subtitle: 'Edit footer, hero, status trust, layout kategori' },
  'analytics': { label: 'Analytics', icon: BarChart3, subtitle: 'Statistik penjualan & broadcast' },
  'traffic': { label: 'Live Traffic', icon: Activity, subtitle: 'Pengunjung website real-time' },
  'platform-setup': { label: 'Platform Setup', icon: Plug, subtitle: 'Panduan setup API WhatsApp, Telegram, FB, IG' },
  'settings': { label: 'Settings', icon: Settings, subtitle: 'Konfigurasi API & integrasi platform' },
}

// === Folder tree structure (collapsible) ===
interface Leaf { id: Tab; label: string; icon: any }
interface Folder {
  id: string
  label: string
  icon: any
  // Static Tailwind classes (Tailwind v4 — no safelist, must be explicit strings utk JIT detect).
  activeChildBg: string   // folder header bg when a child is active
  activeChildText: string // folder header text when a child is active
  dotColor: string        // dot indicator color
  childActiveBg: string   // child button bg when active
  childActiveText: string // child button text when active
  children: Leaf[]
}

const FOLDERS: Folder[] = [
  // 📦 PRODUK
  {
    id: 'folder-produk', label: 'Produk', icon: Package,
    activeChildBg: 'bg-indigo-900/30', activeChildText: 'text-indigo-300',
    dotColor: 'bg-indigo-400', childActiveBg: 'bg-indigo-600', childActiveText: 'text-white',
    children: [
      { id: 'products', label: 'Katalog Produk SGM', icon: Package },
      { id: 'categories', label: 'Kategori (per-website)', icon: FolderOpen },
      { id: 'rank-tracker', label: 'Rank Tracker', icon: TrendingUp },
      { id: 'images', label: 'Gambar & SEO Keywords', icon: ImageIcon },
    ],
  },
  // 👤 KARTU NAMA DIGITAL
  {
    id: 'folder-digital-card', label: 'Kartu Nama Digital', icon: User,
    activeChildBg: 'bg-purple-900/30', activeChildText: 'text-purple-300',
    dotColor: 'bg-purple-400', childActiveBg: 'bg-purple-600', childActiveText: 'text-white',
    children: [
      { id: 'digital-card', label: 'Kelola Kartu Nama', icon: User },
    ],
  },
  // 📢 RUANG IKLAN
  {
    id: 'folder-ruang-iklan', label: 'Ruang Iklan', icon: Megaphone,
    activeChildBg: 'bg-yellow-900/30', activeChildText: 'text-yellow-300',
    dotColor: 'bg-yellow-400', childActiveBg: 'bg-yellow-600', childActiveText: 'text-white',
    children: [
      { id: 'ruang-iklan', label: 'Dashboard Ruang Iklan', icon: Megaphone },
    ],
  },
  // 🌐 WEBSITE MARKETPLACE
  {
    id: 'folder-marketplace', label: 'Website Marketplace', icon: Globe,
    activeChildBg: 'bg-teal-900/30', activeChildText: 'text-teal-300',
    dotColor: 'bg-teal-400', childActiveBg: 'bg-teal-600', childActiveText: 'text-white',
    children: [
      { id: 'multi-site', label: 'Overview Marketplace', icon: Globe },
      { id: 'cariruang-products', label: '🏠 CariRuang — Produk', icon: Home },
      { id: 'cariruang-categories', label: '🏠 CariRuang — Kategori', icon: FolderOpen },
      { id: 'otohub-products', label: '🚗 OtoHub — Produk', icon: Car },
      { id: 'otohub-categories', label: '🚗 OtoHub — Kategori', icon: FolderOpen },
    ],
  },
  // 📊 MARKETING & KOMUNIKASI
  {
    id: 'folder-marketing', label: 'Marketing & Komunikasi', icon: Bell,
    activeChildBg: 'bg-pink-900/30', activeChildText: 'text-pink-300',
    dotColor: 'bg-pink-400', childActiveBg: 'bg-pink-600', childActiveText: 'text-white',
    children: [
      { id: 'articles', label: 'Artikel / Blog', icon: FileText },
      { id: 'subscribers', label: 'Subscriber Email', icon: Mail },
      { id: 'broadcast', label: 'Broadcast Sosmed', icon: Megaphone },
      { id: 'chat', label: 'Chat Inbox', icon: MessageSquare },
      { id: 'customers', label: 'Customer CRM', icon: Users },
      { id: 'quick-reply', label: 'Quick Reply', icon: Reply },
    ],
  },
  // ⚙️ PENGATURAN
  {
    id: 'folder-settings', label: 'Pengaturan & Analitik', icon: Settings,
    activeChildBg: 'bg-slate-900/30', activeChildText: 'text-slate-300',
    dotColor: 'bg-slate-400', childActiveBg: 'bg-slate-600', childActiveText: 'text-white',
    children: [
      { id: 'site-content', label: 'Konten Website', icon: Layout },
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
      { id: 'traffic', label: 'Live Traffic', icon: Activity },
      { id: 'platform-setup', label: 'Platform Setup', icon: Plug },
      { id: 'settings', label: 'Settings & API', icon: Settings },
    ],
  },
]

// Find which folder contains a leaf (for auto-expand on tab select)
function findFolderOfLeaf(leafId: Tab): string | null {
  for (const f of FOLDERS) {
    if (f.children.some(c => c.id === leafId)) return f.id
  }
  return null
}

export function AdminDashboard({ onExit, onLogout }: AdminDashboardProps) {
  const [tab, setTab] = useState<Tab>('stats')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [chatUnread, setChatUnread] = useState(0)
  // Collapsible folder state — persisted di localStorage
  const [openFolders, setOpenFolders] = useState<Set<string>>(() => {
    if (typeof window === 'undefined') return new Set(['folder-produk'])
    try {
      const saved = localStorage.getItem('sgm-admin-folders')
      return saved ? new Set(JSON.parse(saved)) : new Set(['folder-produk'])
    } catch { return new Set(['folder-produk']) }
  })

  const toggleFolder = (folderId: string) => {
    setOpenFolders(prev => {
      const next = new Set(prev)
      if (next.has(folderId)) next.delete(folderId)
      else next.add(folderId)
      try { localStorage.setItem('sgm-admin-folders', JSON.stringify([...next])) } catch {}
      return next
    })
  }

  // Auto-expand folder containing the active tab (so user sees where they are)
  useEffect(() => {
    const folderId = findFolderOfLeaf(tab)
    if (folderId && !openFolders.has(folderId)) {
      setOpenFolders(prev => {
        const next = new Set(prev)
        next.add(folderId)
        try { localStorage.setItem('sgm-admin-folders', JSON.stringify([...next])) } catch {}
        return next
      })
    }
  }, [tab])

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

  // Scroll position memory: saat pindah tab (mis. Products → Rank Tracker → kembali),
  // posisi scroll list produk sering "hilang" dan user harus mencari ke bawah lagi.
  // Fix: simpan window.scrollY per-tab sebelum pindah, restore saat kembali ke tab itu.
  // Termasuk saat browser back/return dari halaman Google/GSC (sessionStorage bertahan).
  const SCROLL_KEY = 'sgm-admin-tab-scroll'

  // Simpan posisi scroll window saat meninggalkan tab (pindah tab / unload).
  const saveScroll = useCallback(() => {
    try {
      if ((window.scrollY || 0) > 40) { // hanya kalau memang discroll
        const map = JSON.parse(sessionStorage.getItem(SCROLL_KEY) || '{}')
        map[tab] = window.scrollY
        sessionStorage.setItem(SCROLL_KEY, JSON.stringify(map))
      }
    } catch {}
  }, [tab])

  // Restore posisi scroll saat masuk tab (setelah render konten — tunggu layout).
  useEffect(() => {
    let top = 0
    try { top = JSON.parse(sessionStorage.getItem(SCROLL_KEY) || '{}')[tab] || 0 } catch {}
    if (top > 0) {
      requestAnimationFrame(() => { window.scrollTo(0, top) })
    }
    return () => { saveScroll() } // simpan saat unmount (pindah tab)
  }, [tab, saveScroll])

  // Simpan juga saat refresh / pindah halaman (buka Google rank di tab lain → kembali).
  useEffect(() => {
    const onHide = () => saveScroll()
    window.addEventListener('beforeunload', onHide)
    window.addEventListener('pagehide', onHide)
    return () => {
      window.removeEventListener('beforeunload', onHide)
      window.removeEventListener('pagehide', onHide)
    }
  }, [saveScroll])

  const handleLeafClick = (leafId: Tab) => {
    saveScroll() // simpan posisi list produk sebelum pindah tab
    setTab(leafId)
    setSidebarOpen(false)
  }

  const activeLeaf = LEAF_TABS[tab]
  const ActiveIcon = activeLeaf.icon

  // "Lihat Toko" button — context-aware
  const openStore = () => {
    if (tab === 'ruang-iklan' || tab === 'cariruang-categories') window.open('https://smartglobalmandiri.com/ruangiklan', '_blank', 'noopener,noreferrer')
    else if (tab === 'digital-card') window.open('https://smartglobalmandiri.com/digital-card', '_blank', 'noopener,noreferrer')
    else if (tab === 'cariruang-products') window.open('https://smartglobalmandiri.com/cariruang', '_blank', 'noopener,noreferrer')
    else if (tab === 'otohub-products' || tab === 'otohub-categories') window.open('https://smartglobalmandiri.com/otohub', '_blank', 'noopener,noreferrer')
    else if (tab === 'multi-site') window.open('https://smartglobalmandiri.com/cariruang', '_blank', 'noopener,noreferrer')
    else window.open('https://smartglobalmandiri.com', '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className={cn(
        'fixed lg:static inset-y-0 left-0 z-40 w-72 bg-gray-900 text-gray-300 flex flex-col transition-transform',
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

        {/* Nav — collapsible folder tree */}
        <nav className="flex-1 p-2 overflow-y-auto scrollbar-thin">
          {/* Dashboard (stats) — always on top, single leaf */}
          <button
            onClick={() => handleLeafClick('stats')}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors mb-1',
              tab === 'stats' ? 'bg-brand text-white' : 'hover:bg-gray-800 text-gray-300'
            )}
          >
            <LayoutDashboard className="h-4 w-4" />
            <span className="flex-1 text-left">Dashboard</span>
          </button>

          <div className="my-1 border-t border-gray-800" />

          {/* Folders */}
          {FOLDERS.map(folder => {
            const isOpen = openFolders.has(folder.id)
            const hasActiveChild = folder.children.some(c => c.id === tab)
            return (
              <div key={folder.id} className="mb-0.5">
                {/* Folder header (click to collapse/expand) */}
                <button
                  onClick={() => toggleFolder(folder.id)}
                  className={cn(
                    'w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-bold transition-colors',
                    hasActiveChild ? `${folder.activeChildBg} ${folder.activeChildText}` : 'hover:bg-gray-800 text-gray-400'
                  )}
                >
                  {isOpen ? <ChevronDown className="h-3.5 w-3.5 flex-shrink-0" /> : <ChevronRight className="h-3.5 w-3.5 flex-shrink-0" />}
                  <folder.icon className="h-4 w-4 flex-shrink-0" />
                  <span className="flex-1 text-left">{folder.label}</span>
                  {hasActiveChild && <span className={`h-1.5 w-1.5 rounded-full ${folder.dotColor}`} />}
                </button>
                {/* Children (leaves) — only render when open */}
                {isOpen && (
                  <div className="mt-0.5 ml-3 border-l border-gray-800 pl-2 space-y-0.5">
                    {folder.children.map(child => {
                      const isActive = tab === child.id
                      return (
                        <button
                          key={child.id}
                          onClick={() => handleLeafClick(child.id)}
                          className={cn(
                            'w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors',
                            isActive
                              ? `${folder.childActiveBg} ${folder.childActiveText}`
                              : 'hover:bg-gray-800 text-gray-400'
                          )}
                        >
                          <child.icon className="h-3.5 w-3.5 flex-shrink-0" />
                          <span className="flex-1 text-left truncate">{child.label}</span>
                          {child.id === 'chat' && chatUnread > 0 && (
                            <span className="bg-red-500 text-white text-[9px] font-bold rounded-full h-4 min-w-4 px-1 flex items-center justify-center">
                              {chatUnread}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </nav>

        {/* Bottom actions */}
        <div className="p-2 border-t border-gray-800">
          <button
            onClick={openStore}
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
                <ActiveIcon className="h-5 w-5 text-brand" />
                {activeLeaf.label}
              </h1>
              <p className="text-xs text-gray-500 hidden sm:block">{activeLeaf.subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline text-xs text-gray-500">
              {new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })}
            </span>
            <Button onClick={openStore} variant="outline" size="sm">
              <Store className="h-4 w-4 sm:mr-1" /> <span className="hidden sm:inline">Lihat Toko</span>
            </Button>
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 p-4 overflow-x-hidden">
          {/* Stats / Dashboard */}
          {tab === 'stats' && <AdminStats />}

          {/* 📦 Folder: Produk */}
          {tab === 'products' && <AdminProducts />}
          {tab === 'categories' && <AdminCategories />}
          {tab === 'rank-tracker' && <AdminRankTracker />}
          {tab === 'images' && <AdminImages />}

          {/* 👤 Folder: Kartu Nama Digital */}
          {tab === 'digital-card' && <AdminDigitalCard />}

          {/* 📢 Folder: Ruang Iklan */}
          {tab === 'ruang-iklan' && <AdminRuangIklan />}

          {/* 🌐 Folder: Website Marketplace */}
          {tab === 'multi-site' && <AdminMultiSite />}
          {tab === 'cariruang-products' && <AdminMultiSite initialSite="cariruang" />}
          {tab === 'otohub-products' && <AdminMultiSite initialSite="otohub" />}
          {tab === 'cariruang-categories' && <AdminCategories initialSite="cariruang" />}
          {tab === 'otohub-categories' && <AdminCategories initialSite="otohub" />}

          {/* 📊 Folder: Marketing & Komunikasi */}
          {tab === 'articles' && <AdminArticles />}
          {tab === 'subscribers' && <AdminSubscribers />}
          {tab === 'broadcast' && <AdminBroadcast />}
          {tab === 'chat' && <AdminChat />}
          {tab === 'customers' && <AdminCustomers />}
          {tab === 'quick-reply' && <AdminQuickReply />}

          {/* ⚙️ Folder: Pengaturan & Analitik */}
          {tab === 'site-content' && <AdminSiteContent />}
          {tab === 'analytics' && <AdminAnalytics />}
          {tab === 'traffic' && <AdminTraffic />}
          {tab === 'platform-setup' && <AdminPlatformSetup />}
          {tab === 'settings' && <AdminSettings />}
        </div>
      </main>
    </div>
  )
}
