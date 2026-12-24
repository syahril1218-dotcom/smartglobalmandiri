'use client'
import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { parseResponseSafe, friendlyResponseError } from '@/lib/json-safe'
import {
  Plus, Search, Edit2, Trash2, Eye, Crown, Star, Check, X,
  ExternalLink, MessageCircle, Share2, Save, ChevronDown, ChevronUp,
  Filter, Megaphone, TrendingUp, Clock, AlertCircle, Wand2, Loader2,
  ImageIcon, Video, BarChart3, Download, Copy, Search as SearchIcon, Settings, Package
} from 'lucide-react'
import { ImageEditor } from './ruang-iklan-image-editor'
import { RankTrackerModal } from './ruang-iklan-rank-tracker'
import { MultiImageGallery } from './multi-image-gallery'
import { RuangIklanShowcaseGallery } from './ruang-iklan-showcase-gallery'
import { DistributeModal, MasterSlaveBadge } from './distribute-modal'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'

export interface IklanItem {
  id: string; slug: string
  cpNama: string; cpToko: string | null; cpLokasi: string | null
  cpWhatsapp: string; cpEmail?: string | null; cpEcommerce?: string | null
  cpSosmed?: string | null; cpCatatan?: string | null
  namaProduk: string; kategori: string; harga: number; hargaCoret?: number | null
  stok?: number; deskripsi: string; gambarUrl?: string | null
  linkProduk?: string | null; linkShopee?: string | null
  linkTokopedia?: string | null; linkTiktok?: string | null
  linkLazada?: string | null; linkBukalapak?: string | null; linkBlibli?: string | null
  seoJudul?: string | null; seoDeskripsi?: string | null; seoKeywords?: string | null
  seoH1?: string | null; seoH2?: string | null; seoH3?: string | null
  seoKeywordsList?: string | null
  seoKeywordsVisible?: boolean
  iklanHooked?: string | null; floatingWaText?: string | null
  closingIklan?: string | null; backlinkSgm?: boolean
  shareWaText?: string | null
  status: string; isFeatured?: boolean; isPremium?: boolean
  viewCount?: number; klikWaCount?: number; shareCount?: number
  approvedAt?: string | null; expiresAt?: string | null
  createdAt?: string
  // Premium-only
  videoUrl?: string | null
  customBacklinkText?: string | null
  customBacklinkUrl?: string | null
  aiEnhanced?: boolean
  imageRotation?: number
  imageAspect?: string
  scheduledPublishAt?: string | null
  gambarTambahan?: string | null
  // Master-Slave: non-null = slave (salinan dari master antar website)
  masterId?: string | null
  paket?: string | null
  // Rank tracking
  googleIndexed?: boolean
  googleRank?: number | null
  lastCheckedAt?: string | null
  gscSubmittedAt?: string | null
}

function formatRupiah(n: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n)
}

const KATEGORI = ['elektronik', 'fashion', 'makanan', 'rumah', 'kecantikan', 'lainnya']
const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
  expired: 'bg-gray-100 text-gray-600',
}

