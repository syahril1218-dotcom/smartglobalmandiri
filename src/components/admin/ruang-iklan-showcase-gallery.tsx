'use client'
import { useState, useEffect } from 'react'
import type { IklanItem } from './admin-ruang-iklan'
import { ProductForm } from './admin-products'
import {
  ImageIcon, Crown, Star, Tag, ExternalLink, AlertCircle, Check, Loader2, Search, Copy,
  Plus, Edit2, Trash2, BarChart3, Eye, Settings, X, Contact, Network
} from 'lucide-react'

interface ShowcaseSeoItem {
  id: string; name: string; slug: string; price: number; originalPrice?: number | null
  imageUrl: string | null; category: string; toko: string; lokasi: string
  isFeatured?: boolean; isPremium?: boolean
  source: 'sgm' | 'iklan' | 'dummy'; link: string
  tier: 'premium' | 'featured' | 'gratis'
  imageType: 'url' | 'base64' | 'none' | 'other'
  indexable: boolean; seoNote: string; publicUrl: string
  views?: number | null
  sold?: number | null
  createdAt?: string | Date   // tanggal input produk (sort "Tanggal Input")
  priceLabel?: string | null  // CALL | Tanyakan | Diskusikan | Konsultasikan (null = pakai price)
  gscSubmittedAt?: string | null // timestamp terakhir inspect di GSC (null = ✗ Belum, ada = ✓ Aktif)
  masterId?: string | null    // Master-Slave: non-null = slave (salinan dari master antar website)
}
interface Summary {
  total: number; indexable: number; base64: number; none: number
  premium: number; featured: number; gratis: number
}

// Props dari parent (AdminRuangIklan) — supaya Galeri Showcase (SEO) punya
// edit/input/delete/fitur SAMA PERSIS dengan Iklan Seller: Edit SEO (buka form
// lengkap: Data/SEO/Marketplace/Premium/Status), Tambah Iklan, Hapus, Featured,
// Premium, Rank Tracker, Auto-Detect Rank Google, Copy Link, dll. Handler +
// form + API dipakai bersama (reuse), bukan duplikat.
// Opsi urutan produk di galeri (dipilih dari panel Settings global admin).
// default = urutan asli DB (tier+sold). az = nama A→Z. date = tanggal input terbaru.
// tier-asc = Gratis→Featured→Premium. tier-desc = Premium→Featured→Gratis.
export type SortKey = 'default' | 'az' | 'date' | 'tier-asc' | 'tier-desc'
const TIER_RANK: Record<string, number> = { gratis: 0, featured: 1, premium: 2 }

interface ShowcaseGalleryProps {
  iklanItems: IklanItem[]          // full iklan records dari parent (match by id)
  onEdit: (item: IklanItem) => void
  onAdd: () => void
  onDelete: (id: string) => void
  onToggleFeatured: (item: IklanItem) => void
  onTogglePremium: (item: IklanItem) => void
  onRank: (item: { id: string; slug: string; namaProduk: string; source?: 'iklan' | 'sgm' }) => void
  onAutoDetectRank: (item: { id: string; slug: string; namaProduk: string; source?: 'iklan' | 'sgm' }) => void
  onCopyLink: (item: { id: string; slug: string; namaProduk: string; source?: 'iklan' | 'sgm' }) => void
  onToggleGsc?: (item: { id: string; slug: string; namaProduk: string; source?: 'iklan' | 'sgm' }) => void  // toggle ✓ Aktif / ✗ Belum inspeksi GSC
  onEditSgm: (it: { id: string; name?: string }) => void   // SGM Edit → parent buka EditFormModal kind='sgm' (form IDENTIK seller)
  onDistributeIklan?: (item: IklanItem) => void   // Master-Slave: tarik iklan ke website lain
  onDistributeSgm?: (item: { id: string; name?: string; masterId?: string | null }) => void // Master-Slave: tarik produk SGM ke website lain
  slaveMap?: Record<string, number>               // masterId → jumlah slave (badge 👑)
  autoDetecting: string | null
  copyLinkId: string | null
  refreshKey: number               // parent increment setiap loadItems → trigger reload galeri
  query?: string                   // search text dari parent (cari nama/toko/slug)
  sort?: SortKey                   // urutan produk: default | az | date | tier-asc | tier-desc
}

const rupiah = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n)

const SOURCE_BADGE: Record<string, string> = { sgm: 'bg-blue-600', iklan: 'bg-indigo-600', dummy: 'bg-gray-700' }
const SOURCE_LABEL: Record<string, string> = { sgm: 'SGM', iklan: 'SELLER', dummy: 'CONTOH' }
const CAT_LABEL: Record<string, string> = {
  telepon: 'Telepon', nursecall: 'Nursecall', reparasi: 'Reparasi', rumah: 'Rumah',
  fashion: 'Fashion', kecantikan: 'Kecantikan', lainlain: 'Lain-lain',
}

// Properti GSC terdaftar sebagai "URL prefix" → resource_id HARUS berupa URL
// properti (https://smartglobalmandiri.com/), BUKAN URL halaman. Jika resource_id
// diisi URL halaman produk, GSC tidak bisa mencocokkan properti → inspect gagal
// ("tidak bisa di inspeksi di GSC"). GSC tidak punya deep-link pre-fill untuk
// URL Inspection, jadi alurnya: copy publicUrl → buka GSC pada properti →
// user paste di kotak "Inspect any URL".
const GSC_PROPERTY = 'https://smartglobalmandiri.com/'
const gscUrl = () =>
  `https://search.google.com/search-console?resource_id=${encodeURIComponent(GSC_PROPERTY)}`

