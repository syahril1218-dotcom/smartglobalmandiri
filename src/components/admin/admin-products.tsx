'use client'

import { useEffect, useState, useCallback } from 'react'
import { Plus, Search, Pencil, Trash2, X, Loader2, Star, Image as ImageIcon, Sparkles, Wand2, Check, Upload, CheckSquare, Settings, Crown, Download, BarChart3, Copy, Tag, AlertCircle, Eye, Clock, Megaphone, KeyRound, Edit2, ExternalLink, Package } from 'lucide-react'
import { parseResponseSafe, friendlyResponseError } from '@/lib/json-safe'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { formatIDR, discountPercent } from '@/lib/format'
import { productPublicPath } from '@/lib/sub-sites'
import { ImageSizeGuide } from '@/components/shared/image-size-guide'
import { EditFormModal } from './admin-ruang-iklan'
import { DistributeModal } from './distribute-modal'
import { RankTrackerModal } from './ruang-iklan-rank-tracker'

interface Product {
  id: string
  name: string
  slug: string
  description?: string | null
  shortDesc?: string | null
  price: number
  originalPrice?: number | null
  priceLabel?: string | null
  priceMin?: number | null
  priceMax?: number | null
  imageUrl?: string | null
  stock: number
  soldCount: number
  rating: number
  reviewCount: number
  location?: string | null
  viewCount?: number | null
  cpWhatsapp?: string | null
  cpNama?: string | null
  cpToko?: string | null
  googleIndexed?: boolean | null
  gscSubmittedAt?: string | null // timestamp terakhir inspect di GSC (null = ✗ Belum, ada = ✓ Aktif)
  keywords?: string | null
  seoTitle?: string | null
  seoDescription?: string | null
  seoH1?: string | null
  seoKeywordsList?: string | null
  seoKeywordsVisible?: boolean
  isFeatured: boolean
  isPremium?: boolean | null
  isActive: boolean
  categoryId: number
  siteId?: string | null       // null = SGM utama; 'cariruang'/'otohub'/'ruangiklan' = sub-site
  category?: { id: number; name: string; slug?: string } | null
}