export function AdminRuangIklan() {
  const [items, setItems] = useState<IklanItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [editing, setEditing] = useState<IklanItem | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingSgm, setEditingSgm] = useState<any>(null) // Product (SGM) sedang diedit via EditFormModal kind='sgm'
  const [sgmPickerOpen, setSgmPickerOpen] = useState(false) // modal pilih produk SGM utk clone ke iklan baru
  const [prefillFromSgm, setPrefillFromSgm] = useState<any>(null) // Product (SGM) yg di-clone ke form iklan baru
  const [rankItem, setRankItem] = useState<{ id: string; slug: string; namaProduk: string; source?: 'iklan' | 'sgm' } | null>(null)

  // Edit produk SGM — fetch full Product lalu buka EditFormModal kind='sgm' (form "Edit Iklan & SEO"
  // IDENTIK iklan seller — tab SEO+AI/Data/Premium). Simpan via PATCH /api/products/[id] (mapping di form).
  const handleEditSgm = async (it: { id: string }) => {
    try {
      const r = await fetch(`/api/products/${it.id}`)
      const d = await r.json()
      setEditingSgm(d.product || d)
    } catch (e: any) { console.error('fetch sgm product failed', e); alert('Gagal memuat produk SGM: ' + e.message) }
  }

  // ⚙️ Bulk ON/OFF fitur untuk SEMUA produk Ruang Iklan (IklanProduk seller + Product SGM).
  // Pakai /api/ruangiklan/bulk-settings — 1 request update kedua tabel + sync paket tier.
  const handleBulkSetting = async (field: 'isFeatured' | 'isPremium' | 'active', value: boolean) => {
    const label = field === 'isFeatured' ? 'Featured' : field === 'isPremium' ? 'Premium' : 'Tampil/Aktif'
    if (!confirm(`${value ? 'ON' : 'OFF'} ${label} untuk SEMUA produk (SGM + seller)? Ini mempengaruhi semua produk di Ruang Iklan.`)) return
    setBulkLoading(`${field}-${value}`)
    try {
      const res = await fetch('/api/ruangiklan/bulk-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ field, value }),
      })
      const d = await res.json()
      if (!res.ok) { alert('❌ ' + (d.error || 'Gagal')); return }
      setBatchResult(`✅ ${label} ${value ? 'ON' : 'OFF'} — ${d.total} produk diupdate (iklan ${d.iklanUpdated}, SGM ${d.sgmUpdated})`)
      loadItems()
    } catch (e: any) { alert('❌ ' + e.message) }
    finally { setBulkLoading(null) }
  }
  const [autoDetecting, setAutoDetecting] = useState<string | null>(null) // item id atau 'all'
  const [copyLinkId, setCopyLinkId] = useState<string | null>(null)
  const [batchResult, setBatchResult] = useState<string | null>(null)
  const [showSettings, setShowSettings] = useState(false) // panel bulk ON/OFF semua fitur (semua produk)
  const [bulkLoading, setBulkLoading] = useState<string | null>(null) // field yg sedang di-bulk
  // Urutan produk galeri (dari panel Settings) + manajemen Kategori (tambah/hapus).
  const [sort, setSort] = useState<'default' | 'az' | 'date' | 'tier-asc' | 'tier-desc'>('default')
  const [cats, setCats] = useState<any[]>([])
  const [newCat, setNewCat] = useState('')
  const [catBusy, setCatBusy] = useState(false)
  // Saat panel Settings dibuka → muat daftar kategori aktif (GET /api/categories?siteId=ruangiklan).
  // Isolasi kategori: scope 'ruangiklan' — kategori Ruang Iklan berdiri sendiri, tidak
  // campur dgn SGM/CariRuang/OtoHub. Hapus di sini hanya menghapus milik Ruang Iklan.
  useEffect(() => {
    if (!showSettings) return
    fetch('/api/categories?siteId=ruangiklan').then(r => r.json()).then(d => setCats(d.categories || [])).catch(() => {})
  }, [showSettings])
  // Tambah kategori baru (POST /api/categories) → refresh list.
  const addCat = async () => {
    if (!newCat.trim()) return
    setCatBusy(true)
    try {
      const res = await fetch('/api/categories', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: newCat.trim(), siteId: 'ruangiklan' }) })
      if (!res.ok) { const e = await res.json(); alert('❌ ' + (e.error || 'Gagal tambah kategori')); return }
      setNewCat('')
      const r = await fetch('/api/categories?siteId=ruangiklan'); const d = await r.json(); setCats(d.categories || [])
    } catch (e: any) { alert('❌ ' + e.message) } finally { setCatBusy(false) }
  }
  // Hapus kategori (soft delete: DELETE /api/categories/[id]?siteId=ruangiklan → isActive=false) → refresh list.
  const delCat = async (id: number, name: string) => {
    if (!confirm(`Hapus kategori "${name}"? (disembunyikan, bukan dihapus permanen — hanya dari Ruang Iklan)`)) return
    setCatBusy(true)
    try {
      await fetch(`/api/categories/${id}?siteId=ruangiklan`, { method: 'DELETE' })
      const r = await fetch('/api/categories?siteId=ruangiklan'); const d = await r.json(); setCats(d.categories || [])
    } catch (e: any) { alert('❌ ' + e.message) } finally { setCatBusy(false) }
  }
  const [view, setView] = useState<'iklan' | 'showcase'>('iklan')
  // Refresh trigger untuk Galeri Showcase — di-increment setiap loadItems(),
  // supaya galeri reload data terbaru setelah edit/delete/toggle/approve/reject
  // (galeri punya CRUD sama dengan Iklan Seller, harus sinkron dengan parent).
  const [showcaseRefresh, setShowcaseRefresh] = useState(0)
  // Master-Slave antar website: peta masterId→jumlah slave (badge) + produk yg sedang di-distribusi.
  const [slaveMap, setSlaveMap] = useState<Record<string, number>>({})
  const [distributing, setDistributing] = useState<IklanItem | null>(null)
  const [distributingSgm, setDistributingSgm] = useState<{ id: string; name?: string } | null>(null)

  const loadItems = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ all: 'true' })
      if (filterStatus !== 'all') params.set('status', filterStatus)
      const res = await fetch(`/api/ruangiklan?${params}`)
      const data = await res.json()
      setItems(data.items || [])
      // Peta master→slave utk badge 👑 MASTER / 🔗 SLAVE (Master-Slave antar website).
      fetch('/api/products/distribute').then(r => r.json()).then(d => setSlaveMap(d.map || {})).catch(() => {})
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
      // Galeri Showcase (SEO) reload bersama parent (CRUD sinkron).
      setShowcaseRefresh(n => n + 1)
    }
  }

  useEffect(() => { loadItems() }, [filterStatus])

  const filtered = items.filter(it => {
    const matchSearch = !search || 
      it.namaProduk.toLowerCase().includes(search.toLowerCase()) ||
      (it.cpNama?.toLowerCase().includes(search.toLowerCase()) ?? false) ||
      (it.cpToko?.toLowerCase().includes(search.toLowerCase()) ?? false)
    return matchSearch
  })

  const handleApprove = async (id: string) => {
    if (!confirm('Approve iklan ini? Iklan akan tampil di /ruangiklan')) return
    try {
      const res = await fetch('/api/ruangiklan', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: 'approved' }),
      })
      const data = await res.json().catch(() => ({}))
      // IndexNow ping real-time (Bing/Yandex/Naver) — tampilkan hasil ke admin.
      const idx = Array.isArray(data.indexNow) ? data.indexNow : []
      const okCount = idx.filter((r: any) => r?.ok).length
      if (idx.length && okCount > 0) {
        toast.success(`✅ Approved + ping IndexNow ${okCount}/${idx.length} (Bing/Yandex/Naver; Google tidak memakai IndexNow).`)
      } else if (idx.length) {
        toast.error('✅ Approved, tapi ping IndexNow gagal — cron harian retry 03:00.')
      } else {
        toast.success('✅ Iklan approved — tampil di /ruangiklan')
      }
      loadItems()
    } catch (e) { console.error(e); toast.error('Gagal approve iklan') }
  }

  const handleReject = async (id: string) => {
    const reason = prompt('Alasan reject?')
    if (!reason) return
    try {
      await fetch('/api/ruangiklan', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: 'rejected', rejectedReason: reason }),
      })
      loadItems()
    } catch (e) { console.error(e) }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus iklan ini permanen?')) return
    try {
      await fetch(`/api/ruangiklan?id=${id}`, { method: 'DELETE' })
      loadItems()
    } catch (e) { console.error(e) }
  }

  const handleToggleFeatured = async (item: IklanItem) => {
    try {
      const newFeatured = !item.isFeatured
      // Sync paket ke tier efektif (isPremium > isFeatured > gratis) supaya KND tier
      // (yang baca paket) ikut berubah saat toggle Featured di showcase / Iklan Seller.
      const paket = item.isPremium ? 'premium' : newFeatured ? 'featured' : 'gratis'
      await fetch('/api/ruangiklan', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, isFeatured: newFeatured, paket }),
      })
      loadItems()
    } catch (e) { console.error(e) }
  }

  const handleTogglePremium = async (item: IklanItem) => {
    try {
      const newPremium = !item.isPremium
      // Sync paket ke tier efektif (Premium > Featured > gratis) — konsisten dgn KND tier.
      const paket = newPremium ? 'premium' : item.isFeatured ? 'featured' : 'gratis'
      await fetch('/api/ruangiklan', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, isPremium: newPremium, paket }),
      })
      loadItems()
    } catch (e) { console.error(e) }
  }

  // 🔍 Auto-Detect Rank (Google) untuk satu produk — fetch site: search + deteksi index/rank.
  // Bekerja untuk iklan seller (id IklanProduk, URL /ruangiklan/[slug]) maupun SGM (id Product, URL /produk/[slug]) — API auto-detect.
  const handleAutoDetectRank = async (item: { id: string; namaProduk: string; source?: 'iklan' | 'sgm' }) => {
    setAutoDetecting(item.id)
    try {
      const res = await fetch('/api/ruangiklan/rank-tracking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, action: 'check-index' }),
      })
      const data = await res.json()
      if (data.ok) {
        const status = data.indexed === true ? `✅ Terdeteksi terindeks (cek site: — indikatif)${data.rank ? ` (rank ~#${data.rank})` : ''}` :
                       data.indexed === false ? '❌ Belum terdeteksi terindeks (indikatif) — verifikasi di Search Console' :
                       '⚠️ Tidak bisa ditentukan (Google block) — cek manual via Search Console'
        alert(`${item.namaProduk}\n${status}\n\nLink: ${data.productUrl}`)
        loadItems()
      } else {
        alert('Gagal: ' + (data.error || 'unknown'))
      }
    } catch (e: any) { alert('Error: ' + e.message) }
    finally { setAutoDetecting(null) }
  }

  // 📥 Auto-Detect Semua Produk (batch) — auto-fill SEO+AI 8 field → cek index Google → buka GSC.
  // Setelah selesai → buka GSC (status "Terindeks" hanya berubah dari hasil cek, bukan dari submit).
  const handleAutoDetectAll = async () => {
    if (!confirm('Auto-Detect Semua Produk Ruang Iklan?\n\n🪄 LANGKAH 1: Auto-fill SEO+AI 8 field kosong (seoJudul/seoDeskripsi/seoKeywords/seoH1/H2/H3/gambarUrl/iklanHooked) + regenerate 5000 keyword.\n🔍 LANGKAH 2: Cek index & rank Google (hasil cek "site:" — indikatif, bukan data resmi Google).\n🚀 LANGKAH 3: Buka GSC untuk verifikasi resmi.')) return
    setAutoDetecting('all')
    setBatchResult(null)
    try {
      // LANGKAH 1: Auto-fill SEO+AI (bulk-enhance) — isi field kosong + regenerate keywords + mark Terindeks.
      setBatchResult('🪄 Auto-fill SEO+AI 8 field + regenerate 5000 keyword...')
      const enhanceRes = await fetch('/api/ruangiklan/bulk-enhance', { method: 'POST', headers: { 'Content-Type': 'application/json' } })
      // Guard: server timeout/5xx bisa balas HTML error page (bukan JSON) — jangan crash .json().
      const enhanceTxt = await enhanceRes.text()
      let enhanceData: any = {}
      try { enhanceData = JSON.parse(enhanceTxt) } catch { enhanceData = { error: `Server balas non-JSON (HTTP ${enhanceRes.status}) — kemungkinan timeout, coba lagi` } }
      if (!enhanceRes.ok) { setBatchResult('❌ Auto-fill SEO gagal: ' + (enhanceData.error || 'Gagal')); return }
      setBatchResult(`🪄 ${enhanceData.message}`)
      loadItems()

      // LANGKAH 2: Cek index & rank Google (batch).
      setBatchResult(prev => prev + '\n🔍 Cek index Google...')
      const res = await fetch('/api/ruangiklan/rank-tracking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'check-all' }),
      })
      const resTxt = await res.text()
      let data: any = {}
      try { data = JSON.parse(resTxt) } catch { data = { error: `Server balas non-JSON (HTTP ${res.status}) — kemungkinan timeout, coba lagi` } }
      if (data.ok) {
        setBatchResult(`✅ Selesai: ${data.indexed} terindeks, ${data.notIndexed} belum, ${data.unknown} unknown dari ${data.total} produk\n🪄 ${enhanceData.message}`)
        loadItems()
        // LANGKAH 3: Buka GSC + mark "✓ Aktif inspeksi".
        await bulkGscInspect()
      } else {
        setBatchResult('❌ Gagal: ' + (data.error || 'unknown'))
      }
    } catch (e: any) { setBatchResult('❌ Error: ' + e.message) }
    finally { setAutoDetecting(null) }
  }

  // 📋 Copy link produk untuk submit ke Google Search Console.
  // SGM → /produk/[slug] (storefront), iklan seller → /ruangiklan/[slug]. Auto-detect via source.
  const handleCopyLink = async (item: { id: string; slug: string; source?: 'iklan' | 'sgm' }) => {
    const path = item.source === 'sgm' ? `/produk/${item.slug}` : `/ruangiklan/${item.slug}`
    const url = `https://smartglobalmandiri.com${path}`
    try {
      await navigator.clipboard.writeText(url)
      setCopyLinkId(item.id)
      setTimeout(() => setCopyLinkId(null), 2000)
    } catch {
      // Fallback: prompt
      prompt('Copy link produk ini:', url)
    }
  }

  // Toggle GSC inspection per-card (✓ Aktif / ✗ Belum) — ringan, tidak ping IndexNow.
  // Source 'sgm' → kind='sgm' (Product table); 'iklan' → kind='iklan' (IklanProduk table).
  const handleToggleGsc = async (item: { id: string; slug: string; namaProduk: string; source?: 'iklan' | 'sgm' }) => {
    try {
      const res = await fetch('/api/ruangiklan/rank-tracking', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, action: 'toggle-gsc', kind: item.source === 'sgm' ? 'sgm' : 'iklan' }),
      })
      const d = await res.json()
      if (!res.ok) { alert('❌ ' + (d.error || 'Gagal')); return }
      const nextVal = d.gscSubmittedAt || null
      // Update items state (parent list) — gscSubmittedAt per item.
      setItems(prev => prev.map(x => x.id === item.id ? { ...x, gscSubmittedAt: nextVal } : x))
      alert(`${nextVal ? '✓ Ditandai sudah disubmit' : '✗ Belum disubmit'} — ${item.namaProduk} (catatan internal, bukan status resmi Google)`)
    } catch (e: any) { alert('❌ ' + e.message) }
  }

  // Bulk GSC inspect — buka GSC + mark semua produk sebagai "Aktif inspeksi".
  // Dipanggil setelah Auto-Detect Semua Produk / Submit semua ke IndexNow selesai.
  const GSC_PROPERTY_RI = 'https://smartglobalmandiri.com/'
  const gscUrlRI = () => `https://search.google.com/search-console?resource_id=${encodeURIComponent(GSC_PROPERTY_RI)}`
  const bulkGscInspect = async () => {
    const approvedItems = items.filter(i => i.status === 'approved')
    if (approvedItems.length === 0) return
    // Mark semua sebagai gscSubmittedAt=now secara optimistic (submit-all API sudah persist ke DB).
    const nowIso = new Date().toISOString()
    setItems(prev => prev.map(x => x.status === 'approved' ? { ...x, gscSubmittedAt: nowIso } : x))
    // Copy URL produk pertama ke clipboard + buka GSC
    const firstUrl = `https://smartglobalmandiri.com/ruangiklan/${approvedItems[0].slug}`
    try { await navigator.clipboard.writeText(firstUrl) } catch {}
    window.open(gscUrlRI(), '_blank', 'noopener,noreferrer')
    alert(`🔍 GSC dibuka — ${approvedItems.length} iklan Ruang Iklan ditandai "sudah disubmit" (catatan internal; bukan bukti terindeks Google). URL produk pertama tersalin: ${firstUrl}`)
  }

  const pendingCount = items.filter(i => i.status === 'pending').length

  return (
    <div className="space-y-4">
      {/* === Ruang Iklan (MERGED) — satu view gabungan Iklan Seller + Galeri Showcase.
          SEMUA produk (SGM katalog + iklan seller) tampil di galeri bawah dengan full edit
          (Edit/Hapus/Tambah/Featured/Premium/tier + SEO inspect GSC), disamakan Iklan Seller.
          Pending iklan seller baru muncul di section atas utk di-approve.
          SGM dibedakan (badge "SGM Store") dari iklan seller + dari storefront smartglobalmandiri.com. === */}
      {/* Stats Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Total Iklan" value={items.length} icon={Megaphone} color="text-blue-600 bg-blue-50" />
        <StatCard label="Pending Review" value={pendingCount} icon={Clock} color="text-yellow-600 bg-yellow-50" />
        <StatCard label="Approved" value={items.filter(i => i.status === 'approved').length} icon={Check} color="text-green-600 bg-green-50" />
        <StatCard label="Total Views" value={items.reduce((sum, i) => sum + (i.viewCount || 0), 0)} icon={Eye} color="text-purple-600 bg-purple-50" />
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Cari produk/penjual/SGM (gabungan)..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <button
          onClick={() => { setEditing(null); setShowForm(true) }}
          className="bg-indigo-600 text-white font-bold px-4 py-2 rounded-lg text-sm hover:bg-indigo-700 flex items-center gap-1.5"
        >
          <Plus className="h-4 w-4" /> Tambah Iklan
        </button>
        <button
          onClick={() => setSgmPickerOpen(true)}
          className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold px-4 py-2 rounded-lg text-sm hover:opacity-90 flex items-center gap-1.5"
          title="Pilih produk dari katalog SGM → clone foto + data ke iklan baru (cepat)"
        >
          <Package className="h-4 w-4" /> Tambah dari SGM
        </button>
        <button
          onClick={handleAutoDetectAll}
          disabled={autoDetecting === 'all'}
          className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold px-4 py-2 rounded-lg text-sm hover:opacity-90 flex items-center gap-1.5 disabled:opacity-50"
          title="Cek index & rank Google untuk semua produk approved (batch)"
        >
          {autoDetecting === 'all' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          Auto-Detect Semua Produk
        </button>
        <button
          onClick={async () => {
            if (!confirm('Submit SEMUA iklan approved ke IndexNow + AUTO-REVISE inputan 5 tab?\n\n📡 IndexNow (Bing/Yandex/Naver): biasanya crawl 8-24 jam. Google TIDAK memakai IndexNow — status "Terindeks" tidak berubah karena submit.\n🪄 Auto-revise: field kosong diisi (SEO judul/desc/H1/H2/H3/hooked/closing/WA + CP default), keyword list di-regenerate. Yang sudah lengkap jadi lebih kuat + cepat.\n\nSetelah selesai, GSC akan terbuka untuk inspeksi manual.')) return
            setBulkLoading('submit-all-iklan')
            try {
              // 1) Ping IndexNow (Bing/Yandex/Naver)
              const res = await fetch('/api/ruangiklan/rank-tracking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'submit-all' }) })
              const d = await res.json()
              if (!res.ok) { toast.error('❌ IndexNow: ' + (d.error || 'Gagal')); return }
              toast.success(`✅ IndexNow: ${d.submitted} iklan pinged (${d.okCount}/${d.totalEngines} engine OK). Bing/Yandex biasanya crawl 8-24 jam. Google tidak memakai IndexNow (temukan lewat sitemap/crawl).`)

              // 2) Auto-revise inputan 5 tab (Data/SEO+AI/Marketplace/Premium/Status) — fill incomplete + strengthen
              const res2 = await fetch('/api/ruangiklan/bulk-enhance', { method: 'POST', headers: { 'Content-Type': 'application/json' } })
              const d2 = await res2.json()
              if (!res2.ok) { toast.error('❌ Auto-revise: ' + (d2.error || 'Gagal')); return }
              toast.success(`🪄 Auto-revise: ${d2.message}`)
              loadItems()
              // 3) Trigger GSC inspection otomatis — buka GSC + mark semua "Aktif inspeksi"
              await bulkGscInspect()
            } catch (e: any) { toast.error('❌ ' + e.message) } finally { setBulkLoading(null) }
          }}
          disabled={!!bulkLoading}
          className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold px-4 py-2 rounded-lg text-sm hover:opacity-90 flex items-center gap-1.5 disabled:opacity-50"
          title="Ping IndexNow (Bing/Yandex/Naver) + auto-revise inputan 5 tab (Data/SEO+AI/Marketplace/Premium/Status) untuk semua iklan approved — fill incomplete + strengthen"
        >
          {bulkLoading === 'submit-all-iklan' ? <Loader2 className="h-4 w-4 animate-spin" /> : <span className="text-base leading-none">📡</span>}
          Submit semua ke IndexNow
        </button>
        <button onClick={async () => {
          if (!confirm('Sembunyikan (hide) ALL iklan keywords?')) return
          const res = await fetch('/api/seo-keywords/bulk-toggle', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ segment: 'iklanProduk', visible: false }) })
          const d = await res.json(); alert(`${d.updated} iklan di-hide`); loadItems()
        }} className="text-xs bg-gray-600 hover:bg-gray-700 text-white px-2 py-1 rounded">Hide All Keywords</button>
        <button onClick={async () => {
          if (!confirm('Tampilkan (unhide) ALL iklan keywords?')) return
          const res = await fetch('/api/seo-keywords/bulk-toggle', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ segment: 'iklanProduk', visible: true }) })
          const d = await res.json(); alert(`${d.updated} iklan di-unhide`); loadItems()
        }} className="text-xs bg-purple-600 hover:bg-purple-700 text-white px-2 py-1 rounded">Show All Keywords</button>
        <button
          onClick={() => setShowSettings(true)}
          className="text-xs bg-gray-800 hover:bg-gray-900 text-white font-bold px-3 py-1 rounded flex items-center gap-1"
          title="Pengaturan — bulk ON/OFF semua fitur untuk SEMUA produk Ruang Iklan"
        >
          <Settings className="h-3.5 w-3.5" /> Settings
        </button>
      </div>

      {/* Batch result */}
      {batchResult && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm rounded-lg p-3 flex items-center justify-between gap-2">
          <span>{batchResult}</span>
          <button onClick={() => setBatchResult(null)} className="text-emerald-600 hover:text-emerald-800 text-xs font-bold">✕</button>
        </div>
      )}

      {/* === ⚙️ SETTINGS PANEL — bulk ON/OFF semua fitur untuk SEMUA produk Ruang Iklan === */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowSettings(false)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="font-black text-base flex items-center gap-2"><Settings className="h-4 w-4" /> Pengaturan Ruang Iklan</h2>
              <button onClick={() => setShowSettings(false)} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            </div>
            <div className="p-4 space-y-4">
              <p className="text-[11px] text-gray-600 bg-gray-50 rounded-lg p-2.5 leading-relaxed">
                Bulk <strong>ON/OFF SEMUA produk</strong> di Ruang Iklan (SGM + seller). Tiap aksi update kedua tabel sekaligus + sync paket tier (Premium &gt; Featured &gt; Gratis). Konfirmasi sebelum eksekusi.
              </p>

              {/* Ringkasan state saat ini (iklan seller) — biar admin tahu dampak sebelum klik */}
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-[11px] text-gray-700 grid grid-cols-2 gap-y-1 gap-x-2">
                <div>Total iklan seller: <strong className="text-gray-900">{items.length}</strong></div>
                <div>Approved (tampil): <strong className="text-green-700">{items.filter(i => i.status === 'approved').length}</strong></div>
                <div>⭐ Featured: <strong className="text-pink-700">{items.filter(i => i.isFeatured).length}</strong></div>
                <div>👑 Premium: <strong className="text-orange-700">{items.filter(i => i.isPremium).length}</strong></div>
                <div className="col-span-2 text-gray-500 text-[10px] mt-0.5">+ SGM products (showcase) ikut diupdate bulk. Counts SGM lihat di Galeri Showcase.</div>
              </div>

              {/* Featured */}
              <div className="border border-pink-200 rounded-xl p-3">
                <div className="flex items-center gap-2 mb-2"><Star className="h-4 w-4 text-pink-600" /><span className="font-bold text-sm">⭐ Featured — semua produk</span></div>
                <div className="flex gap-2">
                  <button onClick={() => handleBulkSetting('isFeatured', true)} disabled={!!bulkLoading} className="flex-1 bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold py-2 rounded-lg disabled:opacity-50">{bulkLoading === 'isFeatured-true' ? <Loader2 className="h-3 w-3 animate-spin inline" /> : 'ON semua'}</button>
                  <button onClick={() => handleBulkSetting('isFeatured', false)} disabled={!!bulkLoading} className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-bold py-2 rounded-lg disabled:opacity-50">{bulkLoading === 'isFeatured-false' ? <Loader2 className="h-3 w-3 animate-spin inline" /> : 'OFF semua'}</button>
                </div>
              </div>

              {/* Premium */}
              <div className="border border-orange-200 rounded-xl p-3">
                <div className="flex items-center gap-2 mb-2"><Crown className="h-4 w-4 text-orange-600" /><span className="font-bold text-sm">👑 Premium — semua produk</span></div>
                <div className="flex gap-2">
                  <button onClick={() => handleBulkSetting('isPremium', true)} disabled={!!bulkLoading} className="flex-1 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold py-2 rounded-lg disabled:opacity-50">{bulkLoading === 'isPremium-true' ? <Loader2 className="h-3 w-3 animate-spin inline" /> : 'ON semua'}</button>
                  <button onClick={() => handleBulkSetting('isPremium', false)} disabled={!!bulkLoading} className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-bold py-2 rounded-lg disabled:opacity-50">{bulkLoading === 'isPremium-false' ? <Loader2 className="h-3 w-3 animate-spin inline" /> : 'OFF semua'}</button>
                </div>
              </div>

              {/* Active */}
              <div className="border border-green-200 rounded-xl p-3">
                <div className="flex items-center gap-2 mb-2"><Check className="h-4 w-4 text-green-600" /><span className="font-bold text-sm">✅ Tampil/Aktif — semua produk</span></div>
                <div className="flex gap-2">
                  <button onClick={() => handleBulkSetting('active', true)} disabled={!!bulkLoading} className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-2 rounded-lg disabled:opacity-50">{bulkLoading === 'active-true' ? <Loader2 className="h-3 w-3 animate-spin inline" /> : 'ON semua'}</button>
                  <button onClick={() => handleBulkSetting('active', false)} disabled={!!bulkLoading} className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-bold py-2 rounded-lg disabled:opacity-50">{bulkLoading === 'active-false' ? <Loader2 className="h-3 w-3 animate-spin inline" /> : 'OFF semua'}</button>
                </div>
                <p className="text-[10px] text-gray-500 mt-1.5">OFF = sembunyikan semua produk dari Ruang Iklan &amp; storefront (hati-hati).</p>
              </div>

              {/* Reset tier ke Gratis — bulk OFF Featured + OFF Premium sekaligus */}
              <div className="border border-gray-200 rounded-xl p-3">
                <div className="font-bold text-sm mb-2">🔄 Reset Tier — semua produk</div>
                <button onClick={async () => {
                  if (!confirm('Reset SEMUA produk ke tier Gratis (Featured OFF + Premium OFF)? Paket diset ke gratis.')) return
                  setBulkLoading('reset')
                  try {
                    await fetch('/api/ruangiklan/bulk-settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ field: 'isFeatured', value: false }) })
                    const r2 = await fetch('/api/ruangiklan/bulk-settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ field: 'isPremium', value: false }) })
                    const d = await r2.json()
                    setBatchResult(`✅ Reset ke Gratis — ${d.total} produk (Featured & Premium OFF)`)
                    loadItems()
                  } catch (e: any) { alert('❌ ' + e.message) } finally { setBulkLoading(null) }
                }} disabled={!!bulkLoading} className="w-full bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-bold py-2 rounded-lg disabled:opacity-50">{bulkLoading === 'reset' ? <Loader2 className="h-3 w-3 animate-spin inline" /> : 'Reset semua ke Gratis'}</button>
                <p className="text-[10px] text-gray-500 mt-1.5">Set Featured &amp; Premium = OFF untuk semua produk, paket → gratis. Tier bisa di-ON kan lagi per-produk via Settings kartu.</p>
              </div>

              {/* Fix Base64 → URL (supaya Google bisa index gambar) */}
              <div className="border border-gray-200 rounded-xl p-3">
                <div className="font-bold text-sm mb-2">🖼️ Fix Base64 → URL (Google Index)</div>
                <p className="text-[11px] text-gray-600 leading-relaxed mb-2">Gambar bertipe <strong>data:base64</strong> TIDAK bisa di-index Google. Tombol ini konversi SEMUA gambar base64 (Product + Iklan) menjadi URL HTTP sungguhan via ImageAsset — batch 30+30 per klik.</p>
                <button onClick={async () => {
                  if (!confirm('Konversi SEMUA gambar base64 → URL? (batch 30+30, ±30 detik)')) return
                  setBulkLoading('fix-base64')
                  try {
                    const res = await fetch('/api/fix-base64', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ all: true }) })
                    const d = await res.json()
                    if (!res.ok) { alert('❌ ' + (d.error || 'Gagal')); return }
                    alert(`✅ Fixed ${d.fixed} dari ${d.total} gambar base64.${d.remaining ? ` ${d.remaining} tersisa (klik lagi jika ada).` : ' Semua sudah URL.'}`)
                  } catch (e: any) { alert('❌ ' + e.message) } finally { setBulkLoading(null) }
                }} disabled={!!bulkLoading} className="w-full text-xs bg-amber-600 hover:bg-amber-700 text-white font-bold py-2 rounded-lg disabled:opacity-50 flex items-center justify-center gap-1">
                  {bulkLoading === 'fix-base64' ? <Loader2 className="h-3 w-3 animate-spin" /> : null} Fix Semua Base64 → URL
                </button>
              </div>

              {/* Urutan Produk galeri — A-Z | Tanggal Input | tier asc/desc */}
              <div className="border border-gray-200 rounded-xl p-3">
                <div className="font-bold text-sm mb-2">↕️ Urutan Produk (Galeri Showcase)</div>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => setSort('default')} className={`text-[11px] font-bold py-2 rounded-lg ${sort === 'default' ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>Default</button>
                  <button onClick={() => setSort('az')} className={`text-[11px] font-bold py-2 rounded-lg ${sort === 'az' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>A → Z</button>
                  <button onClick={() => setSort('date')} className={`text-[11px] font-bold py-2 rounded-lg ${sort === 'date' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>Tanggal Input</button>
                  <button onClick={() => setSort('tier-asc')} className={`text-[11px] font-bold py-2 rounded-lg ${sort === 'tier-asc' ? 'bg-pink-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>Gratis→Premium</button>
                  <button onClick={() => setSort('tier-desc')} className={`col-span-2 text-[11px] font-bold py-2 rounded-lg ${sort === 'tier-desc' ? 'bg-orange-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>Premium→Gratis</button>
                </div>
                <p className="text-[10px] text-gray-500 mt-1.5">Urutan langsung diterapkan ke Galeri Showcase (tab ini). Default = urutan asli DB (tier + terjual).</p>
              </div>

              {/* Manajemen Kategori — tambah / hapus (soft delete) */}
              <div className="border border-gray-200 rounded-xl p-3">
                <div className="font-bold text-sm mb-2">🏷️ Kategori (tambah / hapus)</div>
                <div className="flex gap-2 mb-2">
                  <input value={newCat} onChange={e => setNewCat(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addCat() }} placeholder="Nama kategori baru…" className="flex-1 text-xs border rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-400" />
                  <button onClick={addCat} disabled={catBusy || !newCat.trim()} className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg disabled:opacity-50 whitespace-nowrap">{catBusy ? <Loader2 className="h-3 w-3 animate-spin inline" /> : '+ Tambah'}</button>
                </div>
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {cats.length === 0 && <div className="text-[10px] text-gray-400 py-1">Memuat kategori…</div>}
                  {cats.map(c => (
                    <div key={c.id} className="flex items-center justify-between bg-gray-50 rounded px-2 py-1">
                      <span className="text-[11px] truncate">{c.name} <span className="text-gray-400">({c._count?.products || 0} produk)</span></span>
                      <button onClick={() => delCat(c.id, c.name)} disabled={catBusy} className="text-red-600 hover:text-red-800 text-[10px] font-bold disabled:opacity-50 ml-2">Hapus</button>
                    </div>
                  ))}
                </div>
                <p className="text-[10px] text-gray-500 mt-1.5">Hapus = sembunyikan (soft delete). Kategori aktif dipakai produk SGM via field categoryId.</p>
              </div>

              {/* Keywords & Auto-Detect (link ke toolbar actions) */}
              <div className="border border-gray-200 rounded-xl p-3">
                <div className="font-bold text-sm mb-2">📊 Keywords &amp; Index (semua produk)</div>
                <p className="text-[11px] text-gray-600 leading-relaxed">Pakai tombol di toolbar baris ini: <strong>Auto-Detect Semua Produk</strong> (cek index Google), <strong>Hide All Keywords</strong> &amp; <strong>Show All Keywords</strong> (toggle ratusan keyword). Edit per-produk tetap via tombol <strong>Edit</strong> tiap kartu.</p>
              </div>

              <button onClick={() => setShowSettings(false)} className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-2 rounded-lg text-sm">Tutup</button>
            </div>
          </div>
        </div>
      )}

      {/* Pending Approval — iklan seller baru yg belum di-approve (muncul hanya jika ada pending).
          Di merged view, approved iklan + SGM tampil di Galeri Showcase bawah; pending di-approve di sini. */}
      {pendingCount > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3">
          <div className="flex items-center gap-2 mb-2">
            <Clock className="h-4 w-4 text-yellow-600" />
            <h3 className="font-bold text-sm text-yellow-800">Pending Approval ({pendingCount})</h3>
            <span className="text-xs text-yellow-600">— iklan seller baru, approve dulu supaya tampil di /ruangiklan</span>
          </div>
          <div className="space-y-2">
            {items.filter(i => i.status === 'pending').map(item => (
              <div key={item.id} className="bg-white rounded-lg border border-yellow-200 p-2 flex gap-2 items-center">
                <div className="w-12 h-12 flex-shrink-0 rounded overflow-hidden bg-gray-100 flex items-center justify-center">
                  {item.gambarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.gambarUrl} alt="" className="w-full h-full object-contain" />
                  ) : (
                    <Megaphone className="h-6 w-6 text-gray-300" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-xs text-gray-900 truncate flex items-center gap-1">
                    <span className="truncate">{item.namaProduk}</span>
                    <MasterSlaveBadge isSlave={!!item.masterId} isMaster={(slaveMap[item.id] || 0) > 0} />
                  </div>
                  <div className="text-[10px] text-gray-500 truncate">{item.cpToko || item.cpNama} · {formatRupiah(item.harga)}</div>
                </div>
                <div className="flex flex-wrap gap-1 justify-end">
                  <button onClick={() => setDistributing(item)} className="text-[10px] bg-purple-600 text-white font-bold px-2 py-1 rounded hover:bg-purple-700 flex items-center gap-0.5" title="Tarik produk ini ke website lain (Master-Slave)">
                    <ExternalLink className="h-3 w-3" /> Tarik
                  </button>
                  <button onClick={() => handleApprove(item.id)} className="text-[10px] bg-green-600 text-white font-bold px-2 py-1 rounded hover:bg-green-700 flex items-center gap-0.5">
                    <Check className="h-3 w-3" /> Approve
                  </button>
                  <button onClick={() => handleReject(item.id)} className="text-[10px] bg-red-600 text-white font-bold px-2 py-1 rounded hover:bg-red-700 flex items-center gap-0.5">
                    <X className="h-3 w-3" /> Reject
                  </button>
                  <button onClick={() => { setEditing(item); setShowForm(true) }} className="text-[10px] bg-indigo-600 text-white font-bold px-2 py-1 rounded hover:bg-indigo-700 flex items-center gap-0.5">
                    <Edit2 className="h-3 w-3" /> Edit
                  </button>
                  <button onClick={() => handleDelete(item.id)} className="text-[10px] bg-red-100 text-red-700 font-bold px-2 py-1 rounded hover:bg-red-200 flex items-center gap-0.5">
                    <Trash2 className="h-3 w-3" /> Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* === Galeri Showcase (MERGED) — SEMUA produk (SGM + iklan seller) dalam satu galeri:
          full edit (Edit/Hapus/Featured/Premium/tier + Rank/Auto/Copy untuk iklan) + SEO inspect GSC.
          SGM dibedakan dgn badge "SGM Store" (katalog sendiri, beda dari iklan seller). === */}
      <RuangIklanShowcaseGallery
        iklanItems={items}
        onEdit={(it) => { setEditing(it); setShowForm(true) }}
        onAdd={() => { setEditing(null); setShowForm(true) }}
        onDelete={handleDelete}
        onToggleFeatured={handleToggleFeatured}
        onTogglePremium={handleTogglePremium}
        onRank={(it) => setRankItem(it)}
        onAutoDetectRank={handleAutoDetectRank}
        onCopyLink={handleCopyLink}
        onToggleGsc={handleToggleGsc}
        onEditSgm={handleEditSgm}
        autoDetecting={autoDetecting}
        copyLinkId={copyLinkId}
        refreshKey={showcaseRefresh}
        query={search}
        sort={sort}
        onDistributeIklan={(item) => setDistributing(item)}
        onDistributeSgm={(it) => setDistributingSgm({ id: it.id, name: it.name })}
        slaveMap={slaveMap}
      />

      {/* === MASTER-SLAVE: tarik produk SGM ke website lain (Ruang Iklan/CariRuang/OtoHub) === */}
      {distributingSgm && (
        <DistributeModal
          open
          sourceType="product"
          sourceId={distributingSgm.id}
          sourceName={distributingSgm.name || 'Produk SGM'}
          sourceSite="sgm"
          onClose={() => setDistributingSgm(null)}
          onDone={loadItems}
        />
      )}

      {/* === EDIT/CREATE FORM MODAL (iklan seller) === */}
      {showForm && (
        <EditFormModal
          item={editing}
          prefillFromSgm={prefillFromSgm}
          onClose={() => { setShowForm(false); setEditing(null); setPrefillFromSgm(null) }}
          onSave={() => { setShowForm(false); setEditing(null); setPrefillFromSgm(null); loadItems() }}
        />
      )}

      {/* === MASTER-SLAVE: tarik iklan ini ke website lain (SGM/CariRuang/OtoHub) === */}
      {distributing && (
        <DistributeModal
          open
          sourceType="iklan"
          sourceId={distributing.id}
          sourceName={distributing.namaProduk}
          sourceSite="ruangiklan"
          onClose={() => setDistributing(null)}
          onDone={loadItems}
        />
      )}

      {/* === SGM PRODUCT PICKER — pilih produk katalog SGM → clone foto+data ke iklan baru === */}
      {sgmPickerOpen && (
        <SgmProductPicker
          onClose={() => setSgmPickerOpen(false)}
          onSelect={(p) => { setSgmPickerOpen(false); setEditing(null); setPrefillFromSgm(p); setShowForm(true) }}
        />
      )}

      {/* === EDIT SGM FORM MODAL — EditFormModal kind='sgm' (form "Edit Iklan & SEO" IDENTIK seller, simpan ke Product) === */}
      {editingSgm && (
        <EditFormModal
          kind="sgm"
          sgmProduct={editingSgm}
          onClose={() => setEditingSgm(null)}
          onSave={() => { setEditingSgm(null); loadItems() }}
        />
      )}

      {rankItem && (
        <RankTrackerModal
          item={rankItem}
          onClose={() => { setRankItem(null); loadItems() }}
        />
      )}
    </div>
  )
}

function StatCard({ label, value, icon: Icon, color }: { label: string; value: number; icon: any; color: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-3">
      <div className={`w-8 h-8 rounded-lg ${color} flex items-center justify-center mb-2`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="text-2xl font-black text-gray-900">{value}</div>
      <div className="text-xs text-gray-500">{label}</div>
    </div>
  )
}

// === EDIT FORM MODAL ===
/** SgmProductPicker — modal pilih produk dari katalog SGM (storefront /produk/[slug]).
 *  On select → clone foto + data produk ke form iklan baru (via sgmToIklanForm). */
export function SgmProductPicker({ onClose, onSelect }: { onClose: () => void; onSelect: (p: any) => void }) {
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  useEffect(() => {
    fetch('/api/products?take=300').then(r => r.json()).then(d => {
      setProducts(Array.isArray(d) ? d : (d.products || []))
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])
  const filtered = products.filter(p => (p.name || '').toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="fixed inset-0 z-[55] bg-black/60 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl my-4 max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-5 py-3 flex items-center justify-between rounded-t-2xl z-10">
          <h2 className="font-black text-base flex items-center gap-2"><Package className="h-5 w-5" /> Pilih Produk SGM → Clone ke Iklan</h2>
          <button onClick={onClose} className="text-white/80 hover:text-white text-2xl leading-none">×</button>
        </div>
        <div className="p-4">
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="🔍 Cari produk SGM (nama)..." className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm mb-3" />
          {loading ? (
            <div className="text-center py-8 text-gray-500"><Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" /> Memuat produk SGM...</div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-8 text-gray-500 text-sm">Tidak ada produk cocok.</div>
          ) : (
            <>
              <div className="text-[11px] text-gray-500 mb-2">{filtered.length} produk ditemukan. Klik untuk clone ke iklan baru.</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {filtered.slice(0, 80).map(p => (
                  <button key={p.id} onClick={() => onSelect(p)} className="border-2 border-gray-200 hover:border-blue-500 hover:bg-blue-50 rounded-lg p-2 text-left transition flex flex-col gap-1.5">
                    <div className="w-full aspect-square bg-gray-100 rounded overflow-hidden flex items-center justify-center">
                      {p.imageUrl ? <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" /> : <Package className="h-8 w-8 text-gray-400" />}
                    </div>
                    <div className="text-[11px] font-bold text-gray-900 line-clamp-2 min-h-[28px]">{p.name}</div>
                    {p.price ? <div className="text-[10px] text-blue-600 font-bold">Rp {Number(p.price).toLocaleString('id-ID')}</div> : null}
                  </button>
                ))}
              </div>
            </>
          )}
          <p className="text-[10px] text-gray-500 mt-3">💡 Klik produk → form iklan terisi otomatis (foto, nama, deskripsi, harga, SEO). Lanjut isi Contact Person di tab Data Produk, lalu Approve.</p>
        </div>
      </div>
    </div>
  )
}

export function EditFormModal({ item, kind, sgmProduct, prefillFromSgm, categories, siteSlug, onClose, onSave }: { item?: IklanItem | null; kind?: 'iklan' | 'sgm'; sgmProduct?: any; prefillFromSgm?: any; categories?: any[]; siteSlug?: string; onClose: () => void; onSave: () => void }) {
  const [tab, setTab] = useState<'data' | 'seo' | 'marketplace' | 'premium' | 'status'>('data')
  const [saving, setSaving] = useState(false)
  const [showImageEditor, setShowImageEditor] = useState(false)
  const [aiLoading, setAiLoading] = useState<string | null>(null)
  const [generateAllLoading, setGenerateAllLoading] = useState(false)
  const [generateAllProgress, setGenerateAllProgress] = useState<{ done: number; total: number; current: string } | null>(null)
  // Map Product (SGM) → form shape IklanItem-like, supaya tab SEO+AI/Data/Premium
  // IDENTIK dengan iklan seller. Field SEO+AI mapping: seoJudul→seoTitle, seoDeskripsi→seoDescription,
  // closingIklan→whatsappClosing, seoH2/seoH3/iklanHooked/floatingWaText/shareWaText→field baru di Product.
  const sgmToForm = (p: any) => ({
    cpNama: 'SGM Store', cpWhatsapp: '', cpToko: 'Ruang Iklan',
    cpLokasi: p?.location || 'Bekasi', cpEmail: '', cpCatatan: '',
    namaProduk: p?.name || '', kategori: 'lainnya', harga: p?.price || 0, hargaCoret: p?.originalPrice || 0, stok: p?.stock || 0,
    priceLabel: p?.priceLabel || null, priceMin: p?.priceMin || null, priceMax: p?.priceMax || null,
    deskripsi: p?.description || '', gambarUrl: p?.imageUrl || '', imageRotation: 0, imageAspect: '1:1',
    status: p?.isActive === false ? 'pending' : 'approved', isFeatured: p?.isFeatured || false, isPremium: p?.isPremium || false,
    paket: p?.isPremium ? 'premium' : p?.isFeatured ? 'featured' : 'gratis',
    backlinkSgm: true,
    seoJudul: p?.seoTitle || '', seoDeskripsi: p?.seoDescription || '', seoKeywords: p?.seoKeywords || '',
    seoH1: p?.seoH1 || '', seoH2: p?.seoH2 || '', seoH3: p?.seoH3 || '',
    seoKeywordsList: p?.seoKeywordsList || '', seoKeywordsVisible: p?.seoKeywordsVisible || false,
    iklanHooked: p?.iklanHooked || '', floatingWaText: p?.floatingWaText || '',
    closingIklan: p?.whatsappClosing || '', shareWaText: p?.shareWaText || '',
    videoUrl: p?.videoUrl || '', gambarTambahan: p?.images || '',
  })

  /** Clone Product (SGM) → form IklanItem untuk NEW iklan (kind='iklan', POST /api/ruangiklan).
   *  Dipakai "Tambah dari SGM" picker — tarik foto + data produk, admin tinggal isi CP + approve.
   *  status='pending' (baru, butuh CP + approval). cpToko='Ruang Iklan' (brand). */
  const sgmToIklanForm = (p: any) => ({
    cpNama: '', cpWhatsapp: '', cpToko: 'Ruang Iklan',
    cpLokasi: p?.location || '', cpEmail: '', cpCatatan: `Cloned dari Produk SGM: ${p?.name || ''}`,
    namaProduk: p?.name || '', kategori: 'lainnya', harga: p?.price || 0, hargaCoret: p?.originalPrice || 0, stok: p?.stock || 0,
    priceLabel: p?.priceLabel || null, priceMin: p?.priceMin || null, priceMax: p?.priceMax || null,
    deskripsi: p?.description || '', gambarUrl: p?.imageUrl || '', imageRotation: 0, imageAspect: '1:1',
    status: 'pending', isFeatured: false, isPremium: false,
    paket: 'gratis', backlinkSgm: true,
    seoJudul: p?.seoTitle || '', seoDeskripsi: p?.seoDescription || '', seoKeywords: p?.seoKeywords || '',
    seoH1: p?.seoH1 || '', seoH2: p?.seoH2 || '', seoH3: p?.seoH3 || '',
    seoKeywordsList: p?.seoKeywordsList || '', seoKeywordsVisible: p?.seoKeywordsVisible || false,
    iklanHooked: p?.iklanHooked || '', floatingWaText: p?.floatingWaText || '',
    closingIklan: p?.whatsappClosing || '', shareWaText: p?.shareWaText || '',
    videoUrl: p?.videoUrl || '', gambarTambahan: p?.images || '',
  })
  const [form, setForm] = useState<any>(
    kind === 'sgm' && sgmProduct ? sgmToForm(sgmProduct)
    : kind === 'sgm' && !sgmProduct ? { ...sgmToForm(null), categoryId: '' }
    : (prefillFromSgm ? sgmToIklanForm(prefillFromSgm) : (item || {
      cpNama: '', cpWhatsapp: '', cpToko: '', cpLokasi: '', cpEmail: '', cpCatatan: '',
      namaProduk: '', kategori: 'lainnya', harga: 0, hargaCoret: 0, stok: 0,
      priceLabel: null, priceMin: null, priceMax: null,
      deskripsi: '', gambarUrl: '', imageRotation: 0, imageAspect: '1:1',
      status: 'approved', isFeatured: false, isPremium: false,
      backlinkSgm: true,
      seoKeywordsList: '',
      seoKeywordsVisible: false,
    }))
  )

  const set = (key: string, value: any) => setForm((prev: any) => ({ ...prev, [key]: value }))

  // Site-scoped categories (CariRuang/OtoHub/Ruang Iklan) — fetch filter by siteId + CRUD input/delete.
  // - siteSlug set (CariRuang/OtoHub sub-site) → fetch /api/categories?siteId=<siteSlug>
  // - siteSlug null + kind='iklan' (Ruang Iklan dashboard) → fetch /api/categories?siteId=ruangiklan
  // - siteSlug null + kind='sgm' (SGM utama) → fetch /api/categories (global)
  const effectiveSiteId = siteSlug || (kind === 'iklan' ? 'ruangiklan' : null)
  const [localCats, setLocalCats] = useState<any[]>([])
  const [newCat, setNewCat] = useState('')
  const [catBusy, setCatBusy] = useState(false)
  const cats = effectiveSiteId ? localCats : (localCats.length > 0 ? localCats : (categories || []))
  useEffect(() => {
    if (effectiveSiteId) {
      fetch(`/api/categories?siteId=${effectiveSiteId}`).then(r => r.json()).then(d => setLocalCats(d.categories || [])).catch(() => {})
    } else {
      // SGM utama — fetch kategori global supaya CRUD add/delete bisa refresh.
      fetch('/api/categories').then(r => r.json()).then(d => setLocalCats(d.categories || [])).catch(() => {})
    }
  }, [effectiveSiteId])

  // === Batch 4: CP history (3 terakhir di localStorage) + auto-fill Nama Toko per site ===
  const SITE_TOKO: Record<string, string> = {
    cariruang: 'CariRuang',
    otohub: 'OtoHub',
    ruangiklan: 'Ruang Iklan',
  }
  const siteTokoName = siteSlug ? (SITE_TOKO[siteSlug] || siteSlug) : (kind === 'sgm' ? 'Smart Global Mandiri' : 'Ruang Iklan')
  const [cpHistory, setCpHistory] = useState<any[]>([])
  useEffect(() => {
    try {
      const raw = localStorage.getItem('sgm-cp-history')
      if (raw) setCpHistory(JSON.parse(raw))
    } catch {}
    // Auto-fill cpToko berdasarkan site kalau kosong (Smart Global Mandiri / CariRuang / OtoHub / Ruang Iklan)
    setForm((prev: any) => prev.cpToko ? prev : { ...prev, cpToko: siteTokoName })
  }, [siteSlug, kind])
  const saveCpHistory = () => {
    try {
      const entry = { cpNama: form.cpNama, cpWhatsapp: form.cpWhatsapp, cpEmail: form.cpEmail, cpLokasi: form.cpLokasi, cpToko: form.cpToko, ts: Date.now() }
      if (!entry.cpNama && !entry.cpWhatsapp) return  // skip kalau CP kosong
      const raw = localStorage.getItem('sgm-cp-history')
      let arr: any[] = raw ? JSON.parse(raw) : []
      // dedup by cpWhatsapp (atau cpNama kalau no WA), keep most recent first, max 3
      arr = arr.filter((e: any) => (e.cpWhatsapp && e.cpWhatsapp !== entry.cpWhatsapp) || (!e.cpWhatsapp && e.cpNama !== entry.cpNama))
      arr.unshift(entry)
      arr = arr.slice(0, 3)
      localStorage.setItem('sgm-cp-history', JSON.stringify(arr))
      setCpHistory(arr)
    } catch {}
  }

  // === Marketplace link history (req 3): keep min 3 data terakhir untuk
  // linkProduk (Website/Link Produk Utama), cpEcommerce (E-commerce Utama),
  // cpSosmed (Sosmed Seller). Dipakai sbg suggestion chips di tab Marketplace
  // supaya user cepat pilih ulang link yg sudah pernah dipakai di site ini. ===
  const MKT_HISTORY_KEY = siteSlug ? `sgm-mkt-history-${siteSlug}` : 'sgm-mkt-history'
  const [mktHistory, setMktHistory] = useState<{ linkProduk: string[]; cpEcommerce: string[]; cpSosmed: string[] }>({ linkProduk: [], cpEcommerce: [], cpSosmed: [] })
  useEffect(() => {
    try {
      const raw = localStorage.getItem(MKT_HISTORY_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        setMktHistory({
          linkProduk: Array.isArray(parsed.linkProduk) ? parsed.linkProduk : [],
          cpEcommerce: Array.isArray(parsed.cpEcommerce) ? parsed.cpEcommerce : [],
          cpSosmed: Array.isArray(parsed.cpSosmed) ? parsed.cpSosmed : [],
        })
      }
    } catch {}
  }, [MKT_HISTORY_KEY])
  const saveMktHistory = () => {
    try {
      const fields: (keyof typeof mktHistory)[] = ['linkProduk', 'cpEcommerce', 'cpSosmed']
      const next = { ...mktHistory }
      for (const f of fields) {
        const v = ((form as any)[f] || '').trim()
        if (!v) continue
        // dedup + keep most recent first + max 3
        let arr = (next[f] || []).filter((x: string) => x !== v)
        arr.unshift(v)
        next[f] = arr.slice(0, 3)
      }
      localStorage.setItem(MKT_HISTORY_KEY, JSON.stringify(next))
      setMktHistory(next)
    } catch {}
  }
  const refreshCats = () => {
    const url = effectiveSiteId ? `/api/categories?siteId=${effectiveSiteId}` : '/api/categories'
    fetch(url).then(r => r.json()).then(d => setLocalCats(d.categories || [])).catch(() => {})
  }
  const addCatLocal = async () => {
    if (!newCat.trim()) return
    setCatBusy(true)
    try {
      const res = await fetch('/api/categories', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: newCat.trim(), siteId: effectiveSiteId }) })
      if (!res.ok) { const e = await res.json(); alert('❌ ' + (e.error || 'Gagal tambah kategori')); return }
      setNewCat('')
      refreshCats()
    } catch (e: any) { alert('❌ ' + e.message) } finally { setCatBusy(false) }
  }
  const delCatLocal = async (id: number, name: string) => {
    if (!confirm(`Hapus kategori "${name}"? (disembunyikan, bukan dihapus permanen — hanya dari website ini)`)) return
    setCatBusy(true)
    try {
      // Isolasi kategori: kirim scope situs — API menolak hapus kategori milik situs lain (403).
      await fetch(`/api/categories/${id}?siteId=${effectiveSiteId || 'main'}`, { method: 'DELETE' })
      refreshCats()
    } catch (e: any) { alert('❌ ' + e.message) } finally { setCatBusy(false) }
  }

  // AI generate untuk field SEO
  // VARIATION (req 1): track jumlah klik AI per field + cache similarProducts (nilai field dari
  // produk sejenis di kategori yg sama). Saat re-generate, kirim existingValue + variation counter
  // + similarProducts ke API supaya AI hasilkan versi BARU yang berbeda.
  const [aiVariation, setAiVariation] = useState<Record<string, number>>({})
  const [similarProductsCache, setSimilarProductsCache] = useState<Record<string, string[]>>({})

  const handleAIGenerate = async (field: string) => {
    if (!form.namaProduk) { alert('Isi Nama Produk dulu di tab Data Produk'); return }
    setAiLoading(field)
    try {
      // Fetch similarProducts (nilai field dari produk sejenis di kategori sama) — cache per field.
      let similar: string[] = similarProductsCache[field] || []
      if (similar.length === 0) {
        try {
          const q = new URLSearchParams({ limit: '20' })
          if (form.categoryId) q.set('category', String(form.categoryId))
          else if (form.kategori && form.kategori !== 'lainnya') q.set('q', form.kategori)
          const r = await fetch(`/api/products?${q}`)
          const d = await r.json()
          const prods: any[] = d.products || []
          // Map field form → field Product DB.
          const dbField = field === 'seoJudul' ? 'seoTitle'
            : field === 'seoDeskripsi' ? 'seoDescription'
            : field === 'seoKeywords' ? 'seoKeywordsList'
            : field === 'seoH1' ? 'seoH1'
            : field === 'deskripsi' ? 'description'
            : null
          if (dbField) {
            similar = prods
              .map((p: any) => p[dbField])
              .filter((v: any) => v && typeof v === 'string' && v.trim())
              .filter((v: string, i: number, a: string[]) => a.indexOf(v) === i) // dedup
              .slice(0, 5)
            setSimilarProductsCache(prev => ({ ...prev, [field]: similar }))
          }
        } catch {}
      }
      const currentVal = (form as any)[field] || ''
      const variation = aiVariation[field] || 0
      const res = await fetch('/api/ruangiklan/ai-generate-seo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          field,
          namaProduk: form.namaProduk,
          kategori: form.kategori,
          harga: form.harga,
          deskripsi: form.deskripsi,
          cpToko: form.cpToko,
          cpLokasi: form.cpLokasi,
          existingValue: currentVal,
          variation,
          similarProducts: similar,
        }),
      })
      const data = await parseResponseSafe(res)
      if (!data) throw new Error('Server tidak membalas JSON (HTTP ' + res.status + ')')
      if (!res.ok) throw new Error(data.error || 'AI gagal')
      const content = data.content || data.fallback || ''
      if (content) {
        set(field, content)
        setAiVariation(prev => ({ ...prev, [field]: (prev[field] || 0) + 1 }))
      }
    } catch (e: any) {
      alert('AI Error: ' + e.message)
    } finally {
      setAiLoading(null)
    }
  }

  // 🪄 Generate AI — jalankan SEMUA field SEO+AI sekaligus (batch)
  const AI_FIELDS: { field: string; label: string }[] = [
    { field: 'seoJudul', label: 'SEO Judul' },
    { field: 'seoDeskripsi', label: 'SEO Deskripsi' },
    { field: 'seoKeywords', label: 'SEO Keywords' },
    { field: 'seoH1', label: 'H1' },
    { field: 'seoH2', label: 'H2' },
    { field: 'seoH3', label: 'H3' },
    { field: 'iklanHooked', label: 'Iklan Hooked' },
    { field: 'floatingWaText', label: 'Floating WA' },
    { field: 'closingIklan', label: 'Closing Iklan' },
    { field: 'shareWaText', label: 'Share WA' },
  ]
  const handleGenerateAllAI = async () => {
    if (!form.namaProduk) { alert('Isi Nama Produk dulu di tab Data Produk'); return }
    if (!confirm('Generate SEMUA konten SEO+AI sekaligus? Field yang sudah terisi akan ditimpa dengan versi AI baru.')) return
    setGenerateAllLoading(true)
    let done = 0
    let okCount = 0
    let failCount = 0
    for (const { field, label } of AI_FIELDS) {
      setGenerateAllProgress({ done, total: AI_FIELDS.length, current: label })
      setAiLoading(field) // tampilkan spinner di field yg sedang diproses
      try {
        const res = await fetch('/api/ruangiklan/ai-generate-seo', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            field,
            namaProduk: form.namaProduk,
            kategori: form.kategori,
            harga: form.harga,
            deskripsi: form.deskripsi,
            cpToko: form.cpToko,
            cpLokasi: form.cpLokasi,
            existingValue: (form as any)[field] || '',
            variation: aiVariation[field] || 0,
            similarProducts: similarProductsCache[field] || [],
          }),
        })
        const data = await parseResponseSafe(res)
        const content = (data && (data.content || data.fallback)) || ''
        if (content) { set(field, content); setAiVariation(prev => ({ ...prev, [field]: (prev[field] || 0) + 1 })); okCount++ }
        else failCount++
      } catch { failCount++ }
      finally { setAiLoading(null) }
      done++
    }
    setGenerateAllProgress(null)
    setGenerateAllLoading(false)
    alert(`✅ Generate AI selesai!\n\nBerhasil: ${okCount} field\nGagal: ${failCount} field\nTotal: ${AI_FIELDS.length} field`)
  }

  const handleSave = async () => {
    setSaving(true)
    saveCpHistory()  // Batch 4: simpan CP ke localStorage (3 terakhir)
    saveMktHistory() // Req 3: simpan linkProduk/cpEcommerce/cpSosmed ke localStorage (3 terakhir per site)
    try {
      if (kind === 'sgm' && sgmProduct) {
        // SGM (Product) — map form → Product fields, PATCH /api/products/[id].
        // Field yg tidak ada di Product (CP/marketplace/paket/scheduled/expires/categoryId/imageRotation/imageAspect)
        // TIDAK dikirim — tidak disimpan per produk SGM.
        const payload = {
          name: form.namaProduk, price: form.harga, originalPrice: form.hargaCoret, stock: form.stok,
          description: form.deskripsi, imageUrl: form.gambarUrl,
          siteId: siteSlug || undefined,  // preserve sub-site slug (cariruang/otohub) saat edit
          keywords: form.seoKeywords, location: form.cpLokasi,
          tipe: form.tipe, brand: form.brand, spesifikasi: form.spesifikasi,
          priceLabel: form.priceLabel, priceMin: form.priceMin, priceMax: form.priceMax,
          seoTitle: form.seoJudul, seoDescription: form.seoDeskripsi, seoKeywords: form.seoKeywords,
          seoH1: form.seoH1, seoH2: form.seoH2, seoH3: form.seoH3,
          seoKeywordsList: form.seoKeywordsList, seoKeywordsVisible: form.seoKeywordsVisible,
          iklanHooked: form.iklanHooked, floatingWaText: form.floatingWaText,
          whatsappClosing: form.closingIklan, shareWaText: form.shareWaText,
          cpNama: form.cpNama, cpWhatsapp: form.cpWhatsapp, cpEmail: form.cpEmail,
          cpToko: form.cpToko, cpEcommerce: form.cpEcommerce, cpSosmed: form.cpSosmed,
          cpLokasi: form.cpLokasi, cpCatatan: form.cpCatatan,
          isFeatured: form.isFeatured, isPremium: form.isPremium,
          isActive: form.status !== 'pending' && form.status !== 'rejected' && form.status !== 'expired',
          videoUrl: form.videoUrl, images: form.gambarTambahan, gambarTambahan: form.gambarTambahan,
        }
        const res = await fetch(`/api/products/${sgmProduct.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        const result = await res.json()
        if (!res.ok) throw new Error(result.error || 'Gagal simpan')
        onSave()
      } else if (kind === 'sgm' && !sgmProduct) {
        // NEW Produk SGM — POST /api/products (admin sgm-store "Tambah Produk"). Butuh categoryId.
        if (!form.namaProduk) { alert('❌ Nama Produk wajib diisi (tab Data Produk)'); setSaving(false); return }
        if (!form.categoryId) { alert('❌ Kategori wajib dipilih (tab Data Produk)'); setSaving(false); return }
        const payloadNew = {
          name: form.namaProduk, categoryId: Number(form.categoryId),
          siteId: siteSlug || undefined,  // sub-site slug (cariruang/otohub) — undefined = SGM utama
          price: form.harga, originalPrice: form.hargaCoret, stock: form.stok,
          description: form.deskripsi, imageUrl: form.gambarUrl,
          keywords: form.seoKeywords, location: form.cpLokasi,
          tipe: form.tipe, brand: form.brand, spesifikasi: form.spesifikasi,
          priceLabel: form.priceLabel, priceMin: form.priceMin, priceMax: form.priceMax,
          seoTitle: form.seoJudul, seoDescription: form.seoDeskripsi, seoKeywords: form.seoKeywords,
          seoH1: form.seoH1, seoH2: form.seoH2, seoH3: form.seoH3,
          seoKeywordsList: form.seoKeywordsList, seoKeywordsVisible: form.seoKeywordsVisible,
          iklanHooked: form.iklanHooked, floatingWaText: form.floatingWaText,
          whatsappClosing: form.closingIklan, shareWaText: form.shareWaText,
          cpNama: form.cpNama, cpWhatsapp: form.cpWhatsapp, cpEmail: form.cpEmail,
          cpToko: form.cpToko, cpEcommerce: form.cpEcommerce, cpSosmed: form.cpSosmed,
          cpLokasi: form.cpLokasi, cpCatatan: form.cpCatatan,
          isFeatured: form.isFeatured, isPremium: form.isPremium, isActive: true,
          videoUrl: form.videoUrl, images: form.gambarTambahan, gambarTambahan: form.gambarTambahan,
        }
        const resNew = await fetch('/api/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payloadNew),
        })
        const resultNew = await resNew.json()
        if (!resNew.ok) throw new Error(resultNew.error || 'Gagal simpan')
        onSave()
      } else {
        const method = item ? 'PATCH' : 'POST'
        const body = item ? { id: item.id, ...form } : form
        const res = await fetch('/api/ruangiklan', {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        const result = await res.json()
        if (!res.ok) throw new Error(result.error || 'Gagal simpan')
        onSave()
      }
    } catch (e: any) {
      alert('Error: ' + e.message)
    } finally {
      setSaving(false)
    }
  }

  const tabs = [
    { id: 'data', label: 'Data Produk', icon: Megaphone },
    { id: 'seo', label: 'SEO + AI', icon: TrendingUp },
    { id: 'marketplace', label: 'Marketplace', icon: ExternalLink },
    { id: 'premium', label: '👑 Premium', icon: Crown },
    { id: 'status', label: 'Status', icon: Check },
  ] as const

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl my-4 max-h-[95vh] overflow-y-auto">
        <div className="sticky top-0 bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-5 py-3 flex items-center justify-between rounded-t-2xl z-10">
          <h2 className="font-black text-lg">{(item || (kind === 'sgm' && sgmProduct)) ? 'Edit Iklan & SEO' : (kind === 'sgm' && !sgmProduct ? 'Tambah Produk SGM' : (prefillFromSgm ? 'Tambah Iklan (dari Produk SGM)' : 'Tambah Iklan Baru'))} <span className="text-sky-300 font-bold">· Ruang Iklan</span></h2>
          <button onClick={onClose} className="text-white/80 hover:text-white text-2xl leading-none">×</button>
        </div>

        {/* Tabs */}
        <div className="sticky top-[52px] bg-white border-b z-10 flex gap-1 px-3 overflow-x-auto">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-2 text-xs font-bold whitespace-nowrap border-b-2 transition-colors ${
                tab === t.id ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <t.icon className="h-3.5 w-3.5 inline mr-1" /> {t.label}
            </button>
          ))}
        </div>

        <div className="p-4 space-y-3">
          {kind === 'sgm' && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-2.5 text-[11px] text-blue-800 flex items-start gap-2">
              <span>ℹ️</span>
              <span><strong>Mode SGM</strong> — tab <strong>SEO + AI</strong>, <strong>Data Produk</strong> &amp; <strong>Premium</strong> disimpan ke produk SGM (storefront /produk/[slug]). Data CP, Marketplace &amp; Status (paket/expiry) tidak berlaku — SGM adalah pemilik toko. AI generate memakai <span className="text-blue-600 font-bold">Ruang Iklan</span> sebagai toko.</span>
            </div>
          )}
          {/* TAB: DATA PRODUK */}
          {tab === 'data' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldInput label="Nama Produk" value={form.namaProduk} onChange={(v) => set('namaProduk', v)} />
                {kind === 'sgm' ? (
                  <div>
                    <label className="text-xs font-bold text-gray-700">Kategori {siteSlug ? siteSlug : 'SGM'} (wajib)</label>
                    <select value={form.categoryId} onChange={(e) => set('categoryId', e.target.value)} className="mt-1 w-full px-2 py-1.5 rounded border border-gray-300 text-sm">
                      <option value="">— Pilih kategori —</option>
                      {cats.map((c: any) => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
                    </select>
                    {/* CRUD kategori (tambah + delete) — aktif untuk SEMUA mode:
                        CariRuang/OtoHub (siteSlug set) + SGM utama / Ruang Iklan dashboard.
                        Req 2: tombol tambah & delete kategori di Dashboard Ruang Iklan. */}
                    <div className="mt-1.5 flex items-center gap-1">
                      <input value={newCat} onChange={(e) => setNewCat(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCatLocal() } }} placeholder={`+ Kategori baru${siteSlug ? ` ${siteSlug}` : ''} (mis. Rumah / Toyota)`} className="flex-1 px-2 py-1 text-xs rounded border border-gray-300" />
                      <button type="button" onClick={addCatLocal} disabled={catBusy || !newCat.trim()} className="text-[10px] bg-green-600 hover:bg-green-700 text-white px-2 py-1 rounded disabled:opacity-50 whitespace-nowrap">{catBusy ? <Loader2 className="h-3 w-3 animate-spin inline" /> : '+ Tambah'}</button>
                    </div>
                    {cats.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {cats.map((c: any) => (
                          <span key={c.id} className="inline-flex items-center gap-0.5 text-[10px] bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded">
                            {c.name}
                            <button type="button" onClick={() => delCatLocal(c.id, c.name)} className="text-red-500 hover:text-red-700 font-bold">×</button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <label className="text-xs font-bold text-gray-700">Kategori Ruang Iklan (wajib)</label>
                    <select value={form.kategori} onChange={(e) => set('kategori', e.target.value)} className="mt-1 w-full px-2 py-1.5 rounded border border-gray-300 text-sm">
                      <option value="">— Pilih kategori —</option>
                      {cats.map((c: any) => <option key={c.id} value={c.name}>{c.name}</option>)}
                      {cats.length === 0 && KATEGORI.map(k => <option key={k} value={k}>{k}</option>)}
                      {/* Fallback: kalau kategori produk saat ini TIDAK ADA di dynamic cats (legacy/mismatch),
                          tampilkan sebagai option terpisah supaya bisa dipindahkan ke kategori baru. */}
                      {form.kategori && !cats.some((c: any) => c.name === form.kategori) && !KATEGORI.includes(form.kategori) && (
                        <option value={form.kategori} className="bg-amber-50 text-amber-700">⚠️ {form.kategori} (lama — pindahkan)</option>
                      )}
                    </select>
                    {/* Bantu pindah: kalau kategori saat ini tidak ada di list, tampilkan tombol "Import" utk tambah kategori tsb ke list. */}
                    {form.kategori && !cats.some((c: any) => c.name === form.kategori) && (
                      <div className="mt-1.5 flex items-center gap-1.5 bg-amber-50 border border-amber-200 rounded p-1.5">
                        <span className="text-[10px] text-amber-700 flex-1">Kategori "{form.kategori}" belum ada di list Ruang Iklan.</span>
                        <button type="button" onClick={() => { setNewCat(form.kategori); setTimeout(() => addCatLocal(), 50) }} disabled={catBusy} className="text-[10px] bg-amber-600 hover:bg-amber-700 text-white px-2 py-1 rounded disabled:opacity-50 whitespace-nowrap">+ Import</button>
                      </div>
                    )}
                    {/* CRUD kategori Ruang Iklan — tambah + delete (siteId='ruangiklan'). */}
                    <div className="mt-1.5 flex items-center gap-1">
                      <input value={newCat} onChange={(e) => setNewCat(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCatLocal() } }} placeholder="+ Kategori baru Ruang Iklan (mis. Jasa / Otomotif)" className="flex-1 px-2 py-1 text-xs rounded border border-gray-300" />
                      <button type="button" onClick={addCatLocal} disabled={catBusy || !newCat.trim()} className="text-[10px] bg-green-600 hover:bg-green-700 text-white px-2 py-1 rounded disabled:opacity-50 whitespace-nowrap">{catBusy ? <Loader2 className="h-3 w-3 animate-spin inline" /> : '+ Tambah'}</button>
                    </div>
                    {cats.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {cats.map((c: any) => (
                          <span key={c.id} className="inline-flex items-center gap-0.5 text-[10px] bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded">
                            {c.name}
                            <button type="button" onClick={() => delCatLocal(c.id, c.name)} className="text-red-500 hover:text-red-700 font-bold">×</button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                {/* Mode Harga (Batch 4): Tetap / Call for Price / Konsultasikan / Range */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-700">Mode Harga</label>
                  <select
                    value={form.priceLabel === 'Call for Price' ? 'call' : form.priceLabel === 'Konsultasikan' ? 'konsultasi' : (form.priceMin && form.priceMax) ? 'range' : 'tetap'}
                    onChange={(e) => {
                      const m = e.target.value
                      if (m === 'call') setForm({ ...form, priceLabel: 'Call for Price', priceMin: null, priceMax: null, harga: 0 })
                      else if (m === 'konsultasi') setForm({ ...form, priceLabel: 'Konsultasikan', priceMin: null, priceMax: null, harga: 0 })
                      else if (m === 'range') setForm({ ...form, priceLabel: null, priceMin: form.priceMin || 0, priceMax: form.priceMax || 0 })
                      else setForm({ ...form, priceLabel: null, priceMin: null, priceMax: null })
                    }}
                    className="w-full text-xs border rounded px-2 py-1"
                  >
                    <option value="tetap">Harga Tetap (Rp)</option>
                    <option value="call">Call for Price</option>
                    <option value="konsultasi">Konsultasikan</option>
                    <option value="range">Range Harga</option>
                  </select>
                </div>
                {form.priceLabel === 'Call for Price' || form.priceLabel === 'Konsultasikan' ? (
                  <p className="text-[10px] text-gray-500 italic">Harga tampil sebagai "{form.priceLabel}" — buyer WA untuk negosiasi.</p>
                ) : (form.priceMin && form.priceMax) ? (
                  <>
                    <FieldInput label="Harga Min (Rp)" type="number" value={form.priceMin} onChange={(v) => set('priceMin', Number(v))} />
                    <FieldInput label="Harga Max (Rp)" type="number" value={form.priceMax} onChange={(v) => set('priceMax', Number(v))} />
                  </>
                ) : (
                  <>
                    <FieldInput label="Harga (Rp)" type="number" value={form.harga} onChange={(v) => set('harga', Number(v))} />
                    <FieldInput label="Harga Coret" type="number" value={form.hargaCoret} onChange={(v) => set('hargaCoret', Number(v))} />
                  </>
                )}
                <FieldInput label="Stok" type="number" value={form.stok} onChange={(v) => set('stok', Number(v))} />
              </div>

              {/* Image Editor trigger */}
              <div className="border-2 border-purple-200 bg-purple-50 rounded-xl p-3">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-purple-800 flex items-center gap-1">
                    <ImageIcon className="h-3.5 w-3.5" /> Gambar Produk
                  </label>
                  {form.aiEnhanced && (
                    <span className="text-[9px] bg-purple-600 text-white px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                      <Wand2 className="h-2.5 w-2.5" /> AI Enhanced
                    </span>
                  )}
                </div>
                <div className="flex gap-2 items-start">
                  <div className="w-20 h-20 bg-white rounded-lg overflow-hidden border border-gray-200 flex-shrink-0">
                    {form.gambarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={form.gambarUrl} alt="" className="w-full h-full object-contain" style={{ transform: `rotate(${form.imageRotation || 0}deg)` }} />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-300"><ImageIcon className="h-8 w-8" /></div>
                    )}
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <button
                      onClick={() => setShowImageEditor(true)}
                      className="w-full bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1.5"
                    >
                      <ImageIcon className="h-3.5 w-3.5" /> Buka Image Editor (Upload PC + AI + 360°)
                    </button>
                    <input
                      type="text"
                      value={form.gambarUrl || ''}
                      onChange={(e) => set('gambarUrl', e.target.value)}
                      placeholder="atau paste URL gambar langsung..."
                      className="w-full px-2 py-1.5 rounded border border-gray-300 text-[11px]"
                    />
                    {form.gambarUrl && (
                      <div className="text-[10px] text-gray-500">
                        Rotasi: {form.imageRotation || 0}° · Aspect: {form.imageAspect || '1:1'}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Deskripsi Produk + tombol ✨ SEO+AI / ↻ Refresh (variasi baru tiap klik, anti-duplikat) + Copy.
                  Semua website (SGM, CariRuang, OtoHub, Ruang Iklan) memakai modal ini. */}
              <FieldTextareaWithAI label="Deskripsi Produk" field="deskripsi" value={form.deskripsi} onChange={(v) => set('deskripsi', v)} onAI={handleAIGenerate} loading={aiLoading === 'deskripsi'} variationCount={aiVariation.deskripsi || 0} rows={4} placeholder="Deskripsi yang tampil di halaman iklan — klik ✨ SEO+AI untuk buat teks baru yang berbeda dari produk lain" />

              {/* Data CP lengkap */}
              <div className="border-t pt-3 mt-3">
                <div className="text-xs font-bold text-gray-700 mb-2">📋 Data Calon Penjual (CP)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {cpHistory.length > 0 && (
                    <div className="space-y-1 col-span-full">
                      <label className="text-xs font-semibold text-gray-700">CP Terakhir (klik untuk isi otomatis — Batch 4)</label>
                      <div className="flex flex-wrap gap-1">
                        {cpHistory.map((cp, i) => (
                          <button key={i} type="button" onClick={() => setForm({ ...form, cpNama: cp.cpNama || '', cpWhatsapp: cp.cpWhatsapp || '', cpEmail: cp.cpEmail || '', cpLokasi: cp.cpLokasi || '' })} className="text-[10px] bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded px-2 py-1">
                            {cp.cpNama || '(tanpa nama)'} {cp.cpWhatsapp ? `· ${cp.cpWhatsapp}` : ''}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <FieldInput label="Nama Penjual (CP)" value={form.cpNama} onChange={(v) => set('cpNama', v)} />
                  <FieldInput label="WhatsApp CP" value={form.cpWhatsapp} onChange={(v) => set('cpWhatsapp', v)} />
                  <FieldInput label="Email CP" value={form.cpEmail} onChange={(v) => set('cpEmail', v)} />
                  <FieldInput label="Nama Toko/Brand" value={form.cpToko} onChange={(v) => set('cpToko', v)} />
                  <FieldInput label="Lokasi (Kota)" value={form.cpLokasi} onChange={(v) => set('cpLokasi', v)} />
                </div>
                <FieldTextarea label="Catatan dari CP / Catatan Admin" value={form.cpCatatan} onChange={(v) => set('cpCatatan', v)} rows={2} />
              </div>
            </>
          )}

          {/* TAB: SEO EDITOR + AI */}
          {tab === 'seo' && (
            <>
              <div className="bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-lg p-3 mb-2 text-xs text-purple-800 flex flex-wrap items-center gap-2">
                <Wand2 className="h-4 w-4 flex-shrink-0" />
                <span className="flex-1 min-w-[200px]">
                  Klik tombol <strong>AI</strong> di tiap field untuk generate per-field,
                  atau klik <strong>Generate AI</strong> untuk isi SEMUA field sekaligus.
                </span>
                <button
                  onClick={handleGenerateAllAI}
                  disabled={generateAllLoading || !form.namaProduk}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold px-3 py-1.5 rounded-md text-xs hover:opacity-90 flex items-center gap-1.5 disabled:opacity-50 flex-shrink-0"
                  title="Generate semua konten SEO+AI sekaligus (10 field)"
                >
                  {generateAllLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                  Generate AI
                </button>
              </div>
              {generateAllProgress && (
                <div className="bg-purple-100 border border-purple-300 rounded-lg p-2 mb-2 text-xs text-purple-800 flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span className="flex-1">Memproses <strong>{generateAllProgress.current}</strong> ({generateAllProgress.done}/{generateAllProgress.total})…</span>
                  <div className="w-24 h-1.5 bg-purple-200 rounded-full overflow-hidden">
                    <div className="h-full bg-purple-600 transition-all" style={{ width: `${(generateAllProgress.done / generateAllProgress.total) * 100}%` }} />
                  </div>
                </div>
              )}
              <FieldWithAI label="SEO Judul (meta title) — max 60 char" field="seoJudul" value={form.seoJudul} onChange={(v) => set('seoJudul', v)} onAI={handleAIGenerate} loading={aiLoading === 'seoJudul'} variationCount={aiVariation.seoJudul || 0} placeholder={`${form.namaProduk} — ${form.cpToko || 'Toko'} | Ruang Iklan`} />
              <FieldTextareaWithAI label="SEO Deskripsi (meta description) — max 160 char" field="seoDeskripsi" value={form.seoDeskripsi} onChange={(v) => set('seoDeskripsi', v)} onAI={handleAIGenerate} loading={aiLoading === 'seoDeskripsi'} variationCount={aiVariation.seoDeskripsi || 0} rows={2} />
              <FieldWithAI label="SEO Keywords (pisahkan koma)" field="seoKeywords" value={form.seoKeywords} onChange={(v) => set('seoKeywords', v)} onAI={handleAIGenerate} loading={aiLoading === 'seoKeywords'} variationCount={aiVariation.seoKeywords || 0} placeholder="produk, kategori, brand" />
              <FieldWithAI label="H1 (heading utama di halaman)" field="seoH1" value={form.seoH1} onChange={(v) => set('seoH1', v)} onAI={handleAIGenerate} loading={aiLoading === 'seoH1'} variationCount={aiVariation.seoH1 || 0} placeholder={form.namaProduk} />
              <FieldWithAI label="H2 (sub heading — biasanya 'Deskripsi Produk')" field="seoH2" value={form.seoH2} onChange={(v) => set('seoH2', v)} onAI={handleAIGenerate} loading={aiLoading === 'seoH2'} variationCount={aiVariation.seoH2 || 0} placeholder="Deskripsi Produk" />
              <FieldWithAI label="H3 (heading trust badges)" field="seoH3" value={form.seoH3} onChange={(v) => set('seoH3', v)} onAI={handleAIGenerate} loading={aiLoading === 'seoH3'} variationCount={aiVariation.seoH3 || 0} placeholder="Kenapa Beli dari Kami?" />
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">SEO Keywords List (ratusan keyword — hide/unhide)</Label>
                  <button type="button" onClick={async () => {
                    if (!form.namaProduk?.trim()) { alert('❌ Isi Nama Produk dulu'); return }
                    try {
                      const res = await fetch('/api/seo-keywords/generate', {
                        method: 'POST', headers: {'Content-Type':'application/json'},
                        body: JSON.stringify({ segment: 'iklanProduk', attrs: { namaProduk: form.namaProduk, kategori: form.kategori, cpToko: form.cpToko, cpLokasi: form.cpLokasi, judul: form.seoJudul, deskripsi: form.deskripsi } })
                      })
                      const data = await res.json()
                      if (!res.ok) { alert('❌ ' + (data.error || 'Gagal generate')); return }
                      setForm({ ...form, seoKeywordsList: data.keywords })
                      alert(`✨ ${data.count} keyword SEO di-generate! Aktifkan toggle di bawah untuk unhide.`)
                    } catch (e: any) { alert('❌ ' + e.message) }
                  }} className="text-xs bg-purple-600 hover:bg-purple-700 text-white px-2 py-1 rounded font-semibold">⚡ Generate Keywords</button>
                </div>
                <Textarea value={form.seoKeywordsList || ''} onChange={(e) => setForm({ ...form, seoKeywordsList: e.target.value })} rows={5} maxLength={200000} placeholder="Klik Generate Keywords untuk auto-generate 5000 keyword SEO (sesuai judul + isi iklan + modifier termurah/terdekat/strategis/lokasi). Pisahkan koma. Bisa edit manual. Scroll untuk lihat semua." className="mt-1 text-xs font-mono" />
                {form.seoKeywordsList && <p className="text-[10px] text-gray-500 mt-1">{form.seoKeywordsList.split(',').filter(Boolean).length} keyword terisi</p>}
                <label className="flex items-center gap-2 text-xs mt-2">
                  <Switch checked={form.seoKeywordsVisible || false} onCheckedChange={(v) => setForm({ ...form, seoKeywordsVisible: v })} />
                  Tampilkan Keywords di halaman iklan (unhide)
                </label>
              </div>
              <FieldTextareaWithAI label="🔥 Iklan Hooked (text promo di tengah halaman)" field="iklanHooked" value={form.iklanHooked} onChange={(v) => set('iklanHooked', v)} onAI={handleAIGenerate} loading={aiLoading === 'iklanHooked'} variationCount={aiVariation.iklanHooked || 0} rows={4} placeholder="🔥 PROMO SPESIAL! Beli sekarang dapat diskon..." />
              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-700">Pilih Template Closing (10 alternatif — Batch 4)</label>
                <select
                  value=""
                  onChange={(e) => { if (e.target.value) setForm({ ...form, closingIklan: e.target.value }) }}
                  className="w-full text-xs border rounded px-2 py-1"
                >
                  <option value="">— Pilih template closing (atau tulis manual di bawah) —</option>
                  <option value="Segera hubungi kami sekarang! 📞">1. Segera hubungi kami</option>
                  <option value="Jangan sampai ketinggalan, pesan hari ini! ⏰">2. Jangan sampai ketinggalan</option>
                  <option value="Jangan sampai kehabisan, stok terbatas! 🔥">3. Jangan sampai kehabisan</option>
                  <option value="Pesan sekarang sebelum harga naik! 💰">4. Pesan sebelum harga naik</option>
                  <option value="Limited offer! Segera amankan sekarang! 🚀">5. Limited offer</option>
                  <option value="Hubungi kami untuk pemesanan & info lebih lanjut. 📱">6. Hubungi untuk pemesanan</option>
                  <option value="Jangan tunda lagi, miliki sekarang juga! ✨">7. Miliki sekarang juga</option>
                  <option value="Promo terbatas! Segera pesan sebelum kehabisan! 🎯">8. Promo terbatas</option>
                  <option value="Konsultasi gratis sekarang, WA langsung! 💬">9. Konsultasi gratis</option>
                  <option value="Buruan pesan sekarang, sebelum stok habis! ⚡">10. Buruan pesan</option>
                </select>
              </div>
              <FieldTextareaWithAI label="💬 Closing Iklan (text penutup di bawah + CTA WA)" field="closingIklan" value={form.closingIklan} onChange={(v) => set('closingIklan', v)} onAI={handleAIGenerate} loading={aiLoading === 'closingIklan'} variationCount={aiVariation.closingIklan || 0} rows={3} placeholder={`Jangan sampai kehabisan!\nStok terbatas, pesan sekarang!`} />
              <FieldWithAI label="📱 Floating WA Text (text saat user klik tombol WA)" field="floatingWaText" value={form.floatingWaText} onChange={(v) => set('floatingWaText', v)} onAI={handleAIGenerate} loading={aiLoading === 'floatingWaText'} variationCount={aiVariation.floatingWaText || 0} placeholder={`Halo, saya tertarik dengan ${form.namaProduk}. Apakah masih tersedia?`} />
              <FieldTextareaWithAI label="📤 Share WA Text (text saat user share ke WA)" field="shareWaText" value={form.shareWaText} onChange={(v) => set('shareWaText', v)} onAI={handleAIGenerate} loading={aiLoading === 'shareWaText'} variationCount={aiVariation.shareWaText || 0} rows={3} placeholder={`🔥 ${form.namaProduk}\n💰 Harga spesial!\n👉 Lihat: link`} />
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="backlinkSgm"
                  checked={form.backlinkSgm !== false}
                  onChange={(e) => set('backlinkSgm', e.target.checked)}
                  className="w-4 h-4"
                />
                <label htmlFor="backlinkSgm" className="text-sm text-gray-700">
                  Tampilkan backlink ke smartglobalmandiri.com (SEO link) — nonaktif jika Premium pakai custom backlink
                </label>
              </div>
            </>
          )}

          {/* TAB: MARKETPLACE LINKS */}
          {tab === 'marketplace' && (
            <>
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mb-2 text-xs text-orange-800">
                🔗 Hubungkan produk ke semua marketplace — user bisa klik & beli langsung
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldInput label="🟠 Shopee" value={form.linkShopee} onChange={(v) => set('linkShopee', v)} placeholder="https://shopee.co.id/..." />
                <FieldInput label="🟢 Tokopedia" value={form.linkTokopedia} onChange={(v) => set('linkTokopedia', v)} placeholder="https://tokopedia.com/..." />
                <FieldInput label="⚫ TikTok Shop" value={form.linkTiktok} onChange={(v) => set('linkTiktok', v)} placeholder="https://shop.tiktok.com/..." />
                <FieldInput label="🔵 Lazada" value={form.linkLazada} onChange={(v) => set('linkLazada', v)} placeholder="https://lazada.co.id/..." />
                <FieldInput label="🔴 Bukalapak" value={form.linkBukalapak} onChange={(v) => set('linkBukalapak', v)} placeholder="https://bukalapak.com/..." />
                <FieldInput label="🔵 Blibli" value={form.linkBlibli} onChange={(v) => set('linkBlibli', v)} placeholder="https://blibli.com/..." />
                {/* Req 3: 3 field di bawah punya suggestion chips — keep min 3 data terakhir per site (localStorage). */}
                <div>
                  <FieldInput label="🌐 Website/Link Produk Utama" value={form.linkProduk} onChange={(v) => set('linkProduk', v)} placeholder="https://..." />
                  {mktHistory.linkProduk.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1 items-center">
                      <span className="text-[9px] text-gray-400">Terakhir:</span>
                      {mktHistory.linkProduk.map((url, i) => (
                        <button key={i} type="button" onClick={() => set('linkProduk', url)} title={url} className="text-[9px] bg-blue-50 hover:bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded border border-blue-200 max-w-[140px] truncate">
                          {url.replace(/^https?:\/\//, '').slice(0, 28)}{url.length > 28 ? '…' : ''}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <FieldInput label="🏪 E-commerce Utama" value={form.cpEcommerce} onChange={(v) => set('cpEcommerce', v)} placeholder="https://..." />
                  {mktHistory.cpEcommerce.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1 items-center">
                      <span className="text-[9px] text-gray-400">Terakhir:</span>
                      {mktHistory.cpEcommerce.map((url, i) => (
                        <button key={i} type="button" onClick={() => set('cpEcommerce', url)} title={url} className="text-[9px] bg-orange-50 hover:bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded border border-orange-200 max-w-[140px] truncate">
                          {url.replace(/^https?:\/\//, '').slice(0, 28)}{url.length > 28 ? '…' : ''}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <FieldInput label="📱 Sosmed Seller (IG/FB/TikTok)" value={form.cpSosmed} onChange={(v) => set('cpSosmed', v)} placeholder="https://instagram.com/..." />
                  {mktHistory.cpSosmed.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1 items-center">
                      <span className="text-[9px] text-gray-400">Terakhir:</span>
                      {mktHistory.cpSosmed.map((url, i) => (
                        <button key={i} type="button" onClick={() => set('cpSosmed', url)} title={url} className="text-[9px] bg-pink-50 hover:bg-pink-100 text-pink-700 px-1.5 py-0.5 rounded border border-pink-200 max-w-[140px] truncate">
                          {url.replace(/^https?:\/\//, '').slice(0, 28)}{url.length > 28 ? '…' : ''}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* TAB: PREMIUM FEATURES */}
          {tab === 'premium' && (
            <>
              {/* Paket requested by CP */}
              <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3 mb-3">
                <div className="text-xs font-bold text-indigo-800 mb-2">Paket Iklan (requested oleh CP / set oleh admin)</div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'gratis', label: 'Promo Gratis', sub: '1 bulan', price: 'GRATIS' },
                    { id: 'featured', label: 'Features', sub: '50K/bln', price: 'Rp 50K' },
                    { id: 'premium', label: 'Premium', sub: '100K/bln', price: 'Rp 100K' },
                  ].map(p => {
                    const active = (form.paket || 'gratis') === p.id
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          set('paket', p.id)
                          if (p.id === 'premium') set('isPremium', true)
                          else if (p.id === 'featured') { set('isFeatured', true); set('isPremium', false) }
                          else { set('isFeatured', false); set('isPremium', false) }
                        }}
                        className={`rounded-lg border-2 p-2 text-center transition ${active ? 'border-indigo-500 bg-white ring-2 ring-indigo-200' : 'border-gray-200 bg-white hover:border-gray-300'}`}
                      >
                        <div className="text-[10px] font-bold text-gray-700">{p.label}</div>
                        <div className="text-[9px] text-gray-500">{p.sub}</div>
                        <div className="text-xs font-black text-indigo-600">{p.price}</div>
                      </button>
                    )
                  })}
                </div>
                <p className="text-[10px] text-gray-500 mt-1">
                  Pilih paket akan auto-set status Featured/Premium. CP meminta: <strong>{form.paket || 'gratis'}</strong>
                </p>
              </div>

              {!form.isPremium ? (
                <div className="bg-yellow-50 border-2 border-yellow-300 rounded-xl p-6 text-center">
                  <Crown className="h-12 w-12 text-yellow-500 mx-auto mb-3" />
                  <h3 className="font-bold text-gray-900 mb-2">Aktifkan Premium untuk Akses Fitur Ini</h3>
                  <p className="text-sm text-gray-600 mb-4">
                    Fitur Premium hanya tersedia jika status Premium diaktifkan (tab Status).
                  </p>
                  <button
                    onClick={() => { set('isPremium', true); setTab('status') }}
                    className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-bold px-5 py-2 rounded-lg text-sm"
                  >
                    👑 Aktifkan Premium Sekarang
                  </button>
                </div>
              ) : (
                <>
                  <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border border-orange-200 rounded-lg p-3 mb-2 text-xs text-orange-800 flex items-center gap-2">
                    <Crown className="h-4 w-4" /> Fitur Premium aktif — fitur eksklusif berikut hanya tampil untuk iklan Premium
                  </div>

                  {/* Video Produk */}
                  <div className="border-2 border-orange-200 rounded-xl p-3 bg-orange-50">
                    <div className="text-xs font-bold text-orange-800 mb-2 flex items-center gap-1">
                      <Video className="h-3.5 w-3.5" /> Video Produk (embed YouTube/Vimeo)
                    </div>
                    <input
                      type="text"
                      value={form.videoUrl || ''}
                      onChange={(e) => set('videoUrl', e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=... atau https://vimeo.com/..."
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                    <p className="text-[10px] text-gray-500 mt-1">Video akan tampil di halaman detail produk (Premium only)</p>
                  </div>

                  {/* Gambar Interaktif: Multi-image gallery (Premium) */}
                  <div className="border-2 border-orange-300 rounded-xl p-3 bg-orange-50">
                    <div className="text-xs font-bold text-orange-800 mb-2 flex items-center gap-1">
                      <ImageIcon className="h-3.5 w-3.5" /> Gambar Interaktif — Multi-image Gallery (Premium)
                    </div>
                    <MultiImageGallery
                      value={(() => { try { return form.gambarTambahan ? JSON.parse(form.gambarTambahan) : [] } catch { return [] } })()}
                      onChange={(urls) => set('gambarTambahan', JSON.stringify(urls))}
                    />
                    <p className="text-[10px] text-gray-500 mt-1">
                      Upload sampai 6 gambar tambahan. Kombinasi dengan rotasi 360° + aspect ratio = gambar interaktif di halaman detail.
                    </p>
                  </div>

                  {/* Scheduled Publish */}
                  <div className="border-2 border-blue-200 rounded-xl p-3 bg-blue-50">
                    <div className="text-xs font-bold text-blue-800 mb-2 flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> Scheduled Publish (Premium)
                    </div>
                    <input
                      type="datetime-local"
                      value={form.scheduledPublishAt ? form.scheduledPublishAt.split('.')[0] : ''}
                      onChange={(e) => set('scheduledPublishAt', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm"
                    />
                    <p className="text-[10px] text-gray-500 mt-1">Iklan akan tampil otomatis pada waktu ini (biarkan kosong untuk langsung tayang)</p>
                  </div>

                  {/* Premium features list */}
                  <div className="bg-white border border-gray-200 rounded-xl p-3">
                    <div className="text-xs font-bold text-gray-700 mb-2">✨ Fitur Premium Aktif:</div>
                    <ul className="text-xs text-gray-600 space-y-1">
                      <li>✅ Badge "PREMIUM" + tampil di atas semua iklan</li>
                      <li>✅ Video produk embed (YouTube/Vimeo)</li>
                      <li>✅ Custom backlink (sembunyikan backlink SGM)</li>
                      <li>✅ Scheduled publish (atur waktu tayang)</li>
                      <li>✅ AI image enhancement (Full HD + tajam)</li>
                      <li>✅ Image rotation 360° + aspect ratio</li>
                      <li>✅ Priority placement di search & gallery</li>
                      <li>✅ Full SEO editor dengan AI generate</li>
                      <li>✅ Custom closing & floating WA text</li>
                    </ul>
                  </div>
                </>
              )}
            </>
          )}

          {/* TAB: STATUS */}
          {tab === 'status' && (
            <>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Status Iklan</label>
                  <select
                    value={form.status}
                    onChange={(e) => set('status', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm"
                  >
                    <option value="pending">Pending (menunggu review)</option>
                    <option value="approved">Approved (tampil di /ruangiklan)</option>
                    <option value="rejected">Rejected (ditolak)</option>
                    <option value="expired">Expired</option>
                  </select>
                </div>
                <div className="flex items-center gap-2 p-3 bg-pink-50 rounded-lg">
                  <input type="checkbox" id="isFeatured" checked={!!form.isFeatured} onChange={(e) => set('isFeatured', e.target.checked)} className="w-4 h-4" />
                  <label htmlFor="isFeatured" className="text-sm font-semibold text-gray-700">
                    ⭐ Featured — tampilkan badge "FEATURED" (gratis highlight)
                  </label>
                </div>
                <div className="flex items-center gap-2 p-3 bg-orange-50 rounded-lg">
                  <input type="checkbox" id="isPremium" checked={!!form.isPremium} onChange={(e) => set('isPremium', e.target.checked)} className="w-4 h-4" />
                  <label htmlFor="isPremium" className="text-sm font-semibold text-gray-700">
                    👑 Premium — tampilkan di atas + badge "PREMIUM" (CP bayar)
                  </label>
                </div>
                <FieldInput label="Expiry Date (untuk premium, kosongkan jika tanpa expiry)" type="date" value={form.expiresAt ? form.expiresAt.split('T')[0] : ''} onChange={(v) => set('expiresAt', v)} />
                <FieldTextarea label="Catatan Admin" value={form.cpCatatan} onChange={(v) => set('cpCatatan', v)} rows={2} />
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white border-t p-3 flex gap-2">
          <button onClick={onClose} className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-bold text-sm hover:bg-gray-50">
            Batal
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 px-4 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold text-sm hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {saving ? '⏳ Menyimpan...' : <><Save className="h-4 w-4" /> Simpan</>}
          </button>
        </div>
      </div>

      {/* Image Editor Modal */}
      {showImageEditor && (
        <ImageEditor
          initialUrl={form.gambarUrl}
          initialRotation={form.imageRotation || 0}
          initialAspect={form.imageAspect || '1:1'}
          isPremium={!!form.isPremium}
          onSave={(data) => {
            set('gambarUrl', data.url)
            set('imageRotation', data.rotation)
            set('imageAspect', data.aspect)
            set('aiEnhanced', data.aiEnhanced)
            setShowImageEditor(false)
          }}
          onClose={() => setShowImageEditor(false)}
        />
      )}
    </div>
  )
}

function FieldInput({ label, value, onChange, type = 'text', placeholder }: {
  label: string; value: any; onChange: (v: string) => void; type?: string; placeholder?: string
}) {
  return (
    <div>
      <label className="block text-xs font-bold text-gray-700 mb-1">{label}</label>
      <input
        type={type}
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />
    </div>
  )
}

function FieldTextarea({ label, value, onChange, rows = 3, placeholder }: {
  label: string; value: any; onChange: (v: string) => void; rows?: number; placeholder?: string
}) {
  return (
    <div>
      <label className="block text-xs font-bold text-gray-700 mb-1">{label}</label>
      <textarea
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        placeholder={placeholder}
        className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
      />
    </div>
  )
}

function FieldSelect({ label, value, onChange, options }: {
  label: string; value: any; onChange: (v: string) => void; options: string[]
}) {
  return (
    <div>
      <label className="block text-xs font-bold text-gray-700 mb-1">{label}</label>
      <select
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
      >
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  )
}

// === Tombol AI + Copy (dipakai FieldWithAI & FieldTextareaWithAI) ===
// ✨ SEO+AI saat field kosong, ↻ Refresh saat sudah terisi (tiap klik = variasi baru, anti-duplikat).
// Copy = salin isi field ke clipboard (fallback execCommand utk browser lama / non-secure context).
function FieldAiCopyButtons({ value, onAI, loading, variationCount = 0 }: {
  value: any; onAI: () => void; loading: boolean; variationCount?: number
}) {
  const [copied, setCopied] = useState(false)
  const hasValue = String(value ?? '').trim().length > 0
  const copy = async () => {
    const text = String(value ?? '')
    if (!text.trim()) return
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      try {
        const ta = document.createElement('textarea')
        ta.value = text
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        ta.remove()
      } catch {}
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <div className="flex items-center gap-1">
      <button
        onClick={onAI}
        disabled={loading}
        type="button"
        title={hasValue ? `Re-generate AI — variasi baru, beda dari isi sekarang (variasi ke-${variationCount + 1})` : 'Generate AI (SEO) untuk field ini'}
        className="text-[10px] bg-gradient-to-r from-purple-600 to-pink-600 hover:opacity-90 disabled:opacity-50 text-white font-bold px-2 py-0.5 rounded-full flex items-center gap-1"
      >
        {loading ? <><Loader2 className="h-2.5 w-2.5 animate-spin" /> AI...</> : <><Wand2 className="h-2.5 w-2.5" /> {hasValue ? '↻ Refresh' : '✨ SEO+AI'}</>}
      </button>
      <button
        onClick={copy}
        disabled={!hasValue}
        type="button"
        title="Copy isi field ke clipboard"
        className="text-[10px] bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold px-2 py-0.5 rounded-full flex items-center gap-1 disabled:opacity-40"
      >
        {copied ? '✓ Tersalin' : 'Copy'}
      </button>
    </div>
  )
}

// === Field with AI button ===
function FieldWithAI({ label, field, value, onChange, onAI, loading, placeholder, variationCount = 0 }: {
  label: string; field: string; value: any; onChange: (v: string) => void;
  onAI: (field: string) => void; loading: boolean; placeholder?: string; variationCount?: number
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className="text-xs font-bold text-gray-700">{label}</label>
        <FieldAiCopyButtons value={value} onAI={() => onAI(field)} loading={loading} variationCount={variationCount} />
      </div>
      <input
        type="text"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
      />
    </div>
  )
}

function FieldTextareaWithAI({ label, field, value, onChange, onAI, loading, rows = 3, placeholder, variationCount = 0 }: {
  label: string; field: string; value: any; onChange: (v: string) => void;
  onAI: (field: string) => void; loading: boolean; rows?: number; placeholder?: string; variationCount?: number
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className="text-xs font-bold text-gray-700">{label}</label>
        <FieldAiCopyButtons value={value} onAI={() => onAI(field)} loading={loading} variationCount={variationCount} />
      </div>
      <textarea
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        placeholder={placeholder}
        className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono"
      />
    </div>
  )
}