export function RuangIklanShowcaseGallery(props: ShowcaseGalleryProps) {
  const {
    iklanItems, onEdit, onAdd, onDelete,
    onToggleFeatured, onTogglePremium, onRank, onAutoDetectRank, onCopyLink, onToggleGsc, onEditSgm,
    onDistributeIklan, onDistributeSgm, slaveMap,
    autoDetecting, copyLinkId, refreshKey, query, sort,
  } = props

  // Auto-fill Nama Toko/Brand — default ke "Ruang Iklan" kalau toko kosong.
  // Input di Ruang Iklan → brand default "Ruang Iklan" (atau cpToko seller kalau ada).
  const marketplaceBrand = (it: ShowcaseSeoItem): string => {
    if (it.toko && it.toko.trim()) return it.toko.trim()
    return 'Ruang Iklan'
  }

  const [items, setItems] = useState<ShowcaseSeoItem[]>([])
  const [summary, setSummary] = useState<Summary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<'all' | 'indexable' | 'base64' | 'none'>('all')
  const [kat, setKat] = useState('all')
  const [gscCopiedId, setGscCopiedId] = useState<string | null>(null)
  const [editingSgm, setEditingSgm] = useState<any>(null)
  // Per-product Settings MODAL — panel lengkap (ON/OFF Featured/Premium/Active + quick
  // actions Edit/Rank/Auto/Copy Link/Lihat Publik/GSC/Hapus) untuk 1 produk. Pakai MODAL
  // (bukan dropdown absolute) supaya tidak ter-clip overflow-hidden kartu → pasti bisa diklik.
  const [settingsItem, setSettingsItem] = useState<ShowcaseSeoItem | null>(null)
  const [settingsIklan, setSettingsIklan] = useState<IklanItem | null>(null)
  const [settingsSgm, setSettingsSgm] = useState<any>(null)   // full Product (untuk isActive)
  const [settingsBusy, setSettingsBusy] = useState<string | null>(null)
  const [sgmFormOpen, setSgmFormOpen] = useState(false)   // true = form SGM terbuka (edit ATAU tambah)
  const [sgmCats, setSgmCats] = useState<any[]>([])

  const load = async () => {
    setLoading(true); setError('')
    try {
      const res = await fetch('/api/ruangiklan/showcase')
      const data = await res.json()
      setItems(data.items || [])
      setSummary(data.summary || null)
    } catch (e: any) {
      setError(e?.message || 'Gagal memuat data showcase')
    } finally {
      setLoading(false)
    }
  }
  // Reload saat refreshKey berubah (parent panggil loadItems setelah mutasi:
  // edit/delete/toggle/approve/reject → galeri ikut refresh supaya CRUD sinkron).
  useEffect(() => { load() }, [refreshKey])

  // Ambil kategori produk (untuk form edit SGM inline — ProductForm butuh categories).
  useEffect(() => {
    fetch('/api/categories').then(r => r.json()).then(d => setSgmCats(d.categories || [])).catch(() => {})
  }, [])

  // Cari full IklanItem (dari parent) yang cocok dengan showcase item (by id),
  // supaya bisa diedit/dihapus/di-toggle persis seperti di Iklan Seller.
  const findIklan = (it: ShowcaseSeoItem): IklanItem | null =>
    iklanItems.find(i => i.id === it.id) || null

  // Edit produk SGM → delegate ke parent onEditSgm (buka EditFormModal kind='sgm',
  // form "Edit Iklan & SEO" IDENTIK seller — tab SEO+AI/Data/Premium). Tambah SGM masih inline di bawah.
  // Tambah produk SGM — buka ProductForm mode tambah (product=null → POST /api/products).
  const onAddSgm = () => { setEditingSgm(null); setSgmFormOpen(true) }
  // Hapus produk SGM — DELETE /api/products/[id] + reload (sama seperti Hapus iklan).
  const onDeleteSgm = async (it: ShowcaseSeoItem) => {
    if (!confirm(`Hapus produk SGM "${it.name}" permanen?`)) return
    try {
      const res = await fetch(`/api/products/${it.id}`, { method: 'DELETE' })
      if (!res.ok) { const e = await res.json(); alert('❌ ' + (e.error || 'Gagal hapus produk')); return }
      load()
    } catch (e: any) { alert('❌ ' + (e?.message || 'Gagal hapus produk')) }
  }
  // Toggle Featured produk SGM — PATCH /api/products/[id] { isFeatured } + reload.
  const onToggleFeaturedSgm = async (it: ShowcaseSeoItem) => {
    try {
      const res = await fetch(`/api/products/${it.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFeatured: !it.isFeatured }),
      })
      if (!res.ok) { const e = await res.json(); alert('❌ ' + (e.error || 'Gagal toggle featured')); return }
      load()
    } catch (e: any) { alert('❌ ' + (e?.message || 'Gagal toggle featured')) }
  }
  // Toggle Premium produk SGM — PATCH /api/products/[id] { isPremium } + reload
  // (disamakan dgn Iklan Seller: SGM sekarang bisa Premium, bukan cuma Featured).
  const onTogglePremiumSgm = async (it: ShowcaseSeoItem) => {
    try {
      const res = await fetch(`/api/products/${it.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPremium: !it.isPremium }),
      })
      if (!res.ok) { const e = await res.json(); alert('❌ ' + (e.error || 'Gagal toggle premium')); return }
      load()
    } catch (e: any) { alert('❌ ' + (e?.message || 'Gagal toggle premium')) }
  }

  // Buka Settings modal untuk 1 produk. SGM: fetch full Product dulu (butuh field isActive).
  const openSettings = async (it: ShowcaseSeoItem, iklan: IklanItem | null) => {
    setSettingsItem(it); setSettingsIklan(iklan); setSettingsSgm(null); setSettingsBusy(null)
    if (it.source === 'sgm') {
      try {
        const r = await fetch(`/api/products/${it.id}`); const d = await r.json()
        setSettingsSgm(d.product || d)
      } catch (e: any) { console.error('fetch sgm for settings failed', e) }
    }
  }
  const closeSettings = () => { setSettingsItem(null); setSettingsIklan(null); setSettingsSgm(null); setSettingsBusy(null) }

  // Toggle ON/OFF dari dalam Settings modal — PATCH langsung + update snapshot modal
  // (supaya state modal update real-time) + load() (supaya card galeri ikut refresh).
  // iklan: PATCH /api/ruangiklan { id, field, paket(sync tier) }. sgm: PATCH /api/products/[id].
  const modalToggle = async (field: 'isFeatured' | 'isPremium' | 'active') => {
    if (!settingsItem) return
    const isIklan = settingsItem.source === 'iklan'
    setSettingsBusy(field)
    try {
      if (field === 'isFeatured') {
        const newVal = !settingsItem.isFeatured
        if (isIklan && settingsIklan) {
          const paket = settingsIklan.isPremium ? 'premium' : newVal ? 'featured' : 'gratis'
          await fetch('/api/ruangiklan', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: settingsItem.id, isFeatured: newVal, paket }) })
          setSettingsIklan({ ...settingsIklan, isFeatured: newVal })
        } else {
          await fetch(`/api/products/${settingsItem.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isFeatured: newVal }) })
        }
        setSettingsItem({ ...settingsItem, isFeatured: newVal })
      } else if (field === 'isPremium') {
        const newVal = !settingsItem.isPremium
        if (isIklan && settingsIklan) {
          const paket = newVal ? 'premium' : settingsIklan.isFeatured ? 'featured' : 'gratis'
          await fetch('/api/ruangiklan', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: settingsItem.id, isPremium: newVal, paket }) })
          setSettingsIklan({ ...settingsIklan, isPremium: newVal })
        } else {
          await fetch(`/api/products/${settingsItem.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isPremium: newVal }) })
        }
        setSettingsItem({ ...settingsItem, isPremium: newVal })
      } else { // active
        const curActive = isIklan ? (settingsIklan?.status === 'approved') : (settingsSgm?.isActive)
        const newVal = !curActive
        if (isIklan) {
          await fetch('/api/ruangiklan', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: settingsItem.id, status: newVal ? 'approved' : 'pending' }) })
          if (settingsIklan) setSettingsIklan({ ...settingsIklan, status: newVal ? 'approved' : 'pending' })
        } else {
          await fetch(`/api/products/${settingsItem.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isActive: newVal }) })
          if (settingsSgm) setSettingsSgm({ ...settingsSgm, isActive: newVal })
        }
      }
      load()
    } catch (e: any) { alert('❌ ' + e.message) }
    finally { setSettingsBusy(null) }
  }

  const q = (query || '').toLowerCase().trim()
  const filtered = items.filter(it => {
    const f =
      filter === 'indexable' ? it.indexable :
      filter === 'base64' ? it.imageType === 'base64' :
      filter === 'none' ? it.imageType === 'none' : true
    const k = kat === 'all' ? true : it.category === kat
    const s = !q || (it.name || '').toLowerCase().includes(q) || (it.toko || '').toLowerCase().includes(q) || (it.slug || '').toLowerCase().includes(q)
    return f && k && s
  })
  // Urutan produk (dari panel Settings global): A-Z | Tanggal Input (terbaru di atas) |
  // tier Gratis→Featured→Premium | tier Premium→Featured→Gratis. default = urutan asli DB.
  const sortedFiltered = sort && sort !== 'default'
    ? [...filtered].sort((a, b) => {
        if (sort === 'az') return (a.name || '').localeCompare(b.name || '')
        if (sort === 'date') return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        if (sort === 'tier-asc') return (TIER_RANK[a.tier] ?? 0) - (TIER_RANK[b.tier] ?? 0)
        if (sort === 'tier-desc') return (TIER_RANK[b.tier] ?? 0) - (TIER_RANK[a.tier] ?? 0)
        return 0
      })
    : filtered

  if (loading) {
    return (
      <div className="text-center py-12 text-gray-500">
        <Loader2 className="h-6 w-6 animate-spin inline mr-2" />
        Memuat semua gambar showcase (sgm + iklan)…
      </div>
    )
  }
  if (error) {
    return (
      <div className="text-center py-12 text-red-500">
        <AlertCircle className="h-6 w-6 inline mr-2" /> {error}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* Toolbar — SAMA dengan Iklan Seller: Tambah Iklan (buka form lengkap) */}
      <div className="flex flex-wrap gap-2 items-center bg-white border border-gray-200 rounded-xl p-3">
        <button
          onClick={onAdd}
          className="bg-indigo-600 text-white font-bold px-4 py-2 rounded-lg text-sm hover:bg-indigo-700 flex items-center gap-1.5"
        >
          <Plus className="h-4 w-4" /> Tambah Iklan
        </button>
        <button
          onClick={onAddSgm}
          className="bg-blue-600 text-white font-bold px-4 py-2 rounded-lg text-sm hover:bg-blue-700 flex items-center gap-1.5"
        >
          <Plus className="h-4 w-4" /> Tambah Produk SGM
        </button>
        <p className="text-[11px] text-gray-500 leading-snug flex-1 min-w-[200px]">
          <strong>Edit · Hapus · Tambah · Featured · Premium · Tier</strong> untuk SEMUA produk (disamakan
          dengan Iklan Seller — tiap kartu punya label tier <strong>Basic/Features/Premium</strong> + toggle
          Featured &amp; Premium untuk ubah tier langsung):
          iklan <span className="font-bold text-indigo-600">SELLER</span> &amp; ex-CONTOH (form lengkap Data ·
          SEO · Marketplace · Premium · Status + Premium/Rank/Auto-Detect/Copy) + produk{' '}
          <span className="font-bold text-blue-600">SGM</span> (form Data · SEO · Spesifikasi/Marketplace).
        </p>
      </div>

      {/* Ringkasan SEO / indexability gambar */}
      {summary && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs">
          <div className="font-bold text-amber-900 mb-2 flex items-center gap-1">
            <AlertCircle className="h-4 w-4" /> Inspeksi Google Search Console — Indexability Gambar Ruang Iklan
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
            <strong>Cara inspect di GSC:</strong> klik <strong>GSC</strong> → URL halaman tersalin otomatis → GSC terbuka pada properti <code>smartglobalmandiri.com</code> → paste di kotak <em>"Inspect any URL"</em> → <em>Inspect</em>. GSC memeriksa <strong>halaman</strong> (gambar ikut terindex saat halaman di-crawl), bukan URL gambar langsung.
          </p>
        </div>
      )}

      {/* Filter bar */}
      <div className="flex flex-wrap gap-2 items-center">
        <select value={filter} onChange={e => setFilter(e.target.value as any)} className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs">
          <option value="all">Semua Gambar ({items.length})</option>
          <option value="indexable">✅ Indexable ({items.filter(i => i.indexable).length})</option>
          <option value="base64">⚠️ Base64 ({items.filter(i => i.imageType === 'base64').length})</option>
          <option value="none">Tanpa gambar ({items.filter(i => i.imageType === 'none').length})</option>
        </select>
        <select value={kat} onChange={e => setKat(e.target.value)} className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs">
          <option value="all">Semua Kategori</option>
          {Object.entries(CAT_LABEL).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <button onClick={load} className="ml-auto text-xs bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg flex items-center gap-1">
          <Search className="h-3 w-3" /> Refresh
        </button>
      </div>

      {/* Gallery grid — SEMUA gambar yang tampil di /ruangiklan */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {sortedFiltered.map(it => {
          const iklan = it.source === 'iklan' ? findIklan(it) : null
          return (
          <div key={it.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden flex flex-col">
            <div className="relative bg-gray-50" style={{ height: '120px' }}>
              {it.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={it.imageUrl} alt={it.name} className="w-full h-full object-contain" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-300">
                  <ImageIcon className="h-8 w-8" />
                </div>
              )}
              <span className={`absolute top-1 right-1 text-[8px] font-bold px-1.5 py-0.5 rounded text-white ${SOURCE_BADGE[it.source]}`}>
                {SOURCE_LABEL[it.source]}
              </span>
              {it.isPremium ? (
                <span className="absolute top-1 left-1 text-[8px] font-bold px-1.5 py-0.5 rounded bg-gradient-to-r from-yellow-500 to-orange-500 text-white flex items-center gap-0.5">
                  <Crown className="h-2.5 w-2.5" />PREMIUM
                </span>
              ) : it.isFeatured ? (
                <span className="absolute top-1 left-1 text-[8px] font-bold px-1.5 py-0.5 rounded bg-yellow-400 text-yellow-900 flex items-center gap-0.5">
                  <Star className="h-2.5 w-2.5" />FEATURED
                </span>
              ) : null}
            </div>
            <div className="p-2 flex flex-col flex-1">
              <h4 className="text-[11px] font-bold text-gray-800 line-clamp-2 min-h-[1.6rem] leading-tight">{it.name}</h4>
              <div className="text-[10px] text-brand font-bold mt-0.5">{it.priceLabel ? `📞 ${it.priceLabel}` : rupiah(it.price)}</div>
              <div className="text-[9px] text-gray-400 truncate flex items-center gap-0.5" title="Nama Toko/Brand — auto-fill 'Ruang Iklan' jika kosong">
                <Tag className="h-2 w-2 flex-shrink-0" /> {marketplaceBrand(it)}
              </div>

              {/* Views per produk — iklan & sgm: viewCount (real). sgm juga tampil soldCount.
                  dummy: tidak ada views (data contoh). */}
              <div className="text-[9px] text-gray-500 mt-0.5 flex items-center gap-2">
                {it.views != null ? (
                  <span className="flex items-center gap-0.5" title="Jumlah views produk">
                    <Eye className="h-2.5 w-2.5" /> {it.views.toLocaleString('id-ID')} views
                  </span>
                ) : (
                  <span className="text-gray-300">— contoh —</span>
                )}
                {it.sold != null && it.sold > 0 && (
                  <span className="flex items-center gap-0.5" title="Jumlah terjual">
                    🛒 {it.sold.toLocaleString('id-ID')} terjual
                  </span>
                )}
              </div>

              {/* SEO indexability badge */}
              <div className={`mt-1 text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 ${it.indexable ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`} title={it.seoNote}>
                {it.indexable ? <Check className="h-2.5 w-2.5" /> : <AlertCircle className="h-2.5 w-2.5" />}
                {it.indexable ? 'Indexable' : it.imageType === 'base64' ? 'Base64 — tidak terindex' : 'Tanpa gambar'}
              </div>

              {/* GSC inspect actions */}
              <div className="mt-1 flex items-center gap-2 text-[9px]">
                <a href={it.publicUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center gap-0.5" title={it.publicUrl}>
                  <ExternalLink className="h-2.5 w-2.5" /> Buka
                </a>
                <button
                  onClick={async () => {
                    try { await navigator.clipboard.writeText(it.publicUrl) } catch {}
                    window.open(gscUrl(), '_blank', 'noopener,noreferrer')
                    setGscCopiedId(it.id); setTimeout(() => setGscCopiedId(null), 2000)
                  }}
                  className="ml-auto text-indigo-600 hover:underline flex items-center gap-0.5"
                  title="Copy URL halaman → buka Google Search Console → paste di kotak 'Inspect any URL'"
                >
                  <Search className="h-2.5 w-2.5" /> {gscCopiedId === it.id ? 'URL disalin!' : 'GSC'}
                </button>
              </div>

              {/* === CRUD actions — SGM & iklan seller IDENTIK (tanpa perbedaan):
                  Edit/Hapus/Rank/Auto-Detect/Copy Link untuk SEMUA produk + tombol Settings
                  (buka modal ON/OFF Featured/Premium/Active + quick actions). Tier badge &
                  toggle Featured/Premium dipindah ke dlm modal Settings supaya card ringkas. */}
              {it.source === 'iklan' && iklan && (
                <div className="mt-1.5 pt-1.5 border-t border-gray-100 flex flex-wrap items-center gap-1">
                  <button onClick={() => onEdit(iklan)} className="text-[9px] bg-indigo-600 text-white font-bold px-1.5 py-0.5 rounded hover:bg-indigo-700 flex items-center gap-0.5" title="Edit SEO & data lengkap">
                    <Edit2 className="h-2.5 w-2.5" /> Edit
                  </button>
                  <button onClick={() => onDistributeIklan?.(iklan)} className="text-[9px] bg-purple-100 text-purple-700 font-bold px-1.5 py-0.5 rounded hover:bg-purple-200 flex items-center gap-0.5" title="Tarik ke website lain (Master-Slave — muncul di semua website, SEO per dashboard)">
                    <Network className="h-2.5 w-2.5" /> Tarik
                  </button>
                  {iklan.masterId && (
                    <span className="text-[9px] font-black text-sky-700 bg-sky-50 border border-sky-200 px-1 py-0.5 rounded">🔗 SLAVE</span>
                  )}
                  {!iklan.masterId && (slaveMap?.[iklan.id] || 0) > 0 && (
                    <span className="text-[9px] font-black text-amber-700 bg-amber-50 border border-amber-200 px-1 py-0.5 rounded">👑 MASTER ×{slaveMap?.[iklan.id]}</span>
                  )}
                  <button onClick={() => onDelete(iklan.id)} className="text-[9px] bg-red-100 text-red-700 font-bold px-1.5 py-0.5 rounded hover:bg-red-200 flex items-center gap-0.5" title="Hapus iklan permanen">
                    <Trash2 className="h-2.5 w-2.5" /> Hapus
                  </button>
                  <button onClick={() => onRank(iklan)} className="text-[9px] bg-purple-600 text-white font-bold px-1.5 py-0.5 rounded hover:bg-purple-700 flex items-center gap-0.5" title="Rank Tracker (Google rank per keyword)">
                    <BarChart3 className="h-2.5 w-2.5" /> Rank
                  </button>
                  <button onClick={() => onAutoDetectRank(iklan)} disabled={autoDetecting === iklan.id} className="text-[9px] bg-emerald-600 text-white font-bold px-1.5 py-0.5 rounded hover:bg-emerald-700 flex items-center gap-0.5 disabled:opacity-50" title="Auto-Detect index & rank Google untuk produk ini">
                    {autoDetecting === iklan.id ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : <Search className="h-2.5 w-2.5" />} Auto
                  </button>
                  <button onClick={() => onCopyLink(iklan)} className={`text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 ${copyLinkId === iklan.id ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`} title="Copy link produk untuk submit ke GSC">
                    <Copy className="h-2.5 w-2.5" /> {copyLinkId === iklan.id ? 'Tersalin!' : 'Copy Link'}
                  </button>
                  <button onClick={() => openSettings(it, iklan)} className="text-[9px] bg-gray-800 text-white font-bold px-1.5 py-0.5 rounded hover:bg-gray-900 flex items-center gap-0.5" title="Settings — ON/OFF Featured/Premium/Active + semua fitur edit produk">
                    <Settings className="h-2.5 w-2.5" /> Settings
                  </button>
                </div>
              )}
              {it.source === 'iklan' && !iklan && (
                <div className="mt-1.5 pt-1.5 border-t border-gray-100 text-[9px] text-gray-400">
                  Data iklan tidak ditemukan di list — klik Refresh.
                </div>
              )}
              {it.source === 'sgm' && (
                <div className="mt-1.5 pt-1.5 border-t border-gray-100 flex flex-wrap items-center gap-1">
                  <button onClick={() => onEditSgm(it)} className="text-[9px] bg-indigo-600 text-white font-bold px-1.5 py-0.5 rounded hover:bg-indigo-700 flex items-center gap-0.5" title="Edit SEO & data lengkap">
                    <Edit2 className="h-2.5 w-2.5" /> Edit
                  </button>
                  <button onClick={() => onDistributeSgm?.(it)} className="text-[9px] bg-purple-100 text-purple-700 font-bold px-1.5 py-0.5 rounded hover:bg-purple-200 flex items-center gap-0.5" title="Tarik ke website lain (Master-Slave — muncul di semua website, SEO per dashboard)">
                    <Network className="h-2.5 w-2.5" /> Tarik
                  </button>
                  {!it.masterId && (slaveMap?.[it.id] || 0) > 0 && (
                    <span className="text-[9px] font-black text-amber-700 bg-amber-50 border border-amber-200 px-1 py-0.5 rounded">👑 MASTER ×{slaveMap?.[it.id]}</span>
                  )}
                  {it.masterId && (
                    <span className="text-[9px] font-black text-sky-700 bg-sky-50 border border-sky-200 px-1 py-0.5 rounded">🔗 SLAVE</span>
                  )}
                  <button onClick={() => onDeleteSgm(it)} className="text-[9px] bg-red-100 text-red-700 font-bold px-1.5 py-0.5 rounded hover:bg-red-200 flex items-center gap-0.5" title="Hapus produk SGM permanen">
                    <Trash2 className="h-2.5 w-2.5" /> Hapus
                  </button>
                  <button onClick={() => onRank({ id: it.id, slug: it.slug, namaProduk: it.name, source: 'sgm' })} className="text-[9px] bg-purple-600 text-white font-bold px-1.5 py-0.5 rounded hover:bg-purple-700 flex items-center gap-0.5" title="Rank Tracker (Google rank per keyword)">
                    <BarChart3 className="h-2.5 w-2.5" /> Rank
                  </button>
                  <button onClick={() => onAutoDetectRank({ id: it.id, slug: it.slug, namaProduk: it.name, source: 'sgm' })} disabled={autoDetecting === it.id} className="text-[9px] bg-emerald-600 text-white font-bold px-1.5 py-0.5 rounded hover:bg-emerald-700 flex items-center gap-0.5 disabled:opacity-50" title="Auto-Detect index & rank Google untuk produk ini">
                    {autoDetecting === it.id ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : <Search className="h-2.5 w-2.5" />} Auto
                  </button>
                  <button onClick={() => onCopyLink({ id: it.id, slug: it.slug, namaProduk: it.name, source: 'sgm' })} className={`text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 ${copyLinkId === it.id ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`} title="Copy link produk untuk submit ke GSC">
                    <Copy className="h-2.5 w-2.5" /> {copyLinkId === it.id ? 'Tersalin!' : 'Copy Link'}
                  </button>
                  <button onClick={() => openSettings(it, null)} className="text-[9px] bg-gray-800 text-white font-bold px-1.5 py-0.5 rounded hover:bg-gray-900 flex items-center gap-0.5" title="Settings — ON/OFF Featured/Premium/Active + semua fitur edit produk">
                    <Settings className="h-2.5 w-2.5" /> Settings
                  </button>
                </div>
              )}

              {/* GSC inspection status — toggle ✓ Aktif / ✗ Belum (untuk SEMUA source: iklan & sgm). */}
              {onToggleGsc && it.source !== 'dummy' && (
                <button
                  onClick={() => onToggleGsc({ id: it.id, slug: it.slug, namaProduk: it.name, source: it.source as 'iklan' | 'sgm' })}
                  className={`mt-1 w-full text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center justify-center gap-0.5 ${it.gscSubmittedAt ? 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
                  title={it.gscSubmittedAt ? `Sudah disubmit ke mesin pencari (manual/otomatis) — terakhir: ${new Date(it.gscSubmittedAt).toLocaleString('id-ID')}. Bukan bukti terindeks Google. Klik untuk hapus tanda.` : 'Belum ditandai disubmit. Klik untuk tandai (catatan internal, bukan submit nyata).'}
                >
                  <Search className="h-2.5 w-2.5" />
                  {it.gscSubmittedAt ? '✓ Sudah disubmit' : '✗ Belum disubmit'}
                </button>
              )}

              {/* ex-CONTOH sudah dimigrasi ke IklanProduk → muncul sebagai source 'iklan' (editable). */}
            </div>
          </div>
          )
        })}
      </div>
      {sortedFiltered.length === 0 && (
        <div className="text-center py-8 text-gray-400 text-sm">Tidak ada gambar untuk filter ini.</div>
      )}

      {/* Form produk SGM (Edit ATAU Tambah) — disamakan dengan Iklan Seller: buka ProductForm modal */}
      {sgmFormOpen && (
        <ProductForm
          product={editingSgm}
          categories={sgmCats}
          onClose={() => { setSgmFormOpen(false); setEditingSgm(null) }}
          onSave={async (data: any) => {
            try {
              const isEdit = !!editingSgm
              const res = await fetch(isEdit ? `/api/products/${editingSgm.id}` : '/api/products', {
                method: isEdit ? 'PATCH' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
              })
              if (!res.ok) { const e = await res.json(); alert('❌ ' + (e.error || 'Gagal simpan produk')); return }
              setSgmFormOpen(false); setEditingSgm(null); load()
            } catch (e: any) { alert('❌ ' + (e?.message || 'Gagal simpan produk')) }
          }}
        />
      )}

      {/* === ⚙️ PER-PRODUCT SETTINGS MODAL — ON/OFF Featured/Premium/Active + quick actions
          (Edit/Rank/Auto/Copy Link/Lihat Publik/GSC/Hapus). Pakai MODAL fixed overlay (bukan
          dropdown absolute) supaya TIDAK ter-clip overflow-hidden kartu → pasti bisa diklik. === */}
      {settingsItem && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={closeSettings}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            {/* Header — thumbnail + nama + source + tier saat ini */}
            <div className="flex items-start justify-between p-4 border-b gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {settingsItem.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={settingsItem.imageUrl} alt="" className="w-10 h-10 rounded object-contain bg-gray-50 flex-shrink-0" />
                ) : <ImageIcon className="w-10 h-10 text-gray-300 flex-shrink-0" />}
                <div className="min-w-0">
                  <h2 className="font-black text-sm truncate">{settingsItem.name}</h2>
                  <div className="text-[10px] text-gray-500 flex items-center gap-1 flex-wrap">
                    <span className={`text-white px-1 rounded text-[8px] font-bold ${SOURCE_BADGE[settingsItem.source]}`}>{SOURCE_LABEL[settingsItem.source]}</span>
                    {settingsItem.isPremium ? <span className="text-orange-600 font-bold flex items-center gap-0.5"><Crown className="h-2.5 w-2.5" /> Premium</span> : settingsItem.isFeatured ? <span className="text-pink-600 font-bold flex items-center gap-0.5"><Star className="h-2.5 w-2.5" /> Featured</span> : <span className="text-gray-500">Basic</span>}
                  </div>
                </div>
              </div>
              <button onClick={closeSettings} className="text-gray-400 hover:text-gray-600 flex-shrink-0"><X className="h-5 w-5" /></button>
            </div>

            <div className="p-4 space-y-3">
              {/* === ON/OFF fitur (per produk) === */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold text-gray-700 uppercase tracking-wide">ON/OFF Fitur</div>

                {/* Featured */}
                <div className="flex items-center justify-between bg-pink-50 border border-pink-200 rounded-lg px-3 py-2">
                  <span className="text-xs flex items-center gap-1.5 font-medium"><Star className="h-3.5 w-3.5 text-pink-600" /> Featured <span className={`text-[10px] font-bold ${settingsItem.isFeatured ? 'text-pink-700' : 'text-gray-400'}`}>{settingsItem.isFeatured ? 'ON' : 'OFF'}</span></span>
                  <button onClick={() => modalToggle('isFeatured')} disabled={!!settingsBusy} className="text-[10px] bg-pink-600 hover:bg-pink-700 text-white font-bold px-3 py-1 rounded disabled:opacity-50">{settingsBusy === 'isFeatured' ? <Loader2 className="h-3 w-3 animate-spin inline" /> : settingsItem.isFeatured ? 'OFF' : 'ON'}</button>
                </div>

                {/* Premium */}
                <div className="flex items-center justify-between bg-orange-50 border border-orange-200 rounded-lg px-3 py-2">
                  <span className="text-xs flex items-center gap-1.5 font-medium"><Crown className="h-3.5 w-3.5 text-orange-600" /> Premium <span className={`text-[10px] font-bold ${settingsItem.isPremium ? 'text-orange-700' : 'text-gray-400'}`}>{settingsItem.isPremium ? 'ON' : 'OFF'}</span></span>
                  <button onClick={() => modalToggle('isPremium')} disabled={!!settingsBusy} className="text-[10px] bg-orange-600 hover:bg-orange-700 text-white font-bold px-3 py-1 rounded disabled:opacity-50">{settingsBusy === 'isPremium' ? <Loader2 className="h-3 w-3 animate-spin inline" /> : settingsItem.isPremium ? 'OFF' : 'ON'}</button>
                </div>

                {/* Active / Tampil */}
                {(() => {
                  const curActive = settingsItem.source === 'iklan' ? (settingsIklan?.status === 'approved') : (settingsSgm?.isActive)
                  return (
                    <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                      <span className="text-xs flex items-center gap-1.5 font-medium"><Check className="h-3.5 w-3.5 text-green-600" /> Tampil/Aktif <span className={`text-[10px] font-bold ${curActive ? 'text-green-700' : 'text-gray-400'}`}>{curActive ? 'ON' : 'OFF'}</span></span>
                      <button onClick={() => modalToggle('active')} disabled={!!settingsBusy} className="text-[10px] bg-green-600 hover:bg-green-700 text-white font-bold px-3 py-1 rounded disabled:opacity-50">{settingsBusy === 'active' ? <Loader2 className="h-3 w-3 animate-spin inline" /> : curActive ? 'OFF' : 'ON'}</button>
                    </div>
                  )
                })()}
              </div>

              {/* === Aksi Cepat (edit + utilities) === */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold text-gray-700 uppercase tracking-wide">Aksi Cepat</div>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => { const it = settingsItem; const ik = settingsIklan; closeSettings(); if (it.source === 'sgm') onEditSgm(it); else if (ik) onEdit(ik) }} className="text-[11px] bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 rounded-lg flex items-center justify-center gap-1">
                    <Edit2 className="h-3 w-3" /> Edit SEO
                  </button>
                  <button onClick={() => { const it = settingsItem; closeSettings(); onRank({ id: it.id, slug: it.slug, namaProduk: it.name, source: it.source as 'iklan' | 'sgm' }) }} className="text-[11px] bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 rounded-lg flex items-center justify-center gap-1">
                    <BarChart3 className="h-3 w-3" /> Rank Tracker
                  </button>
                  <button onClick={() => { const it = settingsItem; closeSettings(); onAutoDetectRank({ id: it.id, slug: it.slug, namaProduk: it.name, source: it.source as 'iklan' | 'sgm' }) }} disabled={autoDetecting === settingsItem.id} className="text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 rounded-lg flex items-center justify-center gap-1 disabled:opacity-50">
                    <Search className="h-3 w-3" /> Auto-Detect
                  </button>
                  <button onClick={() => { const it = settingsItem; onCopyLink({ id: it.id, slug: it.slug, namaProduk: it.name, source: it.source as 'iklan' | 'sgm' }) }} className="text-[11px] bg-gray-700 hover:bg-gray-800 text-white font-bold py-2 rounded-lg flex items-center justify-center gap-1">
                    <Copy className="h-3 w-3" /> Copy Link
                  </button>
                  <a href={settingsItem.source === 'sgm' ? `https://smartglobalmandiri.com/produk/${settingsItem.slug}` : `https://smartglobalmandiri.com/ruangiklan/${settingsItem.slug}`} target="_blank" rel="noopener noreferrer" className="text-[11px] bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-lg flex items-center justify-center gap-1">
                    <ExternalLink className="h-3 w-3" /> Lihat Publik
                  </a>
                  <button onClick={async () => { try { await navigator.clipboard.writeText(settingsItem.publicUrl) } catch {} window.open(gscUrl(), '_blank', 'noopener,noreferrer') }} className="text-[11px] bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-2 rounded-lg flex items-center justify-center gap-1">
                    <Search className="h-3 w-3" /> GSC Inspect
                  </button>
                </div>
                {settingsItem.imageType === 'base64' && (
                  <button onClick={async () => {
                    if (!settingsItem) return
                    setSettingsBusy('fix-base64')
                    try {
                      const res = await fetch('/api/fix-base64', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ source: settingsItem.source === 'sgm' ? 'sgm' : 'iklan', slug: settingsItem.slug }) })
                      const d = await res.json()
                      if (!res.ok || !d.ok) { alert('❌ ' + (d.error || 'Gagal fix base64')); return }
                      setItems(prev => prev.map(it => it.id === settingsItem.id ? { ...it, imageUrl: d.url, imageType: 'url', indexable: true, seoNote: 'URL — Google bisa index' } : it))
                      setSettingsItem(prev => prev ? { ...prev, imageUrl: d.url, imageType: 'url', indexable: true, seoNote: 'URL — Google bisa index' } : prev)
                      alert('✅ Gambar base64 dikonversi ke URL — Google BISA index sekarang.')
                    } catch (e: any) { alert('❌ ' + e.message) } finally { setSettingsBusy(null) }
                  }} disabled={!!settingsBusy} className="w-full text-[11px] bg-amber-600 hover:bg-amber-700 text-white font-bold py-2 rounded-lg flex items-center justify-center gap-1">
                    {settingsBusy === 'fix-base64' ? <Loader2 className="h-3 w-3 animate-spin inline" /> : <AlertCircle className="h-3 w-3" />} Fix Base64 → URL (Google index)
                  </button>
                )}
                <a href={`https://smartglobalmandiri.com/knd/${settingsItem.slug}`} target="_blank" rel="noopener noreferrer" className="w-full text-[11px] bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-700 hover:to-fuchsia-700 text-white font-bold py-2 rounded-lg flex items-center justify-center gap-1" title="Buka Kartu Nama Digital produk ini (Basic/Medium/Premium/VIP)">
                  <Contact className="h-3 w-3" /> Kartu Nama Digital (KND)
                </a>
                <button onClick={() => { const it = settingsItem; closeSettings(); if (it.source === 'sgm') onDeleteSgm(it); else onDelete(it.id) }} className="w-full text-[11px] bg-red-100 hover:bg-red-200 text-red-700 font-bold py-2 rounded-lg flex items-center justify-center gap-1">
                  <Trash2 className="h-3 w-3" /> Hapus Produk
                </button>
              </div>

              <button onClick={closeSettings} className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-2 rounded-lg text-sm">Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
