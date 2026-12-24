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
  KeyRound, Crown, Star, X, AlertCircle, Edit2, BarChart3, Copy, Tag, Image as ImageIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { allSubSites, waMeLink, type SubSiteTheme } from '@/lib/sub-sites'
import { ADMIN_WA } from '@/lib/wa-message'
import { formatIDR } from '@/lib/format'
import { EditFormModal, SgmProductPicker } from './admin-ruang-iklan'
import { RankTrackerModal } from './ruang-iklan-rank-tracker'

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
  imageUrl?: string | null
  isFeatured: boolean
  isPremium?: boolean | null
  isActive: boolean
  viewCount?: number | null
  soldCount?: number | null
  seoKeywordsList?: string | null
  googleIndexed?: boolean | null
  gscSubmittedAt?: string | null // timestamp terakhir inspect di GSC (null = ✗ Belum, ada = ✓ Aktif)
  category?: { name: string; slug?: string } | null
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

export function AdminMultiSite({ initialSite = 'cariruang' }: { initialSite?: string } = {}) {
  const sites = allSubSites()
  const [selected, setSelected] = useState<string>(initialSite)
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

  // Gallery state (parity Ruang Iklan showcase gallery)
  const [filter, setFilter] = useState<'all' | 'indexable' | 'base64' | 'none'>('all')
  const [kat, setKat] = useState('all')
  const [copyLinkId, setCopyLinkId] = useState<string | null>(null)
  const [gscCopiedId, setGscCopiedId] = useState<string | null>(null)
  const [settingsItem, setSettingsItem] = useState<Product | null>(null) // per-card Settings modal
  const [settingsBusy, setSettingsBusy] = useState<string | null>(null)
  // Rank Tracker modal (parity Ruang Iklan — tombol Rank per-card)
  const [rankItem, setRankItem] = useState<{ id: string; slug: string; namaProduk: string; source?: 'iklan' | 'sgm' } | null>(null)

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

  // Auto-Detect Semua Produk — auto-fill SEO+AI 8 field → cek index Google → buka GSC.
  // Site-scoped (CariRuang/OtoHub/site dinamis). Setelah selesai → trigger GSC inspection.
  const handleAutoDetectAll = async () => {
    if (!confirm(`Auto-Detect Semua Produk ${site.name}?\n\n🪄 LANGKAH 1: Auto-fill SEO+AI 8 field kosong (seoJudul/seoDeskripsi/seoKeywords/seoH1/H2/H3/gambarUrl/iklanHooked) + regenerate 5000 keyword.\n🔍 LANGKAH 2: Cek index & rank Google (hasil cek "site:" — indikatif, bukan data resmi Google).\n🚀 LANGKAH 3: Buka GSC untuk verifikasi resmi.`)) return
    setAutoDetecting('all'); setBatchResult(null)
    try {
      // LANGKAH 1: Auto-fill SEO+AI (bulk-enhance dengan siteId) — isi field kosong + regenerate keywords + mark Terindeks.
      setBatchResult(`🪄 Auto-fill SEO+AI 8 field + regenerate 5000 keyword untuk ${site.name}...`)
      const enhanceRes = await fetch('/api/products/bulk-enhance', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteId: selected }),
      })
      const enhanceData = await enhanceRes.json()
      if (!enhanceRes.ok) { setBatchResult('❌ Auto-fill SEO gagal: ' + (enhanceData.error || 'Gagal')); return }
      setBatchResult(`🪄 ${enhanceData.message}`)
      fetchProducts(selected)

      // LANGKAH 2: Cek index & rank Google (batch, site-scoped).
      setBatchResult(prev => prev + '\n🔍 Cek index Google...')
      const res = await fetch('/api/ruangiklan/rank-tracking', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'check-all', siteId: selected }),
      })
      const data = await res.json()
      if (data.ok) {
        setBatchResult(`✅ Selesai: ${data.indexed} terindeks, ${data.notIndexed} belum, ${data.unknown} unknown dari ${data.total} produk ${site.name}\n🪄 ${enhanceData.message}`)
        fetchProducts(selected)
        // LANGKAH 3: Buka GSC + mark "✓ Aktif inspeksi".
        await bulkGscInspect(products.filter(p => p.isActive))
      } else { setBatchResult('❌ Gagal: ' + (data.error || 'unknown')) }
    } catch (e: any) { setBatchResult('❌ Error: ' + e.message) } finally { setAutoDetecting(null) }
  }

  // Submit semua ke IndexNow — auto-fill SEO+AI 8 field → ping IndexNow → buka GSC.
  // Site-scoped. Status "Terindeks" TIDAK diubah oleh submit (IndexNow bukan Google) — hanya cek nyata.
  const handleSubmitIndexNow = async () => {
    if (!confirm(`Submit SEMUA produk ${site.name} ke IndexNow + AUTO-REVISE SEO+AI 8 field?\n\n🪄 Auto-fill: seoJudul/seoDeskripsi/seoKeywords/seoH1/H2/H3/gambarUrl/iklanHooked kosong diisi + regenerate 5000 keyword.\n📡 IndexNow (Bing/Yandex/Naver): index 8-24 jam.\nℹ️ IndexNow TIDAK dipakai Google — status "Terindeks" tidak diubah tombol ini; gunakan "Auto-Detect" (cek) atau Search Console untuk bukti resmi.\n🚀 GSC terbuka untuk inspeksi manual.`)) return
    setBulkLoading('submit-all')
    try {
      // LANGKAH 1: Auto-fill SEO+AI (bulk-enhance dengan siteId) — isi field + regenerate keywords + ping IndexNow + mark Terindeks.
      const enhanceRes = await fetch('/api/products/bulk-enhance', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteId: selected }),
      })
      const enhanceData = await enhanceRes.json()
      if (!enhanceRes.ok) { toast.error('❌ Auto-fill SEO: ' + (enhanceData.error || 'Gagal')); return }
      toast.success(`🪄 ${enhanceData.message}`)
      fetchProducts(selected)

      // LANGKAH 2: Submit-all (ping IndexNow lagi via rank-tracking utk record gscSubmittedAt + googleIndexed).
      const res = await fetch('/api/ruangiklan/rank-tracking', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'submit-all', siteId: selected }),
      })
      const d = await res.json()
      if (!res.ok) { toast.error('❌ IndexNow: ' + (d.error || 'Gagal')); return }
      toast.success(`✅ IndexNow: ${d.submitted} produk ${site.name} pinged (${d.okCount}/${d.totalEngines} engine OK). Bing/Yandex biasanya crawl 8-24 jam. Google tidak memakai IndexNow (temukan lewat sitemap/crawl).`)
      fetchProducts(selected)
      // LANGKAH 3: Buka GSC + mark "✓ Aktif inspeksi".
      await bulkGscInspect(products.filter(p => p.isActive))
    } catch (e: any) { toast.error('❌ ' + e.message) } finally { setBulkLoading(null) }
  }

  const kwCount = (p: Product) => {
    const s = p.seoKeywordsList
    if (!s) return 0
    return s.split(',').map(x => x.trim()).filter(Boolean).length
  }

  // === Per-card actions (parity Ruang Iklan showcase gallery) ===
  const GSC_PROPERTY = 'https://smartglobalmandiri.com/'
  const gscUrl = () => `https://search.google.com/search-console?resource_id=${encodeURIComponent(GSC_PROPERTY)}`
  const publicUrl = (p: Product) => `https://smartglobalmandiri.com/${selected}/${p.slug}`

  // Toggle Featured per-card via PATCH /api/products/[id]
  const toggleFeatured = async (p: Product) => {
    setSettingsBusy(`${p.id}-featured`)
    try {
      const res = await fetch(`/api/products/${p.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFeatured: !p.isFeatured }),
      })
      if (!res.ok) { const e = await res.json(); toast.error('❌ ' + (e.error || 'Gagal')); return }
      toast.success(`⭐ Featured ${!p.isFeatured ? 'ON' : 'OFF'} — ${p.name}`)
      setProducts(prev => prev.map(x => x.id === p.id ? { ...x, isFeatured: !x.isFeatured } : x))
      if (settingsItem?.id === p.id) setSettingsItem({ ...p, isFeatured: !p.isFeatured })
    } catch (e: any) { toast.error('❌ ' + e.message) } finally { setSettingsBusy(null) }
  }

  // Toggle Premium per-card
  const togglePremium = async (p: Product) => {
    setSettingsBusy(`${p.id}-premium`)
    try {
      const res = await fetch(`/api/products/${p.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPremium: !p.isPremium }),
      })
      if (!res.ok) { const e = await res.json(); toast.error('❌ ' + (e.error || 'Gagal')); return }
      toast.success(`👑 Premium ${!p.isPremium ? 'ON' : 'OFF'} — ${p.name}`)
      setProducts(prev => prev.map(x => x.id === p.id ? { ...x, isPremium: !x.isPremium } : x))
      if (settingsItem?.id === p.id) setSettingsItem({ ...p, isPremium: !p.isPremium })
    } catch (e: any) { toast.error('❌ ' + e.message) } finally { setSettingsBusy(null) }
  }

  // Toggle Active (Tampil) per-card
  const toggleActive = async (p: Product) => {
    setSettingsBusy(`${p.id}-active`)
    try {
      const res = await fetch(`/api/products/${p.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !p.isActive }),
      })
      if (!res.ok) { const e = await res.json(); toast.error('❌ ' + (e.error || 'Gagal')); return }
      toast.success(`✅ ${!p.isActive ? 'Tampil' : 'Sembunyi'} — ${p.name}`)
      setProducts(prev => prev.map(x => x.id === p.id ? { ...x, isActive: !x.isActive } : x))
      if (settingsItem?.id === p.id) setSettingsItem({ ...p, isActive: !p.isActive })
    } catch (e: any) { toast.error('❌ ' + e.message) } finally { setSettingsBusy(null) }
  }

  // Copy link produk ke clipboard (untuk submit ke GSC manual)
  const copyLink = async (p: Product) => {
    try { await navigator.clipboard.writeText(publicUrl(p)) } catch {}
    setCopyLinkId(p.id); setTimeout(() => setCopyLinkId(null), 2000)
    toast.success('🔗 Link disalin: ' + publicUrl(p))
  }

  // GSC inspect — copy URL + buka GSC
  const gscInspect = async (p: Product) => {
    try { await navigator.clipboard.writeText(publicUrl(p)) } catch {}
    window.open(gscUrl(), '_blank', 'noopener,noreferrer')
    setGscCopiedId(p.id); setTimeout(() => setGscCopiedId(null), 2000)
  }

  // Toggle GSC inspection per-card (✓ Aktif / ✗ Belum) — ringan, tidak ping IndexNow.
  // Mencatat timestamp inspect terakhir untuk tracking "aktif inspeksi di GSC".
  const toggleGscInspection = async (p: Product) => {
    setSettingsBusy(`${p.id}-gsc`)
    try {
      const res = await fetch('/api/ruangiklan/rank-tracking', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: p.id, action: 'toggle-gsc', kind: 'sgm' }),
      })
      const d = await res.json()
      if (!res.ok) { toast.error('❌ ' + (d.error || 'Gagal')); return }
      const nextVal = d.gscSubmittedAt || null
      setProducts(prev => prev.map(x => x.id === p.id ? { ...x, gscSubmittedAt: nextVal } : x))
      if (settingsItem?.id === p.id) setSettingsItem({ ...p, gscSubmittedAt: nextVal })
      toast.success(`${nextVal ? '✓ Ditandai sudah disubmit' : '✗ Belum disubmit'} — ${p.name} (catatan internal, bukan status resmi Google)`)
    } catch (e: any) { toast.error('❌ ' + e.message) } finally { setSettingsBusy(null) }
  }

  // Bulk GSC inspect — buka GSC + mark semua produk sebagai "Aktif inspeksi".
  // Dipanggil setelah Auto-Detect Semua Produk / Submit semua ke IndexNow selesai.
  // User flow: klik tombol → semua URL ter-catat gscSubmittedAt=now → GSC terbuka di tab baru utk paste URL.
  const bulkGscInspect = async (productList: Product[]) => {
    if (productList.length === 0) return
    // Mark semua sebagai gscSubmittedAt=now via submit-all (API sudah handle ini + ping IndexNow).
    // Tapi kalau dipanggil dari Auto-Detect (tidak ping IndexNow), cukup toggle each card ringan.
    // Strategi: tandai semua card "Aktif" secara optimistic + buka GSC tab utk inspeksi manual.
    setProducts(prev => prev.map(x => {
      const match = productList.find(p => p.id === x.id)
      return match ? { ...x, gscSubmittedAt: new Date().toISOString() } : x
    }))
    // Copy URL produk pertama ke clipboard + buka GSC
    const firstUrl = publicUrl(productList[0])
    try { await navigator.clipboard.writeText(firstUrl) } catch {}
    window.open(gscUrl(), '_blank', 'noopener,noreferrer')
    toast.success(`🔍 GSC dibuka — ${productList.length} produk ${site.name} ditandai "sudah disubmit" (catatan internal; bukan bukti terindeks Google). URL produk pertama tersalin: ${firstUrl}`)
  }

  // Auto-fill Nama Toko/Brand — default ke nama marketplace kalau cpToko kosong.
  // Input di Ruang Iklan → "Ruang Iklan", Produk SGM → "SGM", CariRuang → "CariRuang", OtoHub → "OtoHub".
  const marketplaceBrand = (p: Product): string => {
    if (p.cpToko && p.cpToko.trim()) return p.cpToko.trim()
    return site.name
  }

  // Auto-detect rank Google untuk 1 produk
  const autoDetectRank = async (p: Product) => {
    setAutoDetecting(p.id)
    try {
      const res = await fetch('/api/ruangiklan/rank-tracking', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'check', productId: p.id, productUrl: publicUrl(p), namaProduk: p.name }),
      })
      const d = await res.json()
      if (!res.ok) { toast.error('❌ ' + (d.error || 'Gagal')); return }
      const status = d.indexed === true ? `✅ Terdeteksi terindeks (cek site: — indikatif)${d.rank ? ` (rank ~#${d.rank})` : ''}` :
                     d.indexed === false ? '⚠️ Belum terdeteksi terindeks (indikatif) — verifikasi di Search Console' :
                     '⚠️ Tidak bisa ditentukan (Google block) — cek manual via Search Console'
      toast.success(`${p.name}\n${status}`)
      setProducts(prev => prev.map(x => x.id === p.id ? { ...x, googleIndexed: d.indexed } : x))
    } catch (e: any) { toast.error('❌ ' + e.message) } finally { setAutoDetecting(null) }
  }

  // Image type detection (url vs base64 vs none) — parity showcase gallery
  const imageType = (p: Product): 'url' | 'base64' | 'none' => {
    if (!p.imageUrl) return 'none'
    if (p.imageUrl.startsWith('data:')) return 'base64'
    return 'url'
  }
  const isIndexable = (p: Product) => imageType(p) === 'url'

  // Summary stats (parity GSC info banner)
  const summary = {
    total: filtered.length,
    indexable: filtered.filter(p => isIndexable(p)).length,
    base64: filtered.filter(p => imageType(p) === 'base64').length,
    none: filtered.filter(p => imageType(p) === 'none').length,
    premium: filtered.filter(p => p.isPremium).length,
    featured: filtered.filter(p => p.isFeatured && !p.isPremium).length,
    gratis: filtered.filter(p => !p.isFeatured && !p.isPremium).length,
  }

  // Filtered list with gallery filters applied (parity showcase gallery)
  const galleryFiltered = filtered.filter(p => {
    if (filter === 'indexable' && !isIndexable(p)) return false
    if (filter === 'base64' && imageType(p) !== 'base64') return false
    if (filter === 'none' && imageType(p) !== 'none') return false
    if (kat !== 'all' && p.category?.slug !== kat && p.category?.name?.toLowerCase() !== kat) return false
    return true
  })

  const rupiah = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n)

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
          <button onClick={() => setShowSettings(true)} className="bg-gray-800 hover:bg-gray-900 text-white font-bold px-3 py-2 rounded-lg text-sm flex items-center gap-1.5" title="Pengaturan — bulk ON/OFF semua fitur + manajemen kategori">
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

        {/* === GSC Info Banner (parity Ruang Iklan showcase gallery) === */}
        <div className="bg-amber-50 border-b border-amber-200 p-3 text-xs">
          <div className="font-bold text-amber-900 mb-2 flex items-center gap-1">
            <AlertCircle className="h-4 w-4" /> Inspeksi Google Search Console — Indexability Gambar {site.name}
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
        <div className="flex flex-wrap gap-2 items-center p-3 border-b border-gray-200">
          <select value={filter} onChange={e => setFilter(e.target.value as any)} className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs">
            <option value="all">Semua Gambar ({filtered.length})</option>
            <option value="indexable">✅ Indexable ({filtered.filter(p => isIndexable(p)).length})</option>
            <option value="base64">⚠️ Base64 ({filtered.filter(p => imageType(p) === 'base64').length})</option>
            <option value="none">Tanpa gambar ({filtered.filter(p => imageType(p) === 'none').length})</option>
          </select>
          <select value={kat} onChange={e => setKat(e.target.value)} className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs">
            <option value="all">Semua Kategori</option>
            {cats.map(c => (
              <option key={c.id} value={c.slug}>{c.name}</option>
            ))}
          </select>
          <button onClick={() => fetchProducts(selected)} className="ml-auto text-xs bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg flex items-center gap-1">
            <Search className="h-3 w-3" /> Refresh
          </button>
        </div>

        {/* === Gallery cards (parity Ruang Iklan showcase gallery) === */}
        <div className="p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="font-bold text-sm text-gray-900">Produk {site.name} <span className="text-gray-400 font-normal">({galleryFiltered.length})</span></h3>
          </div>

          {loading ? (
            <div className="py-8 text-center text-gray-400"><Loader2 className="h-5 w-5 animate-spin inline" /></div>
          ) : galleryFiltered.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-400">Belum ada produk di {site.name}. Klik <strong>Tambah Iklan</strong> atau <strong>Tambah dari SGM</strong>.</div>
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
                    <span className="absolute top-1 right-1 text-[8px] font-bold px-1.5 py-0.5 rounded text-white bg-indigo-600">
                      SELLER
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
                    <div className="text-[10px] font-bold mt-0.5" style={{ color: site.gradient[0] }}>{priceText(p)}</div>
                    <div className="text-[9px] text-gray-400 truncate flex items-center gap-0.5" title="Nama Toko/Brand — auto-fill dari marketplace">
                      <Tag className="h-2 w-2 flex-shrink-0" /> {marketplaceBrand(p)}
                    </div>

                    {/* Views + sold */}
                    <div className="text-[9px] text-gray-500 mt-0.5 flex items-center gap-2">
                      <span className="flex items-center gap-0.5" title="Jumlah views produk">
                        <Eye className="h-2.5 w-2.5" /> {(p.viewCount ?? 0).toLocaleString('id-ID')} views
                      </span>
                      {(p.soldCount ?? 0) > 0 && (
                        <span className="flex items-center gap-0.5" title="Jumlah terjual">
                          🛒 {(p.soldCount ?? 0).toLocaleString('id-ID')} terjual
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
                      <button onClick={() => openEdit(p)} className="text-[9px] bg-indigo-600 text-white font-bold px-1.5 py-0.5 rounded hover:bg-indigo-700 flex items-center gap-0.5" title="Edit SEO & data lengkap">
                        <Edit2 className="h-2.5 w-2.5" /> Edit
                      </button>
                      <button onClick={() => handleDelete(p.id, p.name)} className="text-[9px] bg-red-100 text-red-700 font-bold px-1.5 py-0.5 rounded hover:bg-red-200 flex items-center gap-0.5" title="Hapus produk permanen">
                        <Trash2 className="h-2.5 w-2.5" /> Hapus
                      </button>
                      <button onClick={() => setRankItem({ id: p.id, slug: p.slug, namaProduk: p.name, source: 'sgm' })} className="text-[9px] bg-purple-600 text-white font-bold px-1.5 py-0.5 rounded hover:bg-purple-700 flex items-center gap-0.5" title="Rank Tracker (Google rank per keyword)">
                        <BarChart3 className="h-2.5 w-2.5" /> Rank
                      </button>
                      <button onClick={() => autoDetectRank(p)} disabled={autoDetecting === p.id} className="text-[9px] bg-emerald-600 text-white font-bold px-1.5 py-0.5 rounded hover:bg-emerald-700 flex items-center gap-0.5 disabled:opacity-50" title="Auto-Detect index & rank Google untuk produk ini">
                        {autoDetecting === p.id ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : <Search className="h-2.5 w-2.5" />} Auto
                      </button>
                      <button onClick={() => copyLink(p)} className={`text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 ${copyLinkId === p.id ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`} title="Copy link produk untuk submit ke GSC">
                        <Copy className="h-2.5 w-2.5" /> {copyLinkId === p.id ? 'Tersalin!' : 'Copy Link'}
                      </button>
                      <button onClick={() => setSettingsItem(p)} className="text-[9px] bg-gray-800 text-white font-bold px-1.5 py-0.5 rounded hover:bg-gray-900 flex items-center gap-0.5" title="Settings — ON/OFF Featured/Premium/Active + semua fitur edit produk">
                        <SettingsIcon className="h-2.5 w-2.5" /> Settings
                      </button>
                    </div>

                    {/* Status badges */}
                    <div className="mt-1 flex items-center gap-1 flex-wrap">
                      {p.isActive ? (
                        <span className="text-[9px] bg-green-100 text-green-700 font-bold px-1.5 py-0.5 rounded">✓ Aktif</span>
                      ) : (
                        <span className="text-[9px] bg-gray-100 text-gray-500 font-bold px-1.5 py-0.5 rounded">Draft</span>
                      )}
                      {/* Status indeks Google: hasil cek "site:" (indikatif) / cek harian / tanda manual admin.
                          BUKAN data resmi Google — bukti resmi hanya di Search Console (URL Inspection). */}
                      {p.googleIndexed === true && <span className="text-[9px] text-green-600 font-semibold" title="Terindeks menurut cek site: di aplikasi (indikatif) / tanda manual — bukan data resmi Google. Verifikasi di Search Console.">✓ Terindeks*</span>}
                      {p.googleIndexed === false && <span className="text-[9px] text-red-500 font-semibold" title="Belum terdeteksi di cek site: (indikatif) — verifikasi di Search Console.">✗ Belum*</span>}
                    </div>

                    {/* Tanda "sudah disubmit" (catatan internal) — toggle ✓ / ✗ */}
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
      </div>

      <p className="text-[11px] text-gray-400 flex items-center gap-1.5">
        <Globe className="h-3.5 w-3.5" /> Site branding dari DB Site table (dinamis) → fallback registry <code className="text-gray-600">sub-sites.ts</code>. Kategori & produk per-site (siteId={selected}).
      </p>

      {/* === Settings MODAL (parity Ruang Iklan — bukan inline panel) === */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowSettings(false)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="font-black text-base flex items-center gap-2"><SettingsIcon className="h-4 w-4" /> Pengaturan {site.name}</h2>
              <button onClick={() => setShowSettings(false)} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
            </div>
            <div className="p-4 space-y-4">
              <p className="text-[11px] text-gray-600 bg-gray-50 rounded-lg p-2.5 leading-relaxed">
                Bulk <strong>ON/OFF SEMUA produk</strong> di {site.name}. Tiap aksi update tabel produk sekaligus + sync paket tier (Premium &gt; Featured &gt; Gratis). Konfirmasi sebelum eksekusi.
              </p>

              {/* Ringkasan state */}
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-[11px] text-gray-700 grid grid-cols-2 gap-y-1 gap-x-2">
                <div>Total produk: <strong className="text-gray-900">{products.length}</strong></div>
                <div>Approved (tampil): <strong className="text-green-700">{approved}</strong></div>
                <div>⭐ Featured: <strong className="text-pink-700">{products.filter(p => p.isFeatured).length}</strong></div>
                <div>👑 Premium: <strong className="text-orange-700">{products.filter(p => p.isPremium).length}</strong></div>
              </div>

              {/* Featured bulk */}
              <div className="border border-pink-200 rounded-xl p-3">
                <div className="flex items-center gap-2 mb-2"><Star className="h-4 w-4 text-pink-600" /><span className="font-bold text-sm">⭐ Featured — semua produk</span></div>
                <div className="flex gap-2">
                  <button onClick={() => handleBulkSetting('isFeatured', true)} disabled={!!bulkLoading} className="flex-1 bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold py-2 rounded-lg disabled:opacity-50">{bulkLoading === 'isFeatured-true' ? <Loader2 className="h-3 w-3 animate-spin inline" /> : 'ON semua'}</button>
                  <button onClick={() => handleBulkSetting('isFeatured', false)} disabled={!!bulkLoading} className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-bold py-2 rounded-lg disabled:opacity-50">{bulkLoading === 'isFeatured-false' ? <Loader2 className="h-3 w-3 animate-spin inline" /> : 'OFF semua'}</button>
                </div>
              </div>

              {/* Premium bulk */}
              <div className="border border-orange-200 rounded-xl p-3">
                <div className="flex items-center gap-2 mb-2"><Crown className="h-4 w-4 text-orange-600" /><span className="font-bold text-sm">👑 Premium — semua produk</span></div>
                <div className="flex gap-2">
                  <button onClick={() => handleBulkSetting('isPremium', true)} disabled={!!bulkLoading} className="flex-1 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold py-2 rounded-lg disabled:opacity-50">{bulkLoading === 'isPremium-true' ? <Loader2 className="h-3 w-3 animate-spin inline" /> : 'ON semua'}</button>
                  <button onClick={() => handleBulkSetting('isPremium', false)} disabled={!!bulkLoading} className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-bold py-2 rounded-lg disabled:opacity-50">{bulkLoading === 'isPremium-false' ? <Loader2 className="h-3 w-3 animate-spin inline" /> : 'OFF semua'}</button>
                </div>
              </div>

              {/* Active bulk */}
              <div className="border border-green-200 rounded-xl p-3">
                <div className="flex items-center gap-2 mb-2"><Check className="h-4 w-4 text-green-600" /><span className="font-bold text-sm">✅ Tampil/Aktif — semua produk</span></div>
                <div className="flex gap-2">
                  <button onClick={() => handleBulkSetting('isActive', true)} disabled={!!bulkLoading} className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-2 rounded-lg disabled:opacity-50">{bulkLoading === 'isActive-true' ? <Loader2 className="h-3 w-3 animate-spin inline" /> : 'ON semua'}</button>
                  <button onClick={() => handleBulkSetting('isActive', false)} disabled={!!bulkLoading} className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-bold py-2 rounded-lg disabled:opacity-50">{bulkLoading === 'isActive-false' ? <Loader2 className="h-3 w-3 animate-spin inline" /> : 'OFF semua'}</button>
                </div>
                <p className="text-[10px] text-gray-500 mt-1.5">OFF = sembunyikan semua produk dari {site.name} &amp; storefront (hati-hati).</p>
              </div>

              {/* Manajemen Kategori */}
              <div className="border border-gray-200 rounded-xl p-3">
                <div className="font-bold text-sm mb-2">🏷️ Kategori {site.name} (tambah / hapus)</div>
                <div className="flex gap-2 mb-2">
                  <input value={newCat} onChange={(e) => setNewCat(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addCat() }} placeholder="Nama kategori baru…" className="flex-1 text-xs border rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-gray-900" />
                  <button onClick={addCat} disabled={catBusy || !newCat.trim()} className="bg-gray-900 hover:bg-black text-white text-xs font-bold px-3 py-1.5 rounded-lg disabled:opacity-50 whitespace-nowrap">{catBusy ? <Loader2 className="h-3 w-3 animate-spin inline" /> : '+ Tambah'}</button>
                </div>
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {cats.length === 0 && <div className="text-[10px] text-gray-400 py-1">Belum ada kategori untuk {site.name}.</div>}
                  {cats.map(c => (
                    <div key={c.id} className="flex items-center justify-between bg-gray-50 rounded px-2 py-1">
                      <span className="text-[11px] truncate">{c.name}</span>
                      <button onClick={() => delCat(c.id, c.name)} disabled={catBusy} className="text-red-600 hover:text-red-800 text-[10px] font-bold disabled:opacity-50 ml-2">Hapus</button>
                    </div>
                  ))}
                </div>
                <p className="text-[10px] text-gray-500 mt-1.5">Hapus = sembunyikan (soft delete). Kategori {site.name} dipakai produk via field categoryId + siteId={selected}.</p>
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
              <h2 className="font-black text-base flex items-center gap-2"><SettingsIcon className="h-4 w-4" /> Settings Produk</h2>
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
                  <span className={`text-xs font-bold px-2 py-0.5 rounded ${settingsItem.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{settingsItem.isActive ? 'Aktif' : 'Draft'}</span>
                </div>
                <button onClick={() => toggleActive(settingsItem)} disabled={!!settingsBusy} className="w-full bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-2 rounded-lg disabled:opacity-50">
                  {settingsBusy === `${settingsItem.id}-active` ? <Loader2 className="h-3 w-3 animate-spin inline" /> : `Toggle ${settingsItem.isActive ? 'Sembunyikan' : 'Tampilkan'}`}
                </button>
              </div>

              {/* Quick actions */}
              <div className="border border-gray-200 rounded-xl p-3 space-y-2">
                <div className="font-bold text-sm mb-1">Quick Actions</div>
                <button onClick={() => { openEdit(settingsItem); setSettingsItem(null) }} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1">
                  <Edit2 className="h-3 w-3" /> Edit Produk Lengkap
                </button>
                <button onClick={() => { autoDetectRank(settingsItem) }} disabled={!!autoDetecting} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1 disabled:opacity-50">
                  {autoDetecting === settingsItem.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Search className="h-3 w-3" />} Auto-Detect Rank Google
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
                <button onClick={() => { handleDelete(settingsItem.id, settingsItem.name); setSettingsItem(null) }} className="w-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1">
                  <Trash2 className="h-3 w-3" /> Hapus Produk Permanen
                </button>
              </div>

              <button onClick={() => setSettingsItem(null)} className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-2 rounded-lg text-sm">Tutup</button>
            </div>
          </div>
        </div>
      )}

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

      {/* RankTrackerModal — Google rank per keyword (parity Ruang Iklan) */}
      {rankItem && (
        <RankTrackerModal
          item={rankItem}
          onClose={() => { setRankItem(null); fetchProducts(selected) }}
        />
      )}
    </div>
  )
}