export function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterCat, setFilterCat] = useState<string>('all')
  const [editing, setEditing] = useState<Product | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [bulkLoading, setBulkLoading] = useState<string | null>(null)
  const [autoDetecting, setAutoDetecting] = useState(false)
  const [batchResult, setBatchResult] = useState<string | null>(null)
  // Master-Slave antar website: badge 👑/🔗 + modal distribusi produk ke situs lain.
  const [slaveMap, setSlaveMap] = useState<Record<string, number>>({})
  const [distributing, setDistributing] = useState<{ id: string; name?: string; masterId?: string | null } | null>(null)

  // Gallery state (parity Ruang Iklan showcase gallery)
  const [filter, setFilter] = useState<'all' | 'indexable' | 'base64' | 'none'>('all')
  const [kat, setKat] = useState('all')
  const [copyLinkId, setCopyLinkId] = useState<string | null>(null)
  const [gscCopiedId, setGscCopiedId] = useState<string | null>(null)
  const [settingsItem, setSettingsItem] = useState<Product | null>(null) // per-card Settings modal
  const [settingsBusy, setSettingsBusy] = useState<string | null>(null)
  const [rankItem, setRankItem] = useState<{ id: string; slug: string; namaProduk: string; source?: 'iklan' | 'sgm' } | null>(null)
  const [showKeywords, setShowKeywords] = useState(false)

  /** Bulk ON/OFF fitur untuk SEMUA produk (isFeatured/isPremium/active) — update Product + IklanProduk sekaligus. */
  const handleBulkSetting = async (field: 'isFeatured' | 'isPremium' | 'active', value: boolean) => {
    if (!confirm(`Set ${field} = ${value ? 'ON' : 'OFF'} untuk SEMUA produk?`)) return
    setBulkLoading(`${field}-${value}`)
    try {
      const res = await fetch('/api/ruangiklan/bulk-settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ field, value }) })
      const d = await res.json()
      if (!res.ok) { alert('❌ ' + (d.error || 'Gagal')); return }
      alert(`✅ ${d.sgmUpdated} produk SGM + ${d.iklanUpdated} iklan di-update (${field}=${value})`)
      fetchProducts()
    } catch (e: any) { alert('❌ ' + e.message) } finally { setBulkLoading(null) }
  }

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (search) params.set('q', search)
    if (filterCat !== 'all') params.set('category', filterCat)
    params.set('siteId', 'all')   // SEMUA WEBSITE: SGM + CariRuang + OtoHub (tanpa filter site)
    params.set('limit', '100')
    const res = await fetch(`/api/products?${params}`)
    const data = await res.json()
    setProducts(data.products || [])
    // Peta master→slave utk badge 👑 MASTER / 🔗 SLAVE (Master-Slave antar website).
    fetch('/api/products/distribute').then(r => r.json()).then(d => setSlaveMap(d.map || {})).catch(() => {})
    setLoading(false)
  }, [search, filterCat])

  useEffect(() => {
    const t = setTimeout(fetchProducts, 300)
    return () => clearTimeout(t)
  }, [fetchProducts])

  // Fetch categories once on mount
  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const res = await fetch('/api/categories')
        const data = await res.json()
        if (mounted && data.categories) {
          setCategories(data.categories)
        }
      } catch (e) {
        console.error('Failed to load categories:', e)
      }
    })()
    return () => { mounted = false }
  }, [])

  const handleSave = async (data: any) => {
    // Client-side validation before sending
    if (!data.name || !data.name.trim()) {
      alert('❌ Nama produk wajib diisi')
      return
    }
    if (!data.categoryId) {
      alert('❌ Kategori wajib dipilih')
      return
    }
    // Price validation: allow Call/dash (price=0), only validate if manual
    // Validation moved to ProductForm.submit (has access to priceType)
    const method = editing ? 'PATCH' : 'POST'
    const url = editing ? `/api/products/${editing.id}` : '/api/products'
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) {
      const err = await res.json()
      alert('❌ Error: ' + (err.error || 'Gagal menyimpan produk'))
      return
    }
    // Produk baru + user centang "sharing ke website lain" (master/slave) di form →
    // langsung buka DistributeModal dengan produk yang barusan dibuat.
    // API POST /api/products mengembalikan produk lengkap (termasuk id + name).
    if (!editing && (data as any).distributeTargets?.length) {
      try {
        const created = await res.json()
        if (created?.id) {
          setShowForm(false); setEditing(null); fetchProducts()
          setDistributing({ id: created.id, name: created.name || data.name })
          return
        }
      } catch { /* fallthrough ke perilaku lama */ }
    }
    setShowForm(false)
    setEditing(null)
    fetchProducts()
  }

  const handleDelete = async (id: string) => {
    const p = products.find(x => x.id === id)
    const slaveCount = p ? (slaveMap[p.id] || 0) : 0
    const extra = slaveCount > 0
      ? `\n\n🔗 Produk ini adalah MASTER dengan ${slaveCount} salinan di website lain. Salinan di website lain TIDAK ikut terhapus — hanya dilepas (menjadi produk mandiri di websitenya masing-masing).`
      : ''
    if (!confirm(`Hapus produk "${p?.name || 'ini'}"?${extra}`)) return
    await fetch(`/api/products/${id}`, { method: 'DELETE' })
    fetchProducts()
  }

  // Bulk delete state
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [bulkDeleting, setBulkDeleting] = useState(false)

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  const toggleSelectAll = () => {
    if (selectedIds.length === products.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(products.map(p => p.id))
    }
  }

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) {
      alert('❌ Pilih minimal 1 produk untuk dihapus')
      return
    }
    if (!confirm(`⚠️ Hapus ${selectedIds.length} produk sekaligus?\n\nTindakan ini TIDAK BISA dibatalkan!`)) return

    setBulkDeleting(true)
    try {
      const res = await fetch('/api/products/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds }),
      })
      const data = await res.json()
      if (!res.ok) {
        alert('❌ ' + (data.error || 'Gagal hapus produk'))
        return
      }
      alert(`✅ ${data.deleted} produk berhasil dihapus!`)
      setSelectedIds([])
      fetchProducts()
    } catch (e: any) {
      alert('❌ Error: ' + e.message)
    } finally {
      setBulkDeleting(false)
    }
  }

  const handleSelectVisible = () => {
    // Select all products currently visible in the table
    setSelectedIds(products.map(p => p.id))
  }

  const handleClearSelection = () => {
    setSelectedIds([])
  }

  // === Per-card actions (parity Ruang Iklan showcase gallery) ===
  const GSC_PROPERTY = 'https://smartglobalmandiri.com/'
  const gscUrl = () => `https://search.google.com/search-console?resource_id=${encodeURIComponent(GSC_PROPERTY)}`
  // URL canonical PER-SITE: SGM utama → /produk/{slug}; sub-site → /{siteId}/{slug}.
  // (semua website: SGM, CariRuang, OtoHub, Ruang Iklan) — aturan sama dgn sitemap (lib/sub-sites).
  const publicUrl = (p: Product) => `https://smartglobalmandiri.com${productPublicPath(p)}`

  const toggleFeatured = async (p: Product) => {
    setSettingsBusy(`${p.id}-featured`)
    try {
      const res = await fetch(`/api/products/${p.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isFeatured: !p.isFeatured }) })
      if (!res.ok) { const e = await res.json(); alert('❌ ' + (e.error || 'Gagal')); return }
      setProducts(prev => prev.map(x => x.id === p.id ? { ...x, isFeatured: !x.isFeatured } : x))
      if (settingsItem?.id === p.id) setSettingsItem({ ...p, isFeatured: !p.isFeatured })
    } catch (e: any) { alert('❌ ' + e.message) } finally { setSettingsBusy(null) }
  }

  const togglePremium = async (p: Product) => {
    setSettingsBusy(`${p.id}-premium`)
    try {
      const res = await fetch(`/api/products/${p.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isPremium: !p.isPremium }) })
      if (!res.ok) { const e = await res.json(); alert('❌ ' + (e.error || 'Gagal')); return }
      setProducts(prev => prev.map(x => x.id === p.id ? { ...x, isPremium: !x.isPremium } : x))
      if (settingsItem?.id === p.id) setSettingsItem({ ...p, isPremium: !p.isPremium })
    } catch (e: any) { alert('❌ ' + e.message) } finally { setSettingsBusy(null) }
  }

  const toggleActive = async (p: Product) => {
    setSettingsBusy(`${p.id}-active`)
    try {
      const res = await fetch(`/api/products/${p.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isActive: !p.isActive }) })
      if (!res.ok) { const e = await res.json(); alert('❌ ' + (e.error || 'Gagal')); return }
      setProducts(prev => prev.map(x => x.id === p.id ? { ...x, isActive: !x.isActive } : x))
      if (settingsItem?.id === p.id) setSettingsItem({ ...p, isActive: !p.isActive })
    } catch (e: any) { alert('❌ ' + e.message) } finally { setSettingsBusy(null) }
  }

  const copyLink = async (p: Product) => {
    try { await navigator.clipboard.writeText(publicUrl(p)) } catch {}
    setCopyLinkId(p.id); setTimeout(() => setCopyLinkId(null), 2000)
  }

  const gscInspect = async (p: Product) => {
    try { await navigator.clipboard.writeText(publicUrl(p)) } catch {}
    window.open(gscUrl(), '_blank', 'noopener,noreferrer')
    setGscCopiedId(p.id); setTimeout(() => setGscCopiedId(null), 2000)
  }

  // Toggle GSC inspection per-card (✓ Aktif / ✗ Belum) — ringan, tidak ping IndexNow.
  const toggleGscInspection = async (p: Product) => {
    setSettingsBusy(`${p.id}-gsc`)
    try {
      const res = await fetch('/api/ruangiklan/rank-tracking', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: p.id, action: 'toggle-gsc', kind: 'sgm' }),
      })
      const d = await res.json()
      if (!res.ok) { alert('❌ ' + (d.error || 'Gagal')); return }
      const nextVal = d.gscSubmittedAt || null
      setProducts(prev => prev.map(x => x.id === p.id ? { ...x, gscSubmittedAt: nextVal } : x))
      if (settingsItem?.id === p.id) setSettingsItem({ ...p, gscSubmittedAt: nextVal })
      alert(`${nextVal ? '✓ Ditandai sudah disubmit' : '✗ Belum disubmit'} — ${p.name}\n(Catatan: tanda ini catatan internal, bukan status resmi Google — bukti resmi hanya di Search Console.)`)
    } catch (e: any) { alert('❌ ' + e.message) } finally { setSettingsBusy(null) }
  }

  // Bulk GSC inspect — buka GSC + mark semua produk sebagai "Aktif inspeksi".
  // Dipanggil setelah Auto-Detect Semua Produk / Submit semua ke IndexNow selesai.
  const bulkGscInspect = async (productList: Product[]) => {
    if (productList.length === 0) return
    setProducts(prev => prev.map(x => {
      const match = productList.find(p => p.id === x.id)
      return match ? { ...x, gscSubmittedAt: new Date().toISOString() } : x
    }))
    const firstUrl = publicUrl(productList[0])
    try { await navigator.clipboard.writeText(firstUrl) } catch {}
    window.open(gscUrl(), '_blank', 'noopener,noreferrer')
    alert(`🔍 GSC dibuka — ${productList.length} produk SEMUA WEBSITE ditandai "sudah disubmit" (catatan internal; bukan bukti terindeks Google). URL produk pertama tersalin: ${firstUrl}`)
  }

  // Auto-fill Nama Toko/Brand — default ke "SGM" kalau cpToko kosong (Produk SGM utama).
  const marketplaceBrand = (p: Product): string => {
    if (p.cpToko && p.cpToko.trim()) return p.cpToko.trim()
    return 'SGM'
  }

  const autoDetectRank = async (p: Product) => {
    setAutoDetecting(true)
    try {
      const res = await fetch('/api/ruangiklan/rank-tracking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'check', productId: p.id, productUrl: publicUrl(p), namaProduk: p.name }) })
      const d = await res.json()
      if (!res.ok) { alert('❌ ' + (d.error || 'Gagal')); return }
      const status = d.indexed === true ? `✅ Terdeteksi terindeks (cek site: — indikatif)${d.rank ? ` (rank ~#${d.rank})` : ''}` : d.indexed === false ? '⚠️ Belum terdeteksi terindeks (indikatif)' : '⚠️ Tidak bisa ditentukan'
      alert(`${p.name}\n${status}`)
      setProducts(prev => prev.map(x => x.id === p.id ? { ...x, googleIndexed: d.indexed } : x))
    } catch (e: any) { alert('❌ ' + e.message) } finally { setAutoDetecting(false) }
  }

  const imageType = (p: Product): 'url' | 'base64' | 'none' => {
    if (!p.imageUrl) return 'none'
    if (p.imageUrl.startsWith('data:')) return 'base64'
    return 'url'
  }
  const isIndexable = (p: Product) => imageType(p) === 'url'

  const summary = {
    total: products.length,
    indexable: products.filter(p => isIndexable(p)).length,
    base64: products.filter(p => imageType(p) === 'base64').length,
    none: products.filter(p => imageType(p) === 'none').length,
    premium: products.filter(p => p.isPremium).length,
    featured: products.filter(p => p.isFeatured && !p.isPremium).length,
    gratis: products.filter(p => !p.isFeatured && !p.isPremium).length,
  }

  const galleryFiltered = products.filter(p => {
    if (filter === 'indexable' && !isIndexable(p)) return false
    if (filter === 'base64' && imageType(p) !== 'base64') return false
    if (filter === 'none' && imageType(p) !== 'none') return false
    if (kat !== 'all' && String(p.categoryId) !== kat) return false
    return true
  })

  const priceText = (p: Product): string => {
    const lbl = (p as any).priceLabel
    // Guard 'null' string (legacy bug): tampilan harga jadi literal "null" — treat sbg null.
    if (lbl && String(lbl).toLowerCase() !== 'null') return `📞 ${lbl}`
    if ((p as any).priceMin && (p as any).priceMax) return `${formatIDR((p as any).priceMin)} – ${formatIDR((p as any).priceMax)}`
    if (p.price === 0) return 'Call'
    return formatIDR(p.price)
  }

  const kwCount = (p: Product) => {
    const s = p.seoKeywordsList
    if (!s) return 0
    return s.split(',').map(x => x.trim()).filter(Boolean).length
  }

  return (
    <div className="space-y-3">
      {/* === Stats Summary (parity Ruang Iklan) === */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-white rounded-xl border border-gray-200 p-3 flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg flex items-center justify-center text-blue-600 bg-blue-50"><Package className="h-5 w-5" /></div>
          <div className="min-w-0"><div className="text-[11px] text-gray-500 leading-tight truncate">Total Produk</div><div className="text-xl font-black text-gray-900 leading-tight">{products.length}</div></div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-3 flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg flex items-center justify-center text-green-600 bg-green-50"><Check className="h-5 w-5" /></div>
          <div className="min-w-0"><div className="text-[11px] text-gray-500 leading-tight truncate">Aktif (Tampil)</div><div className="text-xl font-black text-gray-900 leading-tight">{products.filter(p => p.isActive).length}</div></div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-3 flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg flex items-center justify-center text-orange-600 bg-orange-50"><Crown className="h-5 w-5" /></div>
          <div className="min-w-0"><div className="text-[11px] text-gray-500 leading-tight truncate">👑 Premium</div><div className="text-xl font-black text-gray-900 leading-tight">{products.filter(p => p.isPremium).length}</div></div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-3 flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg flex items-center justify-center text-pink-600 bg-pink-50"><Star className="h-5 w-5" /></div>
          <div className="min-w-0"><div className="text-[11px] text-gray-500 leading-tight truncate">⭐ Featured</div><div className="text-xl font-black text-gray-900 leading-tight">{products.filter(p => p.isFeatured).length}</div></div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-3 flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg flex items-center justify-center text-purple-600 bg-purple-50"><Eye className="h-5 w-5" /></div>
          <div className="min-w-0"><div className="text-[11px] text-gray-500 leading-tight truncate">Total Views</div><div className="text-xl font-black text-gray-900 leading-tight">{products.reduce((sum, p) => sum + (p.viewCount || 0), 0).toLocaleString('id-ID')}</div></div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-gray-200 p-3 flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari produk/penjual/SGM (gabungan)..."
            className="pl-8 h-9"
          />
        </div>
        <Button
          onClick={() => { setEditing(null); setShowForm(true) }}
          className="bg-brand hover:bg-brand-dark text-white h-9"
        >
          <Plus className="h-4 w-4 mr-1" /> Tambah Produk
        </Button>
        <button
          onClick={() => setShowSettings(true)}
          className="text-xs bg-gray-800 hover:bg-gray-900 text-white font-bold px-3 py-1.5 rounded flex items-center gap-1 h-9"
          title="Pengaturan — bulk ON/OFF Featured/Premium/Aktif untuk SEMUA produk"
        >
          <Settings className="h-3.5 w-3.5" /> Settings
        </button>
        <button
          onClick={async () => {
            if (!confirm('Auto-Detect Semua Produk — SEMUA WEBSITE (SGM + CariRuang + OtoHub + Ruang Iklan)?\n\n🪄 LANGKAH 1: Auto-fill SEO+AI 8 field kosong + regenerate 5000 keyword (produk semua website).\n🔍 LANGKAH 2: Cek index & rank Google per-URL canonical tiap website (hasil cek "site:" — indikatif, bukan data resmi Google).\n📡 LANGKAH 2b: Resubmit produk belum terindeks ke IndexNow per-URL (Bing/Yandex — bukan Google).\n🚀 LANGKAH 3: Buka GSC untuk verifikasi resmi.')) return
            setAutoDetecting(true); setBatchResult(null)
            try {
              // LANGKAH 1: Auto-fill SEO+AI (bulk-enhance) — isi field kosong + regenerate keywords.
              setBatchResult('🪄 Auto-fill SEO+AI 8 field + regenerate 5000 keyword...')
              const enhanceRes = await fetch('/api/products/bulk-enhance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) })
              // Guard: server timeout/5xx bisa balas HTML error page (bukan JSON) — jangan crash .json().
              const enhanceTxt = await enhanceRes.text()
              let enhanceData: any = {}
              try { enhanceData = JSON.parse(enhanceTxt) } catch { enhanceData = { error: `Server balas non-JSON (HTTP ${enhanceRes.status}) — kemungkinan timeout, coba lagi` } }
              if (!enhanceRes.ok) { setBatchResult('❌ Auto-fill SEO gagal: ' + (enhanceData.error || 'Gagal')); return }
              setBatchResult(`🪄 ${enhanceData.message}`)
              fetchProducts()

              // LANGKAH 2: Cek index & rank Google (batch) + RESUBMIT produk yang belum
              // terindeks ke IndexNow PER-URL (solusi produk stiker/telephone/rumah kayu
              // yang sulit muncul: engine diminta crawl halaman spesifik, bukan root saja).
              setBatchResult(prev => prev + '\n🔍 Cek index Google + resubmit per-URL...')
              const res = await fetch('/api/ruangiklan/rank-tracking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'check-all' }) })
              const resTxt = await res.text()
              let data: any = {}
              try { data = JSON.parse(resTxt) } catch { data = { error: `Server balas non-JSON (HTTP ${res.status}) — kemungkinan timeout, coba lagi` } }
              if (data.ok) {
                setBatchResult(`✅ Selesai: ${data.indexed} terindeks, ${data.notIndexed} belum, ${data.unknown} unknown dari ${data.total} produk\n🪄 ${enhanceData.message}`)
                fetchProducts()
                // LANGKAH 2b: resubmit produk yang BELUM terindeks — ping IndexNow per-URL.
                try {
                  setBatchResult(prev => prev + '\n📡 Resubmit produk belum terindeks ke IndexNow (per-URL)...')
                  const rs = await fetch('/api/seo/resubmit-products', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) })
                  const rsTxt = await rs.text()
                  let rd: any = {}
                  try { rd = JSON.parse(rsTxt) } catch { rd = { error: `Server balas non-JSON (HTTP ${rs.status})` } }
                  if (rd.ok) {
                    setBatchResult(prev => prev + `\n📡 ${rd.message}\n   Contoh belum terindeks: ${(rd.notIndexedList || []).slice(0, 3).map((x: any) => x.name).join('; ')}...`)
                  }
                } catch { /* best-effort */ }
                // LANGKAH 3: Buka GSC + mark "✓ Aktif inspeksi" (bulkGscInspect sudah set optimistic).
                await bulkGscInspect(products.filter(p => p.isActive))
              } else { setBatchResult('❌ Gagal: ' + (data.error || 'unknown')) }
            } catch (e: any) { setBatchResult('❌ Error: ' + e.message) } finally { setAutoDetecting(false) }
          }}
          disabled={autoDetecting}
          className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold px-4 py-2 rounded-lg text-sm hover:opacity-90 flex items-center gap-1.5 disabled:opacity-50 h-9"
          title="Auto-fill SEO+AI 8 field kosong → cek index Google → buka GSC. Sekali klik semua lengkap."
        >
          {autoDetecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          Auto-Detect Semua Produk
        </button>
        <button
          onClick={async () => {
            if (!confirm('Submit SEMUA produk SEMUA WEBSITE (SGM + CariRuang + OtoHub) ke IndexNow + AUTO-REVISE SEO+AI 8 field?\n\n🪄 Auto-fill: field kosong diisi + regenerate 5000 keyword (produk semua website).\n📡 IndexNow (Bing/Yandex/Naver): index 8-24 jam. URL canonical per-website dipakai.\nℹ️ IndexNow TIDAK dipakai Google — Google menemukan halaman lewat sitemap/crawl. Status "Terindeks" tidak diubah oleh tombol ini; gunakan "Auto-Detect" (cek) atau Search Console untuk bukti resmi.\n🚀 GSC terbuka untuk inspeksi manual.')) return
            setBulkLoading('submit-all')
            try {
              const res = await fetch('/api/products/bulk-enhance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) })
              // Guard: server timeout/5xx bisa balas HTML error page (bukan JSON) — jangan crash .json().
              const resTxt = await res.text()
              let d: any = {}
              try { d = JSON.parse(resTxt) } catch { d = { error: `Server balas non-JSON (HTTP ${res.status}) — kemungkinan timeout, coba lagi` } }
              if (!res.ok) { alert('❌ ' + (d.error || 'Gagal')); return }
              alert(`✅ ${d.message}`); fetchProducts()
              await bulkGscInspect(products.filter(p => p.isActive))
            } catch (e: any) { alert('❌ ' + e.message) } finally { setBulkLoading(null) }
          }}
          disabled={!!bulkLoading}
          className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold px-4 py-2 rounded-lg text-sm hover:opacity-90 flex items-center gap-1.5 disabled:opacity-50 h-9"
          title="Auto-fill SEO+AI 8 field kosong → ping IndexNow (Bing/Yandex, bukan Google) → buka GSC. Sekali klik semua lengkap."
        >
          {bulkLoading === 'submit-all' ? <Loader2 className="h-4 w-4 animate-spin" /> : <span className="text-base leading-none">📡</span>}
          Submit semua ke IndexNow
        </button>
        <button onClick={() => setShowKeywords(v => !v)} className={`font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1 border h-9 ${showKeywords ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400'}`} title="Tampilkan/sembunyikan daftar keyword SEO per produk">
          <KeyRound className="h-3.5 w-3.5" /> {showKeywords ? 'Hide All Keywords' : 'Show All Keywords'}
        </button>
      </div>
      {batchResult && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-2 text-sm text-blue-900">{batchResult}</div>
      )}

      {/* === GSC Info Banner (parity Ruang Iklan showcase gallery) === */}
      <div className="bg-amber-50 border border-amber-200 p-3 text-xs rounded-xl">
        <div className="font-bold text-amber-900 mb-2 flex items-center gap-1">
          <AlertCircle className="h-4 w-4" /> Inspeksi Google Search Console — Indexability Gambar Produk SGM
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
          <div className="bg-white rounded-lg p-2">
            <div className="text-base font-black text-gray-900">{summary.total}</div>
            <div className="text-[10px] text-gray-500">Total Gambar</div>
          </div>
          <div className="bg-white rounded-lg p-2">
            <div className="text-base font-black text-green-600">{summary.indexable}</div>
            <div className="text-[10px] text-gray-500">✅ Indexable URL</div>
          </div>
          <div className="bg-white rounded-lg p-2">
            <div className="text-base font-black text-red-600">{summary.base64}</div>
            <div className="text-[10px] text-gray-500">⚠️ Base64 (tidak terindex)</div>
          </div>
          <div className="bg-white rounded-lg p-2">
            <div className="text-base font-black text-gray-400">{summary.none}</div>
            <div className="text-[10px] text-gray-500">Tanpa gambar</div>
          </div>
        </div>
        <p className="mt-2 text-amber-800 leading-relaxed">
          Google <strong>tidak bisa meng-crawl</strong> gambar base64 (<code>data: URI</code>) — gambar itu tidak akan muncul di Google Images maupun Search Console. Ubah menjadi URL (upload ke host) supaya terindex.
          {summary.base64 === 0 && <span className="ml-1 text-green-700 font-semibold">✅ Saat ini 0 base64 — bukan penyebab GSC inspect gagal.</span>}
          <span className="ml-1">Susunan tier: 👑 {summary.premium} Premium · ⭐ {summary.featured} Featured · {summary.gratis} Gratis.</span>
        </p>
        <p className="mt-1 text-[11px] text-amber-800 leading-relaxed">
          <strong>Cara inspect di GSC:</strong> klik <strong>GSC</strong> di kartu produk → URL halaman tersalin otomatis → GSC terbuka pada properti <code>smartglobalmandiri.com</code> → paste di kotak <em>&quot;Inspect any URL&quot;</em> → <em>Inspect</em>.
        </p>
      </div>

      {/* === Filter bar (parity showcase gallery) === */}
      <div className="flex flex-wrap gap-2 items-center">
        <select value={filter} onChange={e => setFilter(e.target.value as any)} className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs">
          <option value="all">Semua Gambar ({products.length})</option>
          <option value="indexable">✅ Indexable ({products.filter(p => isIndexable(p)).length})</option>
          <option value="base64">⚠️ Base64 ({products.filter(p => imageType(p) === 'base64').length})</option>
          <option value="none">Tanpa gambar ({products.filter(p => imageType(p) === 'none').length})</option>
        </select>
        <select value={kat} onChange={e => setKat(e.target.value)} className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs">
          <option value="all">Semua Kategori</option>
          {categories.map(c => (
            <option key={c.id} value={String(c.id)}>{c.name}</option>
          ))}
        </select>
        <button onClick={() => fetchProducts()} className="ml-auto text-xs bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg flex items-center gap-1">
          <Search className="h-3 w-3" /> Refresh
        </button>
      </div>

      {/* === Gallery cards (parity Ruang Iklan showcase gallery) === */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="font-bold text-sm text-gray-900">Produk SGM <span className="text-gray-400 font-normal">({galleryFiltered.length})</span></h3>
        </div>

        {loading ? (
          <div className="py-8 text-center text-gray-400"><Loader2 className="h-5 w-5 animate-spin inline" /></div>
        ) : galleryFiltered.length === 0 ? (
          <div className="py-8 text-center text-sm text-gray-400">Tidak ada produk. Klik <strong>Tambah Produk</strong> untuk membuat.</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {galleryFiltered.map(p => {
              const it = imageType(p)
              const idx = isIndexable(p)
              return (
                <div key={p.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden flex flex-col">
                  {/* Image + badges */}
                  <div className="relative bg-gray-50" style={{ height: '120px' }}>
                    {p.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.imageUrl} alt={p.name} className="w-full h-full object-contain" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-300">
                        <ImageIcon className="h-8 w-8" />
                      </div>
                    )}
                    {/* Source badge (top-right) */}
                    <span className="absolute top-1 right-1 text-[8px] font-bold px-1.5 py-0.5 rounded text-white bg-blue-600">
                      SGM
                    </span>
                    {/* Tier badge (top-left) */}
                    {p.isPremium ? (
                      <span className="absolute top-1 left-1 text-[8px] font-bold px-1.5 py-0.5 rounded bg-gradient-to-r from-yellow-500 to-orange-500 text-white flex items-center gap-0.5">
                        <Crown className="h-2.5 w-2.5" />PREMIUM
                      </span>
                    ) : p.isFeatured ? (
                      <span className="absolute top-1 left-1 text-[8px] font-bold px-1.5 py-0.5 rounded bg-yellow-400 text-yellow-900 flex items-center gap-0.5">
                        <Star className="h-2.5 w-2.5" />FEATURED
                      </span>
                    ) : null}
                  </div>

                  {/* Card body */}
                  <div className="p-2 flex flex-col flex-1">
                    <h4 className="text-[11px] font-bold text-gray-800 line-clamp-2 min-h-[1.6rem] leading-tight">{p.name}</h4>
                    <div className="text-[10px] font-bold mt-0.5 text-brand">{priceText(p)}</div>
                    <div className="text-[9px] text-gray-400 truncate flex items-center gap-0.5" title="Nama Toko/Brand — auto-fill 'SGM' jika kosong">
                      <Tag className="h-2 w-2 flex-shrink-0" /> {marketplaceBrand(p)}
                    </div>

                    {/* Views + sold */}
                    <div className="text-[9px] text-gray-500 mt-0.5 flex items-center gap-2">
                      <span className="flex items-center gap-0.5" title="Jumlah views produk">
                        <Eye className="h-2.5 w-2.5" /> {(p.viewCount ?? 0).toLocaleString('id-ID')} views
                      </span>
                      {p.soldCount > 0 && (
                        <span className="flex items-center gap-0.5" title="Jumlah terjual">
                          🛒 {p.soldCount.toLocaleString('id-ID')} terjual
                        </span>
                      )}
                    </div>

                    {/* Keyword expandable (Show All Keywords) */}
                    {showKeywords && p.seoKeywordsList && (
                      <div className="mt-1 max-h-16 overflow-y-auto text-[9px] text-gray-500 leading-relaxed border border-gray-100 rounded p-1 bg-gray-50">
                        <span className="font-semibold text-gray-600">{kwCount(p)} keyword:</span> {p.seoKeywordsList.slice(0, 300)}{p.seoKeywordsList.length > 300 ? '…' : ''}
                      </div>
                    )}

                    {/* SEO indexability badge */}
                    <div className={`mt-1 text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 ${idx ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {idx ? <Check className="h-2.5 w-2.5" /> : <AlertCircle className="h-2.5 w-2.5" />}
                      {idx ? 'Indexable' : it === 'base64' ? 'Base64 — tidak terindex' : 'Tanpa gambar'}
                    </div>

                    {/* GSC inspect actions */}
                    <div className="mt-1 flex items-center gap-2 text-[9px]">
                      <a href={publicUrl(p)} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center gap-0.5" title={publicUrl(p)}>
                        <ExternalLink className="h-2.5 w-2.5" /> Buka
                      </a>
                      <button onClick={() => gscInspect(p)} className="ml-auto text-indigo-600 hover:underline flex items-center gap-0.5" title="Copy URL halaman → buka GSC → paste di 'Inspect any URL'">
                        <Search className="h-2.5 w-2.5" /> {gscCopiedId === p.id ? 'URL disalin!' : 'GSC'}
                      </button>
                    </div>

                    {/* === CRUD actions (parity showcase gallery) === */}
                    <div className="mt-1.5 pt-1.5 border-t border-gray-100 flex flex-wrap items-center gap-1">
                      <button onClick={async () => { const r = await fetch(`/api/products/${p.id}`); const d = await r.json(); setEditing(d.product || d); setShowForm(true) }} className="text-[9px] bg-indigo-600 text-white font-bold px-1.5 py-0.5 rounded hover:bg-indigo-700 flex items-center gap-0.5" title="Edit SEO & data lengkap">
                        <Edit2 className="h-2.5 w-2.5" /> Edit
                      </button>
                      <button onClick={() => setDistributing({ id: p.id, name: p.name, masterId: (p as any).masterId })} className="text-[9px] bg-purple-100 text-purple-700 font-bold px-1.5 py-0.5 rounded hover:bg-purple-200 flex items-center gap-0.5" title="Tarik ke website lain (Master-Slave — muncul di semua website, SEO per dashboard)">
                        <ExternalLink className="h-2.5 w-2.5" /> Tarik
                      </button>
                      {!(p as any).masterId && (slaveMap[p.id] || 0) > 0 && (
                        <span className="text-[9px] font-black text-amber-700 bg-amber-50 border border-amber-200 px-1 py-0.5 rounded">👑 MASTER ×{slaveMap[p.id]}</span>
                      )}
                      {(p as any).masterId && (
                        <span className="text-[9px] font-black text-sky-700 bg-sky-50 border border-sky-200 px-1 py-0.5 rounded">🔗 SLAVE</span>
                      )}
                      <button onClick={() => handleDelete(p.id)} className="text-[9px] bg-red-100 text-red-700 font-bold px-1.5 py-0.5 rounded hover:bg-red-200 flex items-center gap-0.5" title="Hapus produk permanen">
                        <Trash2 className="h-2.5 w-2.5" /> Hapus
                      </button>
                      <button onClick={() => setRankItem({ id: p.id, slug: p.slug, namaProduk: p.name, source: 'sgm' })} className="text-[9px] bg-purple-600 text-white font-bold px-1.5 py-0.5 rounded hover:bg-purple-700 flex items-center gap-0.5" title="Rank Tracker (Google rank per keyword)">
                        <BarChart3 className="h-2.5 w-2.5" /> Rank
                      </button>
                      <button onClick={() => autoDetectRank(p)} disabled={autoDetecting} className="text-[9px] bg-emerald-600 text-white font-bold px-1.5 py-0.5 rounded hover:bg-emerald-700 flex items-center gap-0.5 disabled:opacity-50" title="Auto-Detect index & rank Google untuk produk ini">
                        {autoDetecting ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : <Search className="h-2.5 w-2.5" />} Auto
                      </button>
                      <button onClick={() => copyLink(p)} className={`text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 ${copyLinkId === p.id ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`} title="Copy link produk untuk submit ke GSC">
                        <Copy className="h-2.5 w-2.5" /> {copyLinkId === p.id ? 'Tersalin!' : 'Copy Link'}
                      </button>
                      <button onClick={() => setSettingsItem(p)} className="text-[9px] bg-gray-800 text-white font-bold px-1.5 py-0.5 rounded hover:bg-gray-900 flex items-center gap-0.5" title="Settings — ON/OFF Featured/Premium/Active + semua fitur edit produk">
                        <Settings className="h-2.5 w-2.5" /> Settings
                      </button>
                    </div>

                    {/* Status badges */}
                    <div className="mt-1 flex items-center gap-1 flex-wrap">
                      {p.isActive ? (
                        <span className="text-[9px] bg-green-100 text-green-700 font-bold px-1.5 py-0.5 rounded">✓ Aktif</span>
                      ) : (
                        <span className="text-[9px] bg-gray-100 text-gray-500 font-bold px-1.5 py-0.5 rounded">Nonaktif</span>
                      )}
                      {/* Status indeks Google: hasil cek "site:" (indikatif) / cek harian / tanda manual admin.
                          BUKAN data resmi Google — bukti resmi hanya di Search Console (URL Inspection). */}
                      {p.googleIndexed === true && <span className="text-[9px] text-green-600 font-semibold" title="Terindeks menurut cek site: di aplikasi (indikatif) / tanda manual — bukan data resmi Google. Verifikasi di Search Console.">✓ Terindeks*</span>}
                      {p.googleIndexed === false && <span className="text-[9px] text-red-500 font-semibold" title="Belum terdeteksi di cek site: (indikatif) — verifikasi di Search Console.">✗ Belum*</span>}
                      {p.stock === 0 && <span className="text-[9px] bg-red-100 text-red-700 font-bold px-1.5 py-0.5 rounded">Stok habis</span>}
                    </div>

                    {/* GSC inspection status — toggle ✓ Aktif / ✗ Belum */}
                    <button
                      onClick={() => toggleGscInspection(p)}
                      disabled={settingsBusy === `${p.id}-gsc`}
                      className={`mt-1 w-full text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center justify-center gap-0.5 disabled:opacity-50 ${p.gscSubmittedAt ? 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
                      title={p.gscSubmittedAt ? `Sudah disubmit ke mesin pencari (manual/otomatis) — terakhir: ${new Date(p.gscSubmittedAt).toLocaleString('id-ID')}. Bukan bukti terindeks Google. Klik untuk hapus tanda.` : 'Belum ditandai disubmit. Klik untuk tandai (catatan internal, bukan submit nyata).'}
                    >
                      {settingsBusy === `${p.id}-gsc` ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : <Search className="h-2.5 w-2.5" />}
                      {p.gscSubmittedAt ? '✓ Sudah disubmit' : '✗ Belum disubmit'}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Form modal — EditFormModal kind='sgm' (KOMPONEN SAMA dgn Ruang Iklan → "sama persis") */}
      {showForm && (
        <EditFormModal
          kind="sgm"
          sgmProduct={editing}
          categories={categories}
          onClose={() => { setShowForm(false); setEditing(null) }}
          onSave={() => { setShowForm(false); setEditing(null); fetchProducts() }}
        />
      )}

      {/* Master-Slave: tarik produk SGM ke website lain (Ruang Iklan/CariRuang/OtoHub) */}
      {distributing && (
        <DistributeModal
          open
          sourceType="product"
          sourceId={distributing.id}
          sourceName={distributing.name || 'Produk SGM'}
          sourceSite="sgm"
          onClose={() => setDistributing(null)}
          onDone={fetchProducts}
        />
      )}

      {/* Settings modal — bulk ON/OFF Featured/Premium/Aktif untuk SEMUA produk (sama kayak Ruang Iklan) */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowSettings(false)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="font-black text-base flex items-center gap-2"><Settings className="h-4 w-4" /> Pengaturan Produk SGM</h2>
              <button onClick={() => setShowSettings(false)} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            </div>
            <div className="p-4 space-y-4">
              <p className="text-[11px] text-gray-600 bg-gray-50 rounded-lg p-2.5 leading-relaxed">
                Bulk <strong>ON/OFF SEMUA produk</strong> di katalog SGM (+ ikut update iklan seller via endpoint sama). Tiap aksi update kedua tabel sekaligus + sync paket tier (Premium &gt; Featured &gt; Gratis).
              </p>
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-[11px] text-gray-700 grid grid-cols-2 gap-y-1 gap-x-2">
                <div>Total produk: <strong className="text-gray-900">{products.length}</strong></div>
                <div>Aktif: <strong className="text-green-700">{products.filter((p: any) => p.isActive).length}</strong></div>
                <div>⭐ Featured: <strong className="text-pink-700">{products.filter((p: any) => p.isFeatured).length}</strong></div>
                <div>👑 Premium: <strong className="text-orange-700">{products.filter((p: any) => p.isPremium).length}</strong></div>
              </div>
              <div className="border border-pink-200 rounded-xl p-3">
                <div className="flex items-center gap-2 mb-2"><Star className="h-4 w-4 text-pink-600" /><span className="font-bold text-sm">⭐ Featured — semua produk</span></div>
                <div className="flex gap-2">
                  <button onClick={() => handleBulkSetting('isFeatured', true)} disabled={!!bulkLoading} className="flex-1 bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold py-2 rounded-lg disabled:opacity-50">{bulkLoading === 'isFeatured-true' ? <Loader2 className="h-3 w-3 animate-spin inline" /> : 'ON semua'}</button>
                  <button onClick={() => handleBulkSetting('isFeatured', false)} disabled={!!bulkLoading} className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-bold py-2 rounded-lg disabled:opacity-50">{bulkLoading === 'isFeatured-false' ? <Loader2 className="h-3 w-3 animate-spin inline" /> : 'OFF semua'}</button>
                </div>
              </div>
              <div className="border border-orange-200 rounded-xl p-3">
                <div className="flex items-center gap-2 mb-2"><Crown className="h-4 w-4 text-orange-600" /><span className="font-bold text-sm">👑 Premium — semua produk</span></div>
                <div className="flex gap-2">
                  <button onClick={() => handleBulkSetting('isPremium', true)} disabled={!!bulkLoading} className="flex-1 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold py-2 rounded-lg disabled:opacity-50">{bulkLoading === 'isPremium-true' ? <Loader2 className="h-3 w-3 animate-spin inline" /> : 'ON semua'}</button>
                  <button onClick={() => handleBulkSetting('isPremium', false)} disabled={!!bulkLoading} className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-bold py-2 rounded-lg disabled:opacity-50">{bulkLoading === 'isPremium-false' ? <Loader2 className="h-3 w-3 animate-spin inline" /> : 'OFF semua'}</button>
                </div>
              </div>
              <div className="border border-green-200 rounded-xl p-3">
                <div className="flex items-center gap-2 mb-2"><Check className="h-4 w-4 text-green-600" /><span className="font-bold text-sm">✅ Tampil/Aktif — semua produk</span></div>
                <div className="flex gap-2">
                  <button onClick={() => handleBulkSetting('active', true)} disabled={!!bulkLoading} className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-2 rounded-lg disabled:opacity-50">{bulkLoading === 'active-true' ? <Loader2 className="h-3 w-3 animate-spin inline" /> : 'ON semua'}</button>
                  <button onClick={() => handleBulkSetting('active', false)} disabled={!!bulkLoading} className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-bold py-2 rounded-lg disabled:opacity-50">{bulkLoading === 'active-false' ? <Loader2 className="h-3 w-3 animate-spin inline" /> : 'OFF semua'}</button>
                </div>
                <p className="text-[10px] text-gray-500 mt-1.5">OFF = sembunyikan semua produk dari storefront (hati-hati).</p>
              </div>
              <div className="border border-gray-200 rounded-xl p-3">
                <div className="font-bold text-sm mb-2">📊 Keywords &amp; Index</div>
                <p className="text-[11px] text-gray-600 leading-relaxed">Pakai tombol toolbar: <strong>Auto-Detect Semua Produk</strong> (cek index Google), <strong>📡 Submit semua ke IndexNow</strong> (ping + auto-revise), <strong>Hide/Show All Keywords</strong> (toggle keyword). Edit per-produk via tombol <strong>Edit</strong>.</p>
              </div>
              <button onClick={() => setShowSettings(false)} className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-2 rounded-lg text-sm">Tutup</button>
            </div>
          </div>
        </div>
      )}

      {/* === Per-card Settings MODAL (parity showcase gallery) === */}
      {settingsItem && (
        <div className="fixed inset-0 bg-black/50 z-[55] flex items-center justify-center p-4" onClick={() => setSettingsItem(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="font-black text-base flex items-center gap-2"><Settings className="h-4 w-4" /> Settings Produk</h2>
              <button onClick={() => setSettingsItem(null)} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            </div>
            <div className="p-4 space-y-3">
              {/* Product preview */}
              <div className="flex items-center gap-3 bg-gray-50 rounded-lg p-2.5">
                <div className="w-12 h-12 rounded bg-white border border-gray-200 overflow-hidden flex items-center justify-center flex-shrink-0">
                  {settingsItem.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={settingsItem.imageUrl} alt="" className="w-full h-full object-contain" />
                  ) : (
                    <ImageIcon className="h-6 w-6 text-gray-300" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-gray-900 line-clamp-1">{settingsItem.name}</div>
                  <div className="text-[11px] text-gray-500">{priceText(settingsItem)}</div>
                </div>
              </div>

              {/* Toggle Featured */}
              <div className="border border-pink-200 rounded-xl p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2"><Star className="h-4 w-4 text-pink-600" /><span className="font-bold text-sm">⭐ Featured</span></div>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded ${settingsItem.isFeatured ? 'bg-pink-100 text-pink-700' : 'bg-gray-100 text-gray-500'}`}>{settingsItem.isFeatured ? 'ON' : 'OFF'}</span>
                </div>
                <button onClick={() => toggleFeatured(settingsItem)} disabled={!!settingsBusy} className="w-full bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold py-2 rounded-lg disabled:opacity-50">
                  {settingsBusy === `${settingsItem.id}-featured` ? <Loader2 className="h-3 w-3 animate-spin inline" /> : `Toggle ${settingsItem.isFeatured ? 'OFF' : 'ON'}`}
                </button>
              </div>

              {/* Toggle Premium */}
              <div className="border border-orange-200 rounded-xl p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2"><Crown className="h-4 w-4 text-orange-600" /><span className="font-bold text-sm">👑 Premium</span></div>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded ${settingsItem.isPremium ? 'bg-orange-100 text-orange-700' : 'bg-gray-100 text-gray-500'}`}>{settingsItem.isPremium ? 'ON' : 'OFF'}</span>
                </div>
                <button onClick={() => togglePremium(settingsItem)} disabled={!!settingsBusy} className="w-full bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold py-2 rounded-lg disabled:opacity-50">
                  {settingsBusy === `${settingsItem.id}-premium` ? <Loader2 className="h-3 w-3 animate-spin inline" /> : `Toggle ${settingsItem.isPremium ? 'OFF' : 'ON'}`}
                </button>
              </div>

              {/* Toggle Active */}
              <div className="border border-green-200 rounded-xl p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2"><Check className="h-4 w-4 text-green-600" /><span className="font-bold text-sm">✅ Tampil/Aktif</span></div>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded ${settingsItem.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{settingsItem.isActive ? 'Aktif' : 'Nonaktif'}</span>
                </div>
                <button onClick={() => toggleActive(settingsItem)} disabled={!!settingsBusy} className="w-full bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-2 rounded-lg disabled:opacity-50">
                  {settingsBusy === `${settingsItem.id}-active` ? <Loader2 className="h-3 w-3 animate-spin inline" /> : `Toggle ${settingsItem.isActive ? 'Sembunyikan' : 'Tampilkan'}`}
                </button>
              </div>

              {/* Quick actions */}
              <div className="border border-gray-200 rounded-xl p-3 space-y-2">
                <div className="font-bold text-sm mb-1">Quick Actions</div>
                <button onClick={async () => { const r = await fetch(`/api/products/${settingsItem.id}`); const d = await r.json(); setEditing(d.product || d); setShowForm(true); setSettingsItem(null) }} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1">
                  <Edit2 className="h-3 w-3" /> Edit Produk Lengkap
                </button>
                <button onClick={() => { autoDetectRank(settingsItem) }} disabled={autoDetecting} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1 disabled:opacity-50">
                  {autoDetecting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Search className="h-3 w-3" />} Auto-Detect Rank Google
                </button>
                <button onClick={() => { setRankItem({ id: settingsItem.id, slug: settingsItem.slug, namaProduk: settingsItem.name, source: 'sgm' }); setSettingsItem(null) }} className="w-full bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1">
                  <BarChart3 className="h-3 w-3" /> Rank Tracker (Google rank per keyword)
                </button>
                <button onClick={() => copyLink(settingsItem)} className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1">
                  <Copy className="h-3 w-3" /> {copyLinkId === settingsItem.id ? 'Link Tersalin!' : 'Copy Link Produk'}
                </button>
                <a href={publicUrl(settingsItem)} target="_blank" rel="noopener noreferrer" className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1">
                  <ExternalLink className="h-3 w-3" /> Lihat Publik
                </a>
                <button onClick={() => gscInspect(settingsItem)} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1">
                  <Search className="h-3 w-3" /> Inspect di GSC
                </button>
              </div>

              {/* Hapus */}
              <div className="border border-red-200 rounded-xl p-3">
                <button onClick={() => { handleDelete(settingsItem.id); setSettingsItem(null) }} className="w-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1">
                  <Trash2 className="h-3 w-3" /> Hapus Produk Permanen
                </button>
              </div>

              <button onClick={() => setSettingsItem(null)} className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-2 rounded-lg text-sm">Tutup</button>
            </div>
          </div>
        </div>
      )}

      {/* RankTrackerModal — Google rank per keyword (parity Ruang Iklan) */}
      {rankItem && (
        <RankTrackerModal
          item={rankItem}
          onClose={() => { setRankItem(null); fetchProducts() }}
        />
      )}
    </div>
  )
}

// Helper: Resize + sharpen → return data URL (selalu berhasil, tanpa server)
async function resizeAndSharpenToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        try {
          const maxDim = Math.max(img.width, img.height)
          let targetSize: number
          if (maxDim <= 300) targetSize = 300
          else if (maxDim <= 400) targetSize = 400
          else if (maxDim <= 500) targetSize = 500
          else if (maxDim <= 600) targetSize = 600
          else targetSize = 800

          const canvas = document.createElement('canvas')
          canvas.width = targetSize
          canvas.height = targetSize
          const ctx = canvas.getContext('2d')
          if (!ctx) { reject(new Error('Canvas tidak didukung')); return }

          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, targetSize, targetSize)

          const scale = Math.min(targetSize / img.width, targetSize / img.height)
          const drawWidth = img.width * scale
          const drawHeight = img.height * scale
          const offsetX = (targetSize - drawWidth) / 2
          const offsetY = (targetSize - drawHeight) / 2

          ctx.imageSmoothingEnabled = true
          ctx.imageSmoothingQuality = 'high'
          ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight)

          // Sharpening
          const imageData = ctx.getImageData(0, 0, targetSize, targetSize)
          const data = imageData.data
          const original = new Uint8ClampedArray(data)
          const amount = 0.7
          for (let y = 1; y < targetSize - 1; y++) {
            for (let x = 1; x < targetSize - 1; x++) {
              const idx = (y * targetSize + x) * 4
              for (let c = 0; c < 3; c++) {
                const center = original[idx + c]
                const top = original[((y - 1) * targetSize + x) * 4 + c]
                const bottom = original[((y + 1) * targetSize + x) * 4 + c]
                const left = original[(y * targetSize + (x - 1)) * 4 + c]
                const right = original[(y * targetSize + (x + 1)) * 4 + c]
                const blurred = (top + bottom + left + right) / 4
                data[idx + c] = Math.max(0, Math.min(255, center + amount * (center - blurred)))
              }
            }
          }
          ctx.putImageData(imageData, 0, 0)

          const dataUrl = canvas.toDataURL('image/jpeg', 0.98)
          resolve(dataUrl)
        } catch (err) { reject(err) }
      }
      img.onerror = () => reject(new Error('Gagal load gambar'))
      img.src = e.target?.result as string
    }
    reader.onerror = () => reject(new Error('Gagal baca file'))
    reader.readAsDataURL(file)
  })
}

// 🌐 Sharing targets utk tab "Sharing" di ProductForm (input produk baru).
// id = id site yang dipakai DistributeModal/SITES (distribute-modal.tsx) — konsisten.
const DISTRIBUTE_TARGETS: Array<{ id: 'cariruang' | 'otohub' | 'ruangiklan'; label: string; icon: string }> = [
  { id: 'ruangiklan', label: 'Ruang Iklan (smartglobalmandiri.com/ruangiklan)', icon: '📢' },
  { id: 'cariruang', label: 'CariRuang (smartglobalmandiri.com/cariruang)', icon: '🔎' },
  { id: 'otohub', label: 'OtoHub (smartglobalmandiri.com/otohub)', icon: '🚗' },
]

export function ProductForm({ product, categories, onClose, onSave }: {
  product: Product | null
  categories: any[]
  onClose: () => void
  onSave: (data: any) => void
}) {
  const [form, setForm] = useState({
    name: product?.name || '',
    shortDesc: product?.shortDesc || '',
    description: product?.description || '',
    price: product?.price?.toString() || '',
    priceLabel: (product as any)?.priceLabel || '',
    originalPrice: product?.originalPrice?.toString() || '',
    imageUrl: product?.imageUrl || '',
    stock: product?.stock?.toString() || '0',
    categoryId: product?.categoryId?.toString() || '',
    keywords: product?.keywords || '',
    location: product?.location || 'Jakarta, Indonesia',
    seoTitle: product?.seoTitle || '',
    seoDescription: product?.seoDescription || '',
    seoH1: (product as any)?.seoH1 || '',
    seoH2: (product as any)?.seoH2 || '',
    seoH3: (product as any)?.seoH3 || '',
    seoKeywordsList: (product as any)?.seoKeywordsList || '',
    seoKeywordsVisible: (product as any)?.seoKeywordsVisible || false,
    // New fields
    tipe: (product as any)?.tipe || '',
    brand: (product as any)?.brand || '',
    spesifikasi: (product as any)?.spesifikasi || '',
    whatsappClosing: (product as any)?.whatsappClosing || '',
    videoUrl: (product as any)?.videoUrl || '',
    // Data CP (Contact Person) — untuk Kartu Nama Digital (/knd/[slug]) produk SGM.
    cpNama: (product as any)?.cpNama || '',
    cpWhatsapp: (product as any)?.cpWhatsapp || '',
    cpEmail: (product as any)?.cpEmail || '',
    cpToko: (product as any)?.cpToko || '',
    cpEcommerce: (product as any)?.cpEcommerce || '',
    cpSosmed: (product as any)?.cpSosmed || '',
    cpLokasi: (product as any)?.cpLokasi || '',
    cpCatatan: (product as any)?.cpCatatan || '',
    gambarTambahan: (product as any)?.gambarTambahan || '',
    isFeatured: product?.isFeatured || false,
    isPremium: (product as any)?.isPremium || false,
    isActive: product?.isActive !== false,
  })
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [showNewCategory, setShowNewCategory] = useState(false)
  // priceType: manual (harga angka) | call | tanyakan | diskusikan | konsultasikan.
  // Saat non-manual → price=0 + priceLabel di-set → tampil label, bukan angka.
  const _initLabel = ((product as any)?.priceLabel || '').toLowerCase()
  const [priceType, setPriceType] = useState<'manual' | 'call' | 'tanyakan' | 'diskusikan' | 'konsultasikan'>(
    ['call', 'tanyakan', 'diskusikan', 'konsultasikan'].includes(_initLabel) ? (_initLabel as any)
      : (product?.price === 0 ? 'call' : 'manual')
  )
  // AI generation states
  const [aiContentLoading, setAiContentLoading] = useState(false)
  // 🪄 SEO+AI utk "Deskripsi Lengkap" (permintaan user: tombol SEO+AI/Refresh + Copy di form
  // Tambah Produk, semua website) — variasi baru tiap klik supaya deskripsi antar produk tidak sama.
  const [descAiLoading, setDescAiLoading] = useState(false)
  const [descVariation, setDescVariation] = useState(0)
  const [descCopied, setDescCopied] = useState(false)
  const [descSimilarCache, setDescSimilarCache] = useState<string[]>([])
  const [aiMockupLoading, setAiMockupLoading] = useState(false)
  const [aiMockups, setAiMockups] = useState<Array<{ url: string | null; label: string; description: string; error?: string }>>([])
  const [aiMockupStyle, setAiMockupStyle] = useState<'studio' | 'lifestyle' | 'showcase' | 'premium'>('studio')
  const [tab, setTab] = useState<'data' | 'seo' | 'marketplace' | 'sharing' | 'premium' | 'status'>('data') // 6 tab — +Sharing (master/slave antar website)
  // 🌐 Sharing (khusus produk BARU): website tujuan untuk auto-distribusi setelah simpan.
  // DistributeModal (sama seperti tombol "Tarik ke Website Lain" di kartu) terbuka otomatis.
  const [distributeTargets, setDistributeTargets] = useState<string[]>([])

  // Upload image file from laptop/PC — with auto-resize to 800x800 square
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('❌ File harus berupa gambar (JPG, PNG, WebP)')
      e.target.value = ''
      return
    }

    // Validate file size (max 10MB before resize)
    if (file.size > 10 * 1024 * 1024) {
      alert('❌ Ukuran file maksimal 10MB. Silakan kompres gambar dulu.')
      e.target.value = ''
      return
    }

    setUploading(true)
    try {
      // Client-side: resize + sharpen → data URL (selalu berhasil, tanpa server)
      const dataUrl = await resizeAndSharpenToDataUrl(file)
      setForm(prev => ({ ...prev, imageUrl: dataUrl }))
      alert(`✅ Gambar berhasil dioptimasi!\n\n• Full HD (300-800px, quality 98%)\n• Tampil menyeluruh (tidak terpotong)\n• Sharpening diterapkan (lebih tajam)\n• Gambar siap ditampilkan`)
    } catch (e: any) {
      console.error('Upload error:', e)
      alert('❌ Error: ' + e.message)
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  // 🪄 SEO+AI khusus "Deskripsi Lengkap" — panggil endpoint yg sama dgn form iklan
  // (/api/ruangiklan/ai-generate-seo, field 'deskripsi'): teks baru tiap klik, menghindari
  // deskripsi yang sama dengan produk sejenis (similarProducts = deskripsi produk kategori sama).
  const handleDescriptionAI = async () => {
    if (!form.name.trim()) {
      alert('❌ Isi Nama Produk dulu sebelum generate dengan AI')
      return
    }
    setDescAiLoading(true)
    try {
      let similar = descSimilarCache
      if (similar.length === 0 && form.categoryId) {
        try {
          const r = await fetch(`/api/products?category=${form.categoryId}&limit=20`)
          const d = await r.json()
          similar = ((d.products || []) as any[])
            .map((p: any) => p.description)
            .filter((v: any) => v && typeof v === 'string' && v.trim().length > 40 && v.trim() !== String(form.description || '').trim())
            .filter((v: string, i: number, a: string[]) => a.indexOf(v) === i)
            .slice(0, 5)
          setDescSimilarCache(similar)
        } catch {}
      }
      const res = await fetch('/api/ruangiklan/ai-generate-seo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          field: 'deskripsi',
          namaProduk: form.name,
          kategori: categories.find(c => c.id === Number(form.categoryId))?.name || '',
          harga: form.price,
          deskripsi: form.description,
          cpToko: 'SGM Store',
          cpLokasi: form.location || '',
          existingValue: form.description || '',
          variation: descVariation,
          similarProducts: similar,
        }),
      })
      const data = await parseResponseSafe(res)
      if (!data) throw new Error('Server tidak membalas JSON (HTTP ' + res.status + ')')
      if (!res.ok) throw new Error(data.error || 'AI gagal')
      const content = data.content || data.fallback || ''
      if (!content) throw new Error('Hasil AI kosong')
      setForm(prev => ({ ...prev, description: content }))
      setDescVariation(v => v + 1)
    } catch (e: any) {
      alert('AI Error: ' + e.message)
    } finally {
      setDescAiLoading(false)
    }
  }

  // Generate text content (short desc, description, keywords, SEO, tipe, brand, spesifikasi, closing WA) with AI
  const generateContent = async () => {
    if (!form.name.trim()) {
      alert('❌ Isi Nama Produk dulu sebelum generate dengan AI')
      return
    }
    setAiContentLoading(true)
    try {
      const res = await fetch('/api/ai/product-content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          category: categories.find(c => c.id === Number(form.categoryId))?.name || '',
          keyFeatures: form.keywords || '',
          price: form.price,
          tipe: form.tipe,
          brand: form.brand,
        }),
      })
      const data = await parseResponseSafe(res)
      if (!data) {
        alert('❌ ' + friendlyResponseError(res, null, 'Server tidak membalas JSON — coba lagi sebentar'))
        return
      }
      if (!res.ok) {
        alert('❌ ' + friendlyResponseError(res, data, 'Gagal generate konten'))
        return
      }
      // Apply generated content to form
      setForm(prev => ({
        ...prev,
        name: data.name || prev.name,
        shortDesc: data.shortDesc || prev.shortDesc,
        description: data.description || prev.description,
        keywords: data.keywords || prev.keywords,
        seoTitle: data.seoTitle || prev.seoTitle,
        seoDescription: data.seoDescription || prev.seoDescription,
        tipe: data.tipe || prev.tipe,
        brand: data.brand || prev.brand,
        spesifikasi: data.spesifikasi || prev.spesifikasi,
        whatsappClosing: data.whatsappClosing || prev.whatsappClosing,
        seoH1: data.seoH1 || prev.seoH1,
        seoH2: data.seoH2 || prev.seoH2,
        seoH3: data.seoH3 || prev.seoH3,
      }))
      if (data._fallback) {
        alert('✨ Konten berhasil di-generate!\n\nField yang terisi:\n• Nama, Deskripsi, Keywords, SEO\n• Tipe, Brand, Spesifikasi\n• Closing WhatsApp 082122154618\n\nAnda bisa edit manual atau klik Generate AI lagi untuk hasil lebih kreatif.')
      } else {
        alert('✨ Konten berhasil di-generate AI!\n\nField yang terisi:\n• Nama, Deskripsi, Keywords, SEO\n• Tipe, Brand, Spesifikasi\n• Closing WhatsApp 082122154618\n\nReview dulu sebelum simpan. Anda bisa edit manual jika perlu.')
      }
    } catch (e: any) {
      alert('❌ Error: ' + e.message)
    } finally {
      setAiContentLoading(false)
    }
  }

  // Generate mockup images with AI
  const generateMockup = async () => {
    if (!form.name.trim()) {
      alert('❌ Isi Nama Produk + Kategori dulu sebelum generate mockup')
      return
    }
    setAiMockupLoading(true)
    setAiMockups([])
    try {
      const res = await fetch('/api/ai/image-mockup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageUrl: form.imageUrl,
          productName: form.name,
          category: categories.find(c => c.id === Number(form.categoryId))?.name || '',
          style: aiMockupStyle,
        }),
      })
      const data = await parseResponseSafe(res)
      if (!data) {
        alert('❌ ' + friendlyResponseError(res, null, 'Server tidak membalas JSON — coba lagi sebentar'))
        return
      }
      if (!res.ok) {
        alert('❌ ' + friendlyResponseError(res, data, 'Gagal generate mockup'))
        return
      }
      setAiMockups(data.mockups || [])
      if (data.message) {
        // toast info
      }
    } catch (e: any) {
      alert('❌ Error: ' + e.message)
    } finally {
      setAiMockupLoading(false)
    }
  }

  const selectMockup = (url: string) => {
    if (url) {
      setForm(prev => ({ ...prev, imageUrl: url }))
      setAiMockups([])
      alert('✅ Mockup dipilih! URL gambar sudah diupdate.')
    }
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    // Price validation: allow Call/dash (price=0), only validate if manual
    if (priceType === 'manual' && (!form.price || form.price === '' || Number(form.price) <= 0)) {
      alert('❌ Harga wajib diisi (harus angka positif). Atau pilih CALL / Tanyakan / Diskusikan / Konsultasikan')
      return
    }
    setSaving(true)
    // 🌐 Sharing: sertakan pilihan website tujuan → parent onSave akan membuka
    // DistributeModal setelah produk master tersimpan (lihat onSave handler di atas).
    onSave({ ...form, distributeTargets: distributeTargets.length > 0 ? distributeTargets : undefined })
    setSaving(false)
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{product ? 'Edit Produk' : 'Tambah Produk Baru'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div className="flex gap-1 border-b mb-2 overflow-x-auto">
            {[
              { id: 'data', label: '📣 Data Produk' },
              { id: 'seo', label: '📈 SEO + AI' },
              { id: 'marketplace', label: '🔗 Marketplace' },
              { id: 'sharing', label: '🌐 Sharing' },
              { id: 'premium', label: '👑 Premium' },
              { id: 'status', label: '✅ Status' },
            ].map(t => (
              <button type="button" key={t.id} onClick={() => setTab(t.id as any)} className={`px-3 py-2 text-xs font-bold whitespace-nowrap border-b-2 transition-colors ${tab === t.id ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>{t.label}</button>
            ))}
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {tab === 'data' && (<>
            <div className="sm:col-span-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs">Nama Produk *</Label>
                <button
                  type="button"
                  onClick={generateContent}
                  disabled={aiContentLoading || !form.name.trim()}
                  className="flex items-center gap-1 text-[10px] bg-gradient-to-r from-purple-600 to-pink-600 text-white px-2 py-1 rounded hover:opacity-90 disabled:opacity-50"
                >
                  {aiContentLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                  Generate Konten AI
                </button>
              </div>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="mt-1" />
              <p className="text-[10px] text-purple-600 mt-1">
                💡 Isi nama produk + kategori dulu, lalu klik "Generate Konten AI" untuk auto-buat deskripsi, keyword, SEO, dan closing hook
              </p>
            </div>
            <div>
              <Label className="text-xs">Kategori *</Label>
              {!showNewCategory ? (
                <div className="flex gap-1 mt-1">
                  <Select value={form.categoryId} onValueChange={(v) => setForm({ ...form, categoryId: v })}>
                    <SelectTrigger className="flex-1"><SelectValue placeholder="Pilih kategori..." /></SelectTrigger>
                    <SelectContent>
                      {categories.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <button
                    type="button"
                    onClick={() => setShowNewCategory(true)}
                    className="text-[10px] bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700 whitespace-nowrap"
                    title="Tambah kategori baru"
                  >
                    + Baru
                  </button>
                </div>
              ) : (
                <div className="flex gap-1 mt-1">
                  <Input
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="Ketik nama kategori baru..."
                    className="flex-1 text-xs"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!newCategoryName.trim()) { alert('Nama kategori wajib diisi'); return }
                      try {
                        const res = await fetch('/api/categories', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ name: newCategoryName.trim() }),
                        })
                        const data = await res.json()
                        if (!res.ok) { alert('Error: ' + data.error); return }
                        // Add to categories list + set as selected
                        categories.push(data)
                        setForm({ ...form, categoryId: String(data.id) })
                        setShowNewCategory(false)
                        setNewCategoryName('')
                        alert('✅ Kategori baru ditambahkan: ' + data.name)
                      } catch (e: any) {
                        alert('❌ Error: ' + e.message)
                      }
                    }}
                    className="text-[10px] bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700 whitespace-nowrap"
                  >
                    ✓ Simpan
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowNewCategory(false); setNewCategoryName('') }}
                    className="text-[10px] bg-gray-400 text-white px-2 py-1 rounded hover:bg-gray-500"
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>
            <div>
              <Label className="text-xs">Stok</Label>
              <Input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">Harga *</Label>
              <div className="flex gap-1 mt-1">
                <Select value={priceType} onValueChange={(v) => {
                  setPriceType(v as any)
                  if (v === 'manual') setForm({ ...form, priceLabel: '' })
                  else setForm({ ...form, price: '0', priceLabel: ({ call: 'CALL', tanyakan: 'Tanyakan', diskusikan: 'Diskusikan', konsultasikan: 'Konsultasikan' } as any)[v as string] || '' })
                }}>
                  <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manual">Manual (angka)</SelectItem>
                    <SelectItem value="call">📞 CALL</SelectItem>
                    <SelectItem value="tanyakan">Tanyakan</SelectItem>
                    <SelectItem value="diskusikan">Diskusikan</SelectItem>
                    <SelectItem value="konsultasikan">Konsultasikan</SelectItem>
                  </SelectContent>
                </Select>
                {priceType === 'manual' ? (
                  <Input
                    type="number"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder="Rp..."
                    className="flex-1"
                  />
                ) : (
                  <div className="flex-1 flex items-center px-3 bg-orange-50 border border-orange-200 rounded text-orange-700 text-sm font-bold">
                    📞 {form.priceLabel || 'CALL'}
                  </div>
                )}
              </div>
            </div>
            <div>
              <Label className="text-xs">Harga Coret (Rp) — opsional</Label>
              <Input type="number" value={form.originalPrice} onChange={(e) => setForm({ ...form, originalPrice: e.target.value })} placeholder="Isi untuk tampilkan diskon" className="mt-1" />
              <p className="text-[10px] text-green-600 mt-0.5">
                💡 Isi harga coret LEBIH BESAR dari harga jual → otomatis tampil sebagai diskon di produk
              </p>
            </div>
            <div className="sm:col-span-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs flex items-center gap-1">
                  <ImageIcon className="h-3 w-3" /> Gambar Produk Utama
                </Label>
                <div className="flex gap-1">
                  <label
                    className="flex items-center gap-1 text-[10px] bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700 cursor-pointer"
                  >
                    {uploading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
                    {uploading ? 'Uploading...' : 'Upload dari PC'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={generateMockup}
                    disabled={aiMockupLoading || !form.name.trim()}
                    className="flex items-center gap-1 text-[10px] bg-gradient-to-r from-orange-500 to-red-500 text-white px-2 py-1 rounded hover:opacity-90 disabled:opacity-50"
                  >
                    {aiMockupLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Wand2 className="h-3 w-3" />}
                    Generate Mockup AI
                  </button>
                </div>
              </div>
              <Input value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="Upload dari PC, ketik URL, atau generate dengan AI" className="mt-1" />

              {/* Upload info */}
              <p className="text-[10px] text-blue-600 mt-1">
                💡 Klik "Upload dari PC" untuk pilih file gambar dari laptop. Format: JPG/PNG/WebP, max 5MB. Rekomendasi: 800×800px (1:1 square).
              </p>

              {/* AI Mockup Style Selector */}
              <div className="mt-2 flex items-center gap-2 flex-wrap">
                <span className="text-[10px] text-gray-500">Style mockup:</span>
                {(['studio', 'lifestyle', 'showcase', 'premium'] as const).map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setAiMockupStyle(s)}
                    className={`text-[10px] px-2 py-0.5 rounded border ${aiMockupStyle === s ? 'bg-orange-500 text-white border-orange-500' : 'bg-white text-gray-600 border-gray-300'}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-orange-600 mt-1">
                💡 Cukup isi Nama Produk + Kategori, lalu klik "Generate Mockup AI". AI akan buat 3 variasi foto produk profesional (Studio/Lifestyle/Premium) — siap pakai untuk e-commerce!
              </p>

              {/* AI Mockup Loading */}
              {aiMockupLoading && (
                <div className="mt-3 flex items-center gap-3 bg-orange-50 p-3 rounded border border-orange-200">
                  <Loader2 className="h-5 w-5 animate-spin text-orange-500" />
                  <div className="text-xs">
                    <div className="font-semibold text-orange-900">🎨 AI sedang membuat 3 mockup...</div>
                    <div className="text-orange-700 text-[10px]">Estimasi 30-90 detik. Style: {aiMockupStyle}</div>
                  </div>
                </div>
              )}

              {/* AI Mockup Results - 4 variations */}
              {aiMockups.length > 0 && !aiMockupLoading && (
                <div className="mt-3 bg-gradient-to-br from-orange-50 to-pink-50 p-3 rounded border border-orange-200">
                  <div className="text-xs font-semibold text-orange-900 mb-2">✨ 3 Mockup hasil AI — pilih salah satu:</div>
                  <div className="grid grid-cols-3 gap-2">
                    {aiMockups.map((m, i) => (
                      <div key={i} className="bg-white rounded-lg p-2 border border-orange-200">
                        {m.url ? (
                          <>
                            {}
                            <img src={m.url} alt={m.label} className="w-full aspect-square object-cover rounded mb-1" />
                            <div className="text-[10px] font-bold text-gray-900">{m.label}</div>
                            <div className="text-[9px] text-gray-500 mb-1 line-clamp-2">{m.description}</div>
                            <button
                              type="button"
                              onClick={() => selectMockup(m.url!)}
                              className="w-full text-[10px] bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700 flex items-center justify-center gap-1"
                            >
                              <Check className="h-2.5 w-2.5" /> Pakai
                            </button>
                          </>
                        ) : (
                          <div className="aspect-square flex items-center justify-center bg-gray-100 rounded">
                            <div className="text-[10px] text-red-500 text-center p-2">❌ Gagal<br />{m.error || 'Coba lagi'}</div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Existing image preview */}
              {form.imageUrl && !form.imageUrl.startsWith('data:') && (
                <div className="mt-2 flex items-center gap-3">
                  <img src={form.imageUrl} alt="" className="h-24 w-24 object-cover rounded border" />
                  <div className="text-[10px] text-gray-500">
                    <div>Preview 96×96px (thumbnail)</div>
                    <div className="mt-1">Rekomendasi: 800×800px (1:1 square)</div>
                  </div>
                </div>
              )}
              {form.imageUrl && form.imageUrl.startsWith('data:') && (
                <div className="mt-2 flex items-center gap-3 bg-green-50 p-2 rounded border border-green-200">
                  <img src={form.imageUrl} alt="" className="h-24 w-24 object-cover rounded border" />
                  <div className="text-[10px] text-green-700">
                    <div className="font-semibold">✅ Mockup AI aktif</div>
                    <div className="mt-1">Gambar tersimpan di database</div>
                  </div>
                </div>
              )}
              <ImageSizeGuide />
            </div>
            <div className="sm:col-span-2">
              <Label className="text-xs">Deskripsi Singkat</Label>
              <Textarea value={form.shortDesc} onChange={(e) => setForm({ ...form, shortDesc: e.target.value })} rows={2} className="mt-1" />
            </div>
            <div className="sm:col-span-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs">Deskripsi Lengkap (Deskripsi Produk)</Label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleDescriptionAI}
                    disabled={descAiLoading || !form.name.trim()}
                    title={String(form.description || '').trim() ? `Re-generate AI — variasi baru, beda dari isi sekarang (variasi ke-${descVariation + 1})` : 'Generate deskripsi produk dengan AI (anti-duplikat antar produk)'}
                    className="flex items-center gap-1 text-[10px] bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold px-2 py-1 rounded-full hover:opacity-90 disabled:opacity-50"
                  >
                    {descAiLoading ? <><Loader2 className="h-3 w-3 animate-spin" /> AI...</> : <><Wand2 className="h-3 w-3" /> {String(form.description || '').trim() ? '↻ Refresh' : '✨ SEO+AI'}</>}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const text = String(form.description || '')
                      if (!text.trim()) return
                      try { await navigator.clipboard.writeText(text) } catch {
                        try {
                          const ta = document.createElement('textarea')
                          ta.value = text
                          document.body.appendChild(ta)
                          ta.select()
                          document.execCommand('copy')
                          ta.remove()
                        } catch {}
                      }
                      setDescCopied(true)
                      setTimeout(() => setDescCopied(false), 1500)
                    }}
                    disabled={!String(form.description || '').trim()}
                    title="Copy isi deskripsi ke clipboard"
                    className="flex items-center gap-1 text-[10px] bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold px-2 py-1 rounded-full disabled:opacity-40"
                  >
                    <Copy className="h-3 w-3" /> {descCopied ? '✓ Tersalin' : 'Copy'}
                  </button>
                </div>
              </div>
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={5} className="mt-1" />
              <p className="text-[10px] text-purple-600 mt-1">
                💡 "✨ SEO+AI" / "↻ Refresh" membuat deskripsi baru yang berbeda dari produk lain (tiap klik = variasi berbeda) — hindari isi iklan yang sama persis.
              </p>
            </div>

            {/* Data CP (Contact Person) — untuk Kartu Nama Digital (/knd/[slug]).
                Tier KND: Basic (default) | Medium (isFeatured) | Premium (isPremium) | VIP (keduanya ON). */}
            <div className="sm:col-span-2 border-t pt-3 mt-1">
              <Label className="text-xs font-bold text-purple-700">📇 Data CP — Kartu Nama Digital (KND)</Label>
              <p className="text-[10px] text-gray-500 mt-0.5 mb-2">Isi data penjual untuk membuat KND produk ini (tampil di /knd/[slug]). Tier KND otomatis: Basic (default) → Medium (Featured ON) → Premium (Premium ON) → VIP (keduanya ON).</p>
              <div className="grid sm:grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">Nama CP</Label>
                  <Input value={form.cpNama} onChange={(e) => setForm({ ...form, cpNama: e.target.value })} placeholder="Nama penjual" className="mt-1" />
                </div>
                <div>
                  <Label className="text-xs">WhatsApp CP (62xxx)</Label>
                  <Input value={form.cpWhatsapp} onChange={(e) => setForm({ ...form, cpWhatsapp: e.target.value })} placeholder="62812xxxxxxx" className="mt-1" />
                </div>
                <div>
                  <Label className="text-xs">Nama Toko / Brand</Label>
                  <Input value={form.cpToko} onChange={(e) => setForm({ ...form, cpToko: e.target.value })} placeholder="Toko/brand CP" className="mt-1" />
                </div>
                <div>
                  <Label className="text-xs">Email</Label>
                  <Input value={form.cpEmail} onChange={(e) => setForm({ ...form, cpEmail: e.target.value })} placeholder="email@contoh.com" className="mt-1" />
                </div>
                {/* cpEcommerce & cpSosmed → tab Marketplace (IDENTIK Ruang Iklan) */}
                <div>
                  <Label className="text-xs">Lokasi / Kota</Label>
                  <Input value={form.cpLokasi} onChange={(e) => setForm({ ...form, cpLokasi: e.target.value })} placeholder="Jakarta, Bekasi, ..." className="mt-1" />
                </div>
                <div>
                  <Label className="text-xs">Catatan CP</Label>
                  <Input value={form.cpCatatan} onChange={(e) => setForm({ ...form, cpCatatan: e.target.value })} placeholder="Catatan dari CP" className="mt-1" />
                </div>
              </div>
            </div>

            {/* New fields: Tipe, Brand */}
            <div>
              <Label className="text-xs">Tipe Produk</Label>
              <Input value={form.tipe} onChange={(e) => setForm({ ...form, tipe: e.target.value })} placeholder="Contoh: Elektronik, Jasa, Fashion" className="mt-1" />
              <p className="text-[10px] text-gray-500 mt-0.5">Auto-isi oleh AI Generate</p>
            </div>
            <div>
              <Label className="text-xs">Brand / Merk</Label>
              <Input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="Contoh: Hikvision, Panasonic, OEM" className="mt-1" />
              <p className="text-[10px] text-gray-500 mt-0.5">Auto-isi oleh AI Generate</p>
            </div>

            {/* Spesifikasi */}
            <div className="sm:col-span-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs">Spesifikasi Produk</Label>
                <div className="flex gap-1 flex-wrap">
                  {/* Tombol Cari Spec di Google */}
                  <button
                    type="button"
                    onClick={() => {
                      const query = encodeURIComponent(`${form.tipe || ''} ${form.brand || ''} ${form.name}`.trim() + ' specifications features specs datasheet')
                      window.open(`https://www.google.com/search?q=${query}`, '_blank', 'noopener')
                    }}
                    disabled={!form.name.trim()}
                    className="flex items-center gap-1 text-[10px] bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700 disabled:opacity-50"
                    title="Buka Google dengan query spesifikasi produk"
                  >
                    🔍 Cari Spec di Google
                  </button>
                  {/* Tombol Cari di YouTube */}
                  <button
                    type="button"
                    onClick={() => {
                      const query = encodeURIComponent(`${form.tipe || ''} ${form.brand || ''} ${form.name}`.trim() + ' review spec')
                      window.open(`https://www.youtube.com/results?search_query=${query}`, '_blank', 'noopener')
                    }}
                    disabled={!form.name.trim()}
                    className="flex items-center gap-1 text-[10px] bg-red-600 text-white px-2 py-1 rounded hover:bg-red-700 disabled:opacity-50"
                    title="Cari review produk di YouTube"
                  >
                    📺 Review YouTube
                  </button>
                  {/* Tombol Cari di Tokopedia */}
                  <button
                    type="button"
                    onClick={() => {
                      const query = encodeURIComponent(`${form.tipe || ''} ${form.brand || ''} ${form.name}`.trim())
                      window.open(`https://www.tokopedia.com/search?st=product&q=${query}`, '_blank', 'noopener')
                    }}
                    disabled={!form.name.trim()}
                    className="flex items-center gap-1 text-[10px] bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700 disabled:opacity-50"
                    title="Cari spec dari seller Tokopedia"
                  >
                    🛒 Tokopedia
                  </button>
                  {/* Tombol Copy Template Spec */}
                  <button
                    type="button"
                    onClick={() => {
                      const template = `• Tipe: ${form.tipe || '[isi tipe]'}
• Brand: ${form.brand || '[isi brand]'}
• Nama Produk: ${form.name || '[isi nama]'}
• Kategori: ${categories.find(c => c.id === Number(form.categoryId))?.name || '[isi kategori]'}
• [Fitur 1]: 
• [Fitur 2]: 
• [Fitur 3]: 
• [Fitur 4]: 
• Dimensi (W x H x D): 
• Berat: 
• Warna: 
• Material: 
• Power: 
• Kondisi: Baru
• Garansi: 1 Tahun Resmi
• Stok: Ready
• Pengiriman: Se-Indonesia (JNE, J&T, SiCepat, AnterAja)
• Lokasi: Bekasi, Indonesia
• Pembayaran: Transfer Bank`
                      navigator.clipboard.writeText(template)
                      alert('✅ Template spec disalin ke clipboard!\n\nPaste di field Spesifikasi, lalu edit sesuai data dari internet.')
                    }}
                    className="flex items-center gap-1 text-[10px] bg-gray-600 text-white px-2 py-1 rounded hover:bg-gray-700"
                    title="Copy template spec ke clipboard"
                  >
                    📋 Copy Template
                  </button>
                </div>
              </div>
              <Textarea value={form.spesifikasi} onChange={(e) => setForm({ ...form, spesifikasi: e.target.value })} rows={8} placeholder="Daftar spesifikasi teknis produk. Klik 'Cari Spec di Google' untuk cari data real, lalu copy-paste ke sini." className="mt-1 font-mono text-xs" />
              <p className="text-[10px] text-blue-600 mt-1">
                💡 <strong>Cara dapat spec real:</strong> Klik "🔍 Cari Spec di Google" → buka website resmi/seller → copy spec → paste ke sini. Atau klik "📋 Copy Template" untuk template kosong.
              </p>
            </div>

            {/* WhatsApp Closing */}
            <div className="sm:col-span-2">
              <Label className="text-xs flex items-center gap-1">
                💬 Closing WhatsApp
              </Label>
              <Textarea value={form.whatsappClosing} onChange={(e) => setForm({ ...form, whatsappClosing: e.target.value })} rows={3} placeholder="Closing yang menampilkan nomor WhatsApp 082122154618 (auto-isi oleh AI)" className="mt-1" />
              <p className="text-[10px] text-green-600 mt-0.5">
                💡 Closing ini menampilkan nomor WhatsApp <strong>082122154618</strong> — auto-generated oleh AI
              </p>
            </div>

            {/* Video URL — YouTube/Vimeo */}
            <div className="sm:col-span-2">
              <Label className="text-xs flex items-center gap-1">
                📹 URL Video Produk (opsional)
              </Label>
              <Input
                value={form.videoUrl}
                onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
                placeholder="https://www.youtube.com/watch?v=xxx atau https://vimeo.com/xxx"
                className="mt-1 text-xs"
              />
              <p className="text-[10px] text-blue-600 mt-0.5">
                💡 Paste link YouTube atau Vimeo. Video akan tampil di detail produk dengan lazy-load (tidak bikin lemot). Customer klik play → video baru load.
              </p>
            </div>

            <div>
              <Label className="text-xs">Lokasi</Label>
              <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="mt-1" />
            </div>
            </>)}
            {tab === 'seo' && (<>
            <div className="sm:col-span-2 bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-lg p-2 flex items-center justify-between gap-2">
              <span className="text-[10px] text-purple-800 flex-1">💡 Klik tombol kanan untuk auto-buat SEO Title/Description/Keywords + closing hook dari Nama Produk + Kategori.</span>
              <button type="button" onClick={generateContent} disabled={aiContentLoading || !form.name.trim()} className="flex items-center gap-1 text-[10px] bg-gradient-to-r from-purple-600 to-pink-600 text-white px-2 py-1 rounded hover:opacity-90 disabled:opacity-50 whitespace-nowrap">
                {aiContentLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />} Generate SEO AI
              </button>
            </div>
            <div>
              <Label className="text-xs">Keywords (SEO)</Label>
              <Input value={form.keywords} onChange={(e) => setForm({ ...form, keywords: e.target.value })} maxLength={5000} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">SEO Title</Label>
              <Input value={form.seoTitle} onChange={(e) => setForm({ ...form, seoTitle: e.target.value })} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">SEO Description</Label>
              <Input value={form.seoDescription} onChange={(e) => setForm({ ...form, seoDescription: e.target.value })} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">SEO H1 (opsional)</Label>
              <Input value={form.seoH1} onChange={(e) => setForm({ ...form, seoH1: e.target.value })} placeholder={form.name || 'Kosongkan untuk pakai Nama Produk'} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">SEO H2 (sub-heading deskripsi)</Label>
              <Input value={form.seoH2} onChange={(e) => setForm({ ...form, seoH2: e.target.value })} placeholder="mis. Detail & Keunggulan Produk" className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">SEO H3 (trust badges heading)</Label>
              <Input value={form.seoH3} onChange={(e) => setForm({ ...form, seoH3: e.target.value })} placeholder="mis. Kenapa Belanja di SGM?" className="mt-1" />
            </div>
            <div className="sm:col-span-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs">SEO Keywords List (ratusan keyword — hide/unhide)</Label>
                <button
                  type="button"
                  onClick={async () => {
                    if (!form.name.trim()) { alert('❌ Isi Nama Produk dulu'); return }
                    try {
                      const catName = categories.find(c => c.id === Number(form.categoryId))?.name || ''
                      const res = await fetch('/api/products/generate-keywords', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ name: form.name, brand: form.brand, tipe: form.tipe, category: catName, location: form.location, judul: form.seoTitle, deskripsi: form.description }),
                      })
                      const data = await res.json()
                      if (!res.ok) { alert('❌ ' + (data.error || 'Gagal generate')); return }
                      setForm({ ...form, seoKeywordsList: data.keywords })
                      alert(`✨ ${data.count} keyword SEO di-generate!\n\nAktifkan "Tampilkan Keywords di halaman produk" untuk unhide (tampil di page produk).`)
                    } catch (e: any) {
                      alert('❌ ' + e.message)
                    }
                  }}
                  className="text-xs bg-purple-600 hover:bg-purple-700 text-white px-2 py-1 rounded font-semibold"
                >
                  ⚡ Generate Keywords
                </button>
              </div>
              <Textarea value={form.seoKeywordsList} onChange={(e) => setForm({ ...form, seoKeywordsList: e.target.value })} rows={5} maxLength={200000} placeholder="Klik 'Generate Keywords' untuk auto-generate 5000 keyword SEO (sesuai judul + isi produk + modifier termurah/terdekat/strategis/lokasi). Pisahkan koma. Bisa edit manual. Scroll untuk lihat semua." className="mt-1 text-xs font-mono" />
              {form.seoKeywordsList && (
                <p className="text-[10px] text-gray-500 mt-1">{form.seoKeywordsList.split(',').filter(Boolean).length} keyword terisi</p>
              )}
              <label className="flex items-center gap-2 text-xs mt-2">
                <Switch checked={form.seoKeywordsVisible} onCheckedChange={(v) => setForm({ ...form, seoKeywordsVisible: v })} />
                Tampilkan Keywords di halaman produk (unhide)
              </label>
            </div>
            </>)}
            {tab === 'marketplace' && (<>
            <div className="sm:col-span-2">
              <Label className="text-xs">Marketplace (Shopee/Tokopedia/TikTok)</Label>
              <Input value={form.cpEcommerce} onChange={(e) => setForm({ ...form, cpEcommerce: e.target.value })} placeholder="https://shopee.co.id/..." className="mt-1" />
              <p className="text-[10px] text-gray-500 mt-0.5">Link toko marketplace. Tampil di KND + detail produk.</p>
            </div>
            <div className="sm:col-span-2">
              <Label className="text-xs">Sosmed (IG/FB/TikTok)</Label>
              <Input value={form.cpSosmed} onChange={(e) => setForm({ ...form, cpSosmed: e.target.value })} placeholder="https://instagram.com/..." className="mt-1" />
              <p className="text-[10px] text-gray-500 mt-0.5">Link sosmed penjual/brand.</p>
            </div>
            </>)}
            {tab === 'premium' && (<>
            <div className="sm:col-span-2 bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 rounded-lg p-3">
              <Label className="text-xs font-bold text-amber-800">👑 Paket Produk</Label>
              <p className="text-[10px] text-amber-700 mt-0.5 mb-2">Pilih paket: Gratis (default) → Featured (unggulan) → Premium (prioritas).</p>
              <div className="grid grid-cols-3 gap-2">
                <button type="button" onClick={() => setForm({ ...form, isFeatured: false, isPremium: false })} className={`p-2 rounded-lg border-2 text-xs font-bold ${!form.isFeatured && !form.isPremium ? 'border-gray-600 bg-gray-100' : 'border-gray-200'}`}>Gratis</button>
                <button type="button" onClick={() => setForm({ ...form, isFeatured: true, isPremium: false })} className={`p-2 rounded-lg border-2 text-xs font-bold ${form.isFeatured && !form.isPremium ? 'border-blue-600 bg-blue-50' : 'border-gray-200'}`}>⭐ Featured</button>
                <button type="button" onClick={() => setForm({ ...form, isFeatured: false, isPremium: true })} className={`p-2 rounded-lg border-2 text-xs font-bold ${form.isPremium ? 'border-amber-600 bg-amber-50' : 'border-gray-200'}`}>👑 Premium</button>
              </div>
            </div>
            <div className="sm:col-span-2 flex gap-6 pt-2">
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={form.isFeatured} onCheckedChange={(v) => setForm({ ...form, isFeatured: v })} />
                Produk Unggulan (Featured)
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={form.isPremium} onCheckedChange={(v) => setForm({ ...form, isPremium: v })} />
                Premium (prioritas)
              </label>
            </div>
            </>)}
            {tab === 'status' && (<>
            <div className="sm:col-span-2">
              <Label className="text-xs">Status Produk</Label>
              <div className="mt-2">
                <label className="flex items-center gap-2 text-sm">
                  <Switch checked={form.isActive} onCheckedChange={(v) => setForm({ ...form, isActive: v })} />
                  Aktif (tampil di toko)
                </label>
              </div>
              <p className="text-[10px] text-gray-500 mt-2">Nonaktif = sembunyikan dari toko (soft delete). Produk tetap di DB + bisa diaktifkan lagi kapan saja.</p>
            </div>
            </>)}
            {/* 🌐 SHARING (Master-Slave antar website) — hanya saat input produk BARU.
                Produk ini jadi MASTER di website SGM; centang website tujuan untuk
                membuat SLAVE otomatis setelah simpan (DistributeModal terbuka,
                SEO+AI tiap website digenerate terpisah supaya tidak duplicate content). */}
            {tab === 'sharing' && (
              !product ? (<>
                <div className="sm:col-span-2 bg-indigo-50 border border-indigo-100 rounded-lg p-3">
                  <p className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                    👑 Master-Slave: bagikan produk ini ke website lain
                  </p>
                  <p className="text-[11px] text-gray-600 mt-1 leading-relaxed">
                    Produk yang sedang Anda input ini akan menjadi <b>MASTER</b> (👑) di website SGM.
                    Centang website tujuan untuk menjadikannya <b>SLAVE</b> (🔗) — produk muncul di
                    semua website walau input sekali. Setelah Simpan, dialog distribusi terbuka untuk
                    konfirmasi; SEO+AI tiap website bisa digenerate terpisah supaya tidak duplicate content.
                  </p>
                  <div className="mt-3 space-y-1.5">
                    {DISTRIBUTE_TARGETS.map(t => (
                      <label key={t.id} className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2 cursor-pointer hover:bg-gray-50 bg-white">
                        <input type="checkbox" checked={distributeTargets.includes(t.id)} onChange={() => setDistributeTargets(prev => prev.includes(t.id) ? prev.filter(x => x !== t.id) : [...prev, t.id])} className="accent-indigo-600" />
                        <span className="text-xs font-semibold text-gray-800">{t.icon} {t.label}</span>
                      </label>
                    ))}
                  </div>
                  {distributeTargets.length > 0 && (
                    <p className="text-[10px] text-indigo-700 mt-2">✓ Setelah Simpan, dialog "Tarik ke Website Lain" terbuka otomatis untuk {distributeTargets.length} website: {distributeTargets.map(id => DISTRIBUTE_TARGETS.find(t => t.id === id)?.label).join(', ')}</p>
                  )}
                </div>
              </>) : (<>
                <div className="sm:col-span-2 bg-amber-50 border border-amber-100 rounded-lg p-3">
                  <p className="text-xs font-bold text-amber-900">🌐 Sharing produk yang sudah ada</p>
                  <p className="text-[11px] text-gray-600 mt-1 leading-relaxed">
                    Produk sudah tersimpan. Gunakan tombol <b>Tarik ke Website Lain</b> (🔍 ikon rantai di
                    kartu produk) untuk menjadikan master/slave — pilihan ini hanya muncul saat input
                    produk baru, karena master didefinisikan saat produk pertama dibuat.
                  </p>
                </div>
              </>)
            )}
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Batal</Button>
          <Button onClick={submit} disabled={saving} className="bg-brand hover:bg-brand-dark text-white">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
