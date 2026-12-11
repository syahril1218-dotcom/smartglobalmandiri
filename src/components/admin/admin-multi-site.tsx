'use client'

/**
 * Admin — Website Marketplace (CariRuang + OtoHub + Ruang Iklan + site dinamis).
 *
 * Dashboard parity dengan AdminRuangIklan (Ruang Iklan):
 *  - Stats Summary (Total Iklan / Pending Review / Approved / Total Views).
 *  - Toolbar: Search, Tambah Iklan, Tambah dari SGM, Auto-Detect Semua Produk,
 *    Submit semua ke IndexNow, Hide/Show All Keywords, Settings.
 *  - Settings panel: Bulk ON/OFF (isFeatured/isPremium/isActive) + Manajemen Kategori (tambah/hapus per-site).
 *  - Tabel produk per-site (fetch /api/products?siteId=X&all=true) + keyword expandable.
 *  - Form tambah/edit: EditFormModal (unified 5-section, sama dgn Ruang Iklan) + SgmProductPicker.
 *
 * Aditif — tidak sentuh admin-products.tsx / admin-ruang-iklan.tsx. Spec Bab 7.3/7.6.
 */
import { useEffect, useState, useCallback } from 'react'
import { toast } from 'sonner'
import {
  Globe, Plus, Search, Trash2, Pencil, Loader2, ExternalLink,
  Megaphone, Package, Download, Settings as SettingsIcon, Eye, Clock, Check,
  KeyRound, Crown, Star,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { allSubSites, waMeLink, type SubSiteTheme } from '@/lib/sub-sites'
import { ADMIN_WA } from '@/lib/wa-message'
import { formatIDR } from '@/lib/format'
import { EditFormModal, SgmProductPicker } from './admin-ruang-iklan'

interface Product {
  id: string
  name: string
  slug: string
  price: number
  priceMin?: number | null
  priceMax?: number | null
  priceLabel?: string | null
  originalPrice?: number | null
  cpWhatsapp?: string | null
  cpNama?: string | null
  cpToko?: string | null
  location?: string | null
  isFeatured: boolean
  isPremium?: boolean | null
  isActive: boolean
  viewCount?: number | null
  soldCount?: number | null
  seoKeywordsList?: string | null
  googleIndexed?: boolean | null
  category?: { name: string } | null
}

interface Category {
  id: number
  name: string
  slug: string
}

function priceText(p: Product): string {
  if (p.priceLabel) return p.priceLabel
  if (p.priceMin && p.priceMax) return `${formatIDR(p.priceMin)} – ${formatIDR(p.priceMax)}`
  if (p.price === 0) return 'Call'
  return formatIDR(p.price)
}

function StatCard({ label, value, icon: Icon, color }: { label: string; value: number; icon: any; color: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-3 flex items-center gap-3">
      <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${color}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <div className="text-[11px] text-gray-500 leading-tight truncate">{label}</div>
        <div className="text-xl font-black text-gray-900 leading-tight">{value}</div>
      </div>
    </div>
  )
}

export function AdminMultiSite() {
  const sites = allSubSites()
  const [selected, setSelected] = useState<string>('cariruang')
  const site = sites.find((s) => s.slug === selected) as SubSiteTheme

  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(false)
  const [q, setQ] = useState('')

  // Dashboard state (parity Ruang Iklan)
  const [showKeywords, setShowKeywords] = useState(false) // Hide/Show All Keywords
  const [expandedKw, setExpandedKw] = useState<string | null>(null) // product id yg keyword-nya di-expand
  const [showSettings, setShowSettings] = useState(false) // panel bulk + kategori
  const [bulkLoading, setBulkLoading] = useState<string | null>(null)
  const [autoDetecting, setAutoDetecting] = useState<string | null>(null)
  const [batchResult, setBatchResult] = useState<string | null>(null)
  const [cats, setCats] = useState<Category[]>([])
  const [newCat, setNewCat] = useState('')
  const [catBusy, setCatBusy] = useState(false)

  // Form modal + SGM picker
  const [editing, setEditing] = useState<any>(null)
  const [showForm, setShowForm] = useState(false)
  const [sgmPickerOpen, setSgmPickerOpen] = useState(false)
  const [prefillFromSgm, setPrefillFromSgm] = useState<any>(null)

  const fetchProducts = useCallback(async (slug: string) => {
    setLoading(true)
    try {
      // all=true → admin lihat semua (aktif + draft) supaya stats Pending/Approved akurat.
      const res = await fetch(`/api/products?siteId=${slug}&limit=100&all=true`)
      if (res.ok) {
        const data = await res.json()
        setProducts(data.products || [])
      } else {
        toast.error('Gagal memuat produk')
        setProducts([])
      }
    } catch {
      toast.error('Gagal memuat produk')
      setProducts([])
    } finally {
      setLoading(false)
    }
  }, [])

  // Saat site berubah / panel Settings dibuka → refresh produk + kategori per-site.
  useEffect(() => { fetchProducts(selected) }, [selected, fetchProducts])
  useEffect(() => {
    if (!showSettings) return
    fetch(`/api/categories?siteId=${selected}`).then(r => r.json()).then(d => setCats(d.categories || [])).catch(() => {})
  }, [showSettings, selected])

  const filtered = q.trim()
    ? products.filter((p) => `${p.name} ${p.cpNama ?? ''} ${p.cpToko ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()))
    : products

  // Stats (client-side dari products array — all=true sudah include draft).
  const totalIklan = products.length
  const pendingReview = products.filter((p) => !p.isActive).length
  const approved = products.filter((p) => p.isActive).length
  const totalViews = products.reduce((sum, p) => sum + (p.viewCount || 0), 0)

  const openAdd = () => { setEditing(null); setPrefillFromSgm(null); setShowForm(true) }
  const openEdit = (p: Product) => { setEditing(p); setPrefillFromSgm(null); setShowForm(true) }
  const onFormSave = () => { setShowForm(false); setEditing(null); setPrefillFromSgm(null); fetchProducts(selected) }

  // Tambah dari SGM — buka picker, lalu clone produk SGM ke iklan baru di site terpilih.
  const onPickSgm = (p: any) => {
    setSgmPickerOpen(false)
    setPrefillFromSgm(p)
    setEditing(null)
    setShowForm(true)
  }

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus produk "${name}"?`)) return
    try {
      const res = await fetch(`/api/products/${id}`, { method: 'DELETE' })
      if (res.ok) { toast.success('Produk dihapus'); setProducts((prev) => prev.filter((p) => p.id !== id)) }
      else toast.error('Gagal hapus produk')
    } catch { toast.error('Gagal hapus produk') }
  }

  // Bulk ON/OFF field untuk SEMUA produk site terpilih (isFeatured/isPremium/isActive).
  const handleBulkSetting = async (field: 'isFeatured' | 'isPremium' | 'isActive', value: boolean) => {
    const label = field === 'isFeatured' ? 'Featured' : field === 'isPremium' ? 'Premium' : 'Tampil/Aktif'
    if (!confirm(`${value ? 'ON' : 'OFF'} ${label} untuk SEMUA produk ${site.name}? Ini mempengaruhi semua produk di ${site.name}.`)) return
    setBulkLoading(`${field}-${value}`)
    try {
      const res = await fetch('/api/products/bulk', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteId: selected, field, value }),
      })
      const d = await res.json()
      if (!res.ok) { toast.error('❌ ' + (d.error || 'Gagal')); return }
      toast.success(`✅ ${label} ${value ? 'ON' : 'OFF'} — ${d.total} produk ${site.name} diupdate`)
      fetchProducts(selected)
    } catch (e: any) { toast.error('❌ ' + e.message) } finally { setBulkLoading(null) }
  }

  // Tambah kategori baru per-site (POST /api/categories dengan siteId).
  const addCat = async () => {
    if (!newCat.trim()) return
    setCatBusy(true)
    try {
      const res = await fetch('/api/categories', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newCat.trim(), siteId: selected }),
      })
      if (!res.ok) { const e = await res.json(); toast.error('❌ ' + (e.error || 'Gagal tambah kategori')); return }
      setNewCat('')
      const r = await fetch(`/api/categories?siteId=${selected}`); const d = await r.json(); setCats(d.categories || [])
      toast.success('Kategori ditambah')
    } catch (e: any) { toast.error('❌ ' + e.message) } finally { setCatBusy(false) }
  }
  // Hapus kategori (soft delete) per-site.
  const delCat = async (id: number, name: string) => {
    if (!confirm(`Hapus kategori "${name}"? (disembunyikan, bukan dihapus permanen)`)) return
    setCatBusy(true)
    try {
      await fetch(`/api/categories/${id}`, { method: 'DELETE' })
      const r = await fetch(`/api/categories?siteId=${selected}`); const d = await r.json(); setCats(d.categories || [])
      toast.success('Kategori dihapus')
    } catch (e: any) { toast.error('❌ ' + e.message) } finally { setCatBusy(false) }
  }

  // Auto-Detect Semua Produk (cek index + rank Google) — site-scoped.
  const handleAutoDetectAll = async () => {
    if (!confirm(`Auto-Detect rank Google untuk SEMUA produk ${site.name} yang aktif? Proses ~2-3 detik per produk.`)) return
    setAutoDetecting('all'); setBatchResult(null)
    try {
      const res = await fetch('/api/ruangiklan/rank-tracking', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'check-all', siteId: selected }),
      })
      const data = await res.json()
      if (data.ok) {
        setBatchResult(`✅ Selesai: ${data.indexed} terindeks, ${data.notIndexed} belum, ${data.unknown} unknown dari ${data.total} produk ${site.name}`)
        fetchProducts(selected)
      } else { setBatchResult('❌ Gagal: ' + (data.error || 'unknown')) }
    } catch (e: any) { setBatchResult('❌ Error: ' + e.message) } finally { setAutoDetecting(null) }
  }

  // Submit semua ke IndexNow (Bing/Yandex/Naver) — site-scoped.
  const handleSubmitIndexNow = async () => {
    if (!confirm(`Submit SEMUA produk ${site.name} ke IndexNow (Bing/Yandex/Naver)? Index 8-24 jam, Google via sitemap 1-7 hari.`)) return
    setBulkLoading('submit-all')
    try {
      const res = await fetch('/api/ruangiklan/rank-tracking', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'submit-all', siteId: selected }),
      })
      const d = await res.json()
      if (!res.ok) { toast.error('❌ IndexNow: ' + (d.error || 'Gagal')); return }
      toast.success(`✅ IndexNow: ${d.submitted} produk ${site.name} pinged (${d.okCount}/${d.totalEngines} engine OK). Bing 8-24 jam, Google via sitemap 1-7 hari.`)
    } catch (e: any) { toast.error('❌ ' + e.message) } finally { setBulkLoading(null) }
  }

  const kwCount = (p: Product) => {
    const s = p.seoKeywordsList
    if (!s) return 0
    return s.split(',').map(x => x.trim()).filter(Boolean).length
  }

  return (
    <div className="space-y-4">
      {/* Site switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {sites.map((s) => {
          const active = s.slug === selected
          return (
            <button key={s.slug} onClick={() => setSelected(s.slug)}
              className={`text-left rounded-xl border-2 overflow-hidden transition-all ${active ? 'border-gray-900 shadow-md' : 'border-gray-200 hover:border-gray-400'}`}>
              <div className={`h-14 bg-gradient-to-br ${s.gradientClass} flex items-center px-3 gap-2`}>
                <div className="w-9 h-9 rounded-lg bg-white/20 ring-1 ring-white/40 flex items-center justify-center text-white font-black">{s.monogram}</div>
                <div className="text-white">
                  <div className="font-bold text-sm leading-tight">{s.name}</div>
                  <div className="text-[10px] opacity-90 capitalize">{s.category}</div>
                </div>
              </div>
              <div className="p-2.5 bg-white">
                <div className="text-[11px] text-gray-500 truncate">{s.path}</div>
                <div className="text-[11px] text-gray-700 font-medium truncate">{s.greeting}</div>
              </div>
            </button>
          )
        })}
      </div>

      {/* === Stats Summary (parity Ruang Iklan) === */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Total Iklan" value={totalIklan} icon={Megaphone} color="text-blue-600 bg-blue-50" />
        <StatCard label="Pending Review" value={pendingReview} icon={Clock} color="text-yellow-600 bg-yellow-50" />
        <StatCard label="Approved" value={approved} icon={Check} color="text-green-600 bg-green-50" />
        <StatCard label="Total Views" value={totalViews} icon={Eye} color="text-purple-600 bg-purple-50" />
      </div>

      {/* Selected site panel */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {/* Branding banner */}
        <div className={`bg-gradient-to-r ${site.gradientClass} p-4 flex flex-wrap items-center gap-3`}>
          <div className="w-12 h-12 rounded-xl bg-white/20 ring-2 ring-white/40 flex items-center justify-center text-white text-2xl font-black">{site.monogram}</div>
          <div className="flex-1 min-w-0">
            <h2 className="text-white font-black text-lg">{site.name}</h2>
            <p className="text-white/80 text-xs truncate">{site.tagline}</p>
          </div>
          <a href={`https://smartglobalmandiri.com${site.path}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 bg-white text-gray-900 text-xs font-semibold px-3 py-2 rounded-lg hover:scale-105 transition-transform">
            <ExternalLink className="h-3.5 w-3.5" /> Buka situs
          </a>
        </div>

        {/* === Toolbar (parity Ruang Iklan) === */}
        <div className="flex flex-wrap gap-2 items-center p-4 border-b border-gray-200">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari produk/penjual/SGM (gabungan)..." className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900" />
          </div>
          <Button size="sm" onClick={openAdd}><Plus className="h-4 w-4" /> Tambah Iklan</Button>
          <button onClick={() => setSgmPickerOpen(true)} className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold px-3 py-2 rounded-lg text-sm hover:opacity-90 flex items-center gap-1.5" title="Pilih produk dari katalog SGM → clone ke iklan baru di site ini">
            <Package className="h-4 w-4" /> Tambah dari SGM
          </button>
          <button onClick={handleAutoDetectAll} disabled={autoDetecting === 'all'} className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold px-3 py-2 rounded-lg text-sm hover:opacity-90 flex items-center gap-1.5 disabled:opacity-50" title={`Cek index & rank Google untuk semua produk ${site.name} aktif`}>
            {autoDetecting === 'all' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Auto-Detect Semua Produk
          </button>
          <button onClick={handleSubmitIndexNow} disabled={!!bulkLoading} className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold px-3 py-2 rounded-lg text-sm hover:opacity-90 flex items-center gap-1.5 disabled:opacity-50" title={`Ping IndexNow (Bing/Yandex/Naver) untuk semua produk ${site.name}`}>
            {bulkLoading === 'submit-all' ? <Loader2 className="h-4 w-4 animate-spin" /> : <span className="text-base leading-none">📡</span>} Submit semua ke IndexNow
          </button>
          <button onClick={() => setShowKeywords(v => !v)} className={`font-bold px-3 py-2 rounded-lg text-sm flex items-center gap-1.5 border ${showKeywords ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400'}`} title="Tampilkan/sembunyikan daftar keyword SEO per produk">
            <KeyRound className="h-4 w-4" /> {showKeywords ? 'Hide All Keywords' : 'Show All Keywords'}
          </button>
          <button onClick={() => setShowSettings(v => !v)} className={`font-bold px-3 py-2 rounded-lg text-sm flex items-center gap-1.5 border ${showSettings ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400'}`} title="Bulk ON/OFF semua fitur + manajemen kategori">
            <SettingsIcon className="h-4 w-4" /> Settings
          </button>
        </div>

        {/* Batch result feedback */}
        {batchResult && (
          <div className="px-4 py-2 bg-blue-50 border-b border-blue-100 text-xs text-blue-800 flex items-center justify-between">
            <span>{batchResult}</span>
            <button onClick={() => setBatchResult(null)} className="font-bold ml-2">×</button>
          </div>
        )}

        {/* === Settings panel (parity Ruang Iklan: bulk + kategori) === */}
        {showSettings && (
          <div className="p-4 border-b border-gray-200 bg-gray-50 space-y-4">
            {/* Bulk ON/OFF */}
            <div>
              <div className="font-bold text-sm mb-2">⚙️ Bulk ON/OFF untuk SEMUA produk {site.name}</div>
              <div className="flex flex-wrap gap-2">
                {([['isFeatured', 'Featured'], ['isPremium', 'Premium'], ['isActive', 'Tampil/Aktif']] as const).map(([f, lbl]) => (
                  <div key={f} className="flex items-center gap-1 bg-white rounded-lg border border-gray-200 px-2 py-1">
                    <span className="text-xs font-semibold text-gray-700 mr-1">{lbl}</span>
                    <button onClick={() => handleBulkSetting(f, true)} disabled={!!bulkLoading} className="text-[10px] font-bold px-2 py-1 rounded bg-green-600 text-white hover:bg-green-700 disabled:opacity-50">ON</button>
                    <button onClick={() => handleBulkSetting(f, false)} disabled={!!bulkLoading} className="text-[10px] font-bold px-2 py-1 rounded bg-red-600 text-white hover:bg-red-700 disabled:opacity-50">OFF</button>
                  </div>
                ))}
              </div>
            </div>

            {/* Manajemen Kategori — tambah / hapus (per-site, siteId=selected) */}
            <div>
              <div className="font-bold text-sm mb-2">🏷️ Kategori {site.name} (tambah / hapus)</div>
              <div className="flex items-center gap-2 mb-2">
                <input value={newCat} onChange={(e) => setNewCat(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addCat() }} placeholder="Nama kategori baru…" className="flex-1 text-xs border rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-gray-900" />
                <button onClick={addCat} disabled={catBusy || !newCat.trim()} className="bg-gray-900 hover:bg-black text-white text-xs font-bold px-3 py-1.5 rounded-lg disabled:opacity-50 whitespace-nowrap">{catBusy ? <Loader2 className="h-3 w-3 animate-spin inline" /> : '+ Tambah'}</button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {cats.length === 0 ? (
                  <span className="text-[11px] text-gray-400">Belum ada kategori untuk {site.name}. Tambah di atas.</span>
                ) : cats.map((c) => (
                  <span key={c.id} className="inline-flex items-center gap-1 bg-white border border-gray-200 rounded-full px-2.5 py-1 text-xs">
                    {c.name}
                    <button onClick={() => delCat(c.id, c.name)} disabled={catBusy} className="text-red-600 hover:text-red-800 font-bold disabled:opacity-50">×</button>
                  </span>
                ))}
              </div>
              <p className="text-[10px] text-gray-500 mt-1.5">Hapus = sembunyikan (soft delete). Kategori {site.name} dipakai produk via field categoryId + siteId={selected}.</p>
            </div>
          </div>
        )}

        {/* === Product table + keyword expandable === */}
        <div className="p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="font-bold text-sm text-gray-900">Produk {site.name} <span className="text-gray-400 font-normal">({filtered.length})</span></h3>
          </div>

          {loading ? (
            <div className="py-8 text-center text-gray-400"><Loader2 className="h-5 w-5 animate-spin inline" /></div>
          ) : filtered.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-400">Belum ada produk di {site.name}. Klik <strong>Tambah Iklan</strong> atau <strong>Tambah dari SGM</strong>.</div>
          ) : (
            <div className="overflow-x-auto -mx-4 px-4">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] text-gray-500 border-b border-gray-200">
                    <th className="py-2 pr-3">Produk</th>
                    <th className="py-2 pr-3">Harga</th>
                    <th className="py-2 pr-3 hidden sm:table-cell">CP WA</th>
                    <th className="py-2 pr-3 hidden md:table-cell">View</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3 hidden lg:table-cell">Google</th>
                    <th className="py-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => (
                    <tr key={p.id} className="border-b border-gray-100 align-top">
                      <td className="py-2 pr-3">
                        <div className="font-medium text-gray-900 line-clamp-1 flex items-center gap-1">
                          {p.isPremium ? <Crown className="h-3 w-3 text-yellow-500 shrink-0" /> : p.isFeatured ? <Star className="h-3 w-3 text-amber-400 shrink-0" /> : null}
                          {p.name}
                        </div>
                        {p.category?.name && <div className="text-[10px] text-gray-400">{p.category.name}</div>}
                        {p.cpToko && <div className="text-[10px] text-gray-400">{p.cpToko}</div>}
                        {/* Keyword expandable (Show All Keywords) */}
                        {showKeywords && p.seoKeywordsList && (
                          <div className="mt-1 max-h-20 overflow-y-auto text-[10px] text-gray-500 leading-relaxed border border-gray-100 rounded p-1.5 bg-gray-50">
                            <span className="font-semibold text-gray-600">{kwCount(p)} keyword:</span> {p.seoKeywordsList.slice(0, 800)}{p.seoKeywordsList.length > 800 ? '…' : ''}
                          </div>
                        )}
                      </td>
                      <td className="py-2 pr-3 font-semibold" style={{ color: site.gradient[0] }}>{priceText(p)}</td>
                      <td className="py-2 pr-3 hidden sm:table-cell text-xs text-gray-600">{p.cpWhatsapp || '—'}</td>
                      <td className="py-2 pr-3 hidden md:table-cell text-xs text-gray-500">{p.viewCount ?? 0}</td>
                      <td className="py-2 pr-3">{p.isActive ? <Badge variant="secondary" className="text-[10px]">Aktif</Badge> : <Badge variant="outline" className="text-[10px]">Draft</Badge>}</td>
                      <td className="py-2 pr-3 hidden lg:table-cell text-xs">
                        {p.googleIndexed === true ? <span className="text-green-600 font-semibold">✓ Terindeks</span> : p.googleIndexed === false ? <span className="text-red-500">✗ Belum</span> : <span className="text-gray-400">—</span>}
                      </td>
                      <td className="py-2">
                        <div className="flex items-center gap-1">
                          <button onClick={() => openEdit(p)} className="p-1.5 hover:bg-blue-50 rounded text-blue-500" title="Edit produk"><Pencil className="h-3.5 w-3.5" /></button>
                          <a href={`https://smartglobalmandiri.com/${selected}/${p.slug}`} target="_blank" rel="noopener noreferrer" className="p-1.5 hover:bg-gray-100 rounded text-gray-500"><ExternalLink className="h-3.5 w-3.5" /></a>
                          <button onClick={() => handleDelete(p.id, p.name)} className="p-1.5 hover:bg-red-50 rounded text-red-500"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <p className="text-[11px] text-gray-400 flex items-center gap-1.5">
        <Globe className="h-3.5 w-3.5" /> Site branding dari DB Site table (dinamis) → fallback registry <code className="text-gray-600">sub-sites.ts</code>. Kategori & produk per-site (siteId={selected}).
      </p>

      {/* EditFormModal — unified 5-section form (sama dgn Ruang Iklan). siteSlug=selected → kategori per-site + CRUD. */}
      {showForm && (
        <EditFormModal
          kind="sgm"
          siteSlug={selected}
          sgmProduct={editing}
          prefillFromSgm={prefillFromSgm}
          onClose={() => { setShowForm(false); setEditing(null); setPrefillFromSgm(null) }}
          onSave={onFormSave}
        />
      )}

      {/* SgmProductPicker — pilih produk SGM utk clone ke iklan baru di site terpilih */}
      {sgmPickerOpen && (
        <SgmProductPicker onClose={() => setSgmPickerOpen(false)} onSelect={onPickSgm} />
      )}
    </div>
  )
}
