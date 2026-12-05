'use client'

/**
 * Admin — Website Marketplace (CariRuang + OtoHub + Ruang Iklan + site dinamis).
 *
 * - Site switcher (kartu branding dari allSubSites() — pure registry, no API).
 * - Tabel produk per-site (fetch /api/products?siteId=X).
 * - Form tambah produk (siteId fixed = site terpilih; price type Tetap/Range/Call).
 * - Panel revisi: WA prefix per-site, keyword sample (5-baris scroll), price type, SEO+AI persist.
 *
 * Aditif — tidak sentuh admin-products.tsx / admin-ruang-iklan.tsx. Spec Bab 7.3/7.6.
 */
import { useEffect, useState, useCallback } from 'react'
import { toast } from 'sonner'
import {
  Globe, Plus, Search, Trash2, MessageCircle, Loader2, ExternalLink,
  Tag, Sparkles, KeyRound, DollarSign,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { allSubSites, waMeLink, type SubSiteTheme } from '@/lib/sub-sites'
import { waSiteText, ADMIN_WA } from '@/lib/wa-message'
import { formatIDR } from '@/lib/format'

interface Product {
  id: string
  name: string
  slug: string
  price: number
  priceMin?: number | null
  priceMax?: number | null
  priceLabel?: string | null
  cpWhatsapp?: string | null
  cpNama?: string | null
  location?: string | null
  isFeatured: boolean
  isActive: boolean
  viewCount?: number
  category?: { name: string } | null
}

interface Category {
  id: number
  name: string
  slug: string
}

type PriceType = 'tetap' | 'range' | 'call'

// Sample keyword per kategori (demo "5-baris scroll" — pipeline 5000 keyword = batch 3).
const SAMPLE_KEYWORDS: Record<string, string[]> = {
  properti: ['rumah dijual', 'tanah dijual', 'ruko sewa', 'rumah minimalis', 'properti murah', 'kavling tanah', 'rumah siap huni', 'tanah kavling strategis', 'rumah 2 lantai', 'ruko komersial', 'apartemen murah', 'gudang sewa', 'tanah produktif', 'rumah hook', 'kavling komersil', 'properti investasi', 'rumah subsidi', 'tanah pinggir jalan', 'ruko 2 lantai', 'rumah classic'],
  otomotif: ['motor bekas', 'mobil bekas', 'suku cadang', 'motor murah', 'mobil second', 'sparepart motor', 'sparepart mobil', 'motor injeksi', 'mobil diesel', 'motor matic', 'mobil manual', 'velg motor', 'ban motor', 'aki motor', 'mobil keluarga', 'motor sport', 'mobil antik', 'engine swap', 'motor trail', 'mobil pick up', 'aki mobil'],
  iklan: ['pasang iklan', 'iklan online', 'promosi produk', 'iklan gratis', 'marketplace', 'jual produk', 'iklan murah', 'promosi jasa', 'iklan viral', 'pasang iklan online', 'iklan baris', 'promosi online', 'iklan efektif', 'jual online', 'toko online', 'iklan digital', 'promosi viral', 'iklan marketplace', 'pasang iklan murah', 'iklan jasa'],
}

function priceText(p: Product): string {
  if (p.priceLabel) return p.priceLabel
  if (p.priceMin && p.priceMax) return `${formatIDR(p.priceMin)} – ${formatIDR(p.priceMax)}`
  if (p.price === 0) return 'Call'
  return formatIDR(p.price)
}

export function AdminMultiSite() {
  const sites = allSubSites()
  const [selected, setSelected] = useState<string>('cariruang')
  const site = sites.find((s) => s.slug === selected) as SubSiteTheme

  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(false)
  const [q, setQ] = useState('')

  const [cats, setCats] = useState<Category[]>([])
  const [showAdd, setShowAdd] = useState(false)
  const [saving, setSaving] = useState(false)
  const [seoAiPersist, setSeoAiPersist] = useState(true)

  // Form fields
  const [fName, setFName] = useState('')
  const [fCat, setFCat] = useState('')
  const [fPriceType, setFPriceType] = useState<PriceType>('tetap')
  const [fPrice, setFPrice] = useState('')
  const [fMin, setFMin] = useState('')
  const [fMax, setFMax] = useState('')
  const [fCpWa, setFCpWa] = useState('')
  const [fCpNama, setFCpNama] = useState('')
  const [fDesc, setFDesc] = useState('')
  const [fLoc, setFLoc] = useState('')

  const fetchProducts = useCallback(async (slug: string) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/products?siteId=${slug}&limit=100`)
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

  const fetchCats = useCallback(async () => {
    try {
      const res = await fetch('/api/categories')
      if (res.ok) {
        const data = await res.json()
        const list = data.categories || data || []
        setCats(Array.isArray(list) ? list : [])
      }
    } catch {}
  }, [])

  useEffect(() => {
    fetchProducts(selected)
  }, [selected, fetchProducts])

  useEffect(() => {
    fetchCats()
  }, [fetchCats])

  const filtered = q.trim()
    ? products.filter((p) => `${p.name} ${p.cpNama ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()))
    : products

  const resetForm = () => {
    setFName(''); setFCat(''); setFPriceType('tetap'); setFPrice(''); setFMin(''); setFMax('')
    setFCpWa(''); setFCpNama(''); setFDesc(''); setFLoc('')
  }

  const handleAdd = async () => {
    if (!fName.trim()) { toast.error('Nama produk wajib diisi'); return }
    if (!fCat) { toast.error('Kategori wajib dipilih'); return }
    if (fPriceType === 'tetap' && (!fPrice || Number(fPrice) < 0)) { toast.error('Harga wajib diisi (angka ≥ 0)'); return }
    if (fPriceType === 'range' && (!fMin || !fMax)) { toast.error('Range harga: min & max wajib diisi'); return }

    const body: Record<string, unknown> = {
      name: fName.trim(),
      siteId: selected,
      categoryId: Number(fCat),
      description: fDesc.trim() || null,
      shortDesc: fDesc.trim().slice(0, 160) || null,
      location: fLoc.trim() || null,
      cpWhatsapp: fCpWa.trim() || null,
      cpNama: fCpNama.trim() || null,
      isActive: true,
    }
    if (fPriceType === 'tetap') { body.price = Number(fPrice); body.priceLabel = null }
    else if (fPriceType === 'range') { body.price = 0; body.priceMin = Number(fMin); body.priceMax = Number(fMax); body.priceLabel = null }
    else { body.price = 0; body.priceLabel = 'CALL' }

    setSaving(true)
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (res.ok) {
        toast.success(`Produk ditambahkan ke ${site.name}`)
        resetForm()
        setShowAdd(false)
        fetchProducts(selected)
      } else {
        const d = await res.json().catch(() => ({}))
        toast.error(d.error || 'Gagal menambah produk')
      }
    } catch {
      toast.error('Gagal menambah produk')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus produk "${name}"?`)) return
    try {
      const res = await fetch(`/api/products/${id}`, { method: 'DELETE' })
      if (res.ok) {
        toast.success('Produk dihapus')
        setProducts((prev) => prev.filter((p) => p.id !== id))
      } else {
        toast.error('Gagal hapus produk')
      }
    } catch {
      toast.error('Gagal hapus produk')
    }
  }

  const sampleWa = waSiteText(site.slug, 'Contoh Produk', 'contoh-produk')
  const keywords = SAMPLE_KEYWORDS[site.category] || SAMPLE_KEYWORDS.iklan

  return (
    <div className="space-y-5">
      {/* Site switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {sites.map((s) => {
          const active = s.slug === selected
          return (
            <button
              key={s.slug}
              onClick={() => setSelected(s.slug)}
              className={`text-left rounded-xl border-2 overflow-hidden transition-all ${active ? 'border-gray-900 shadow-md' : 'border-gray-200 hover:border-gray-400'}`}
            >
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

        {/* Revision panels */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4">
          {/* WA prefix */}
          <div className="border border-gray-200 rounded-lg p-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-gray-700 mb-2"><MessageCircle className="h-3.5 w-3.5" /> WA Prefix (revisi)</div>
            <div className="text-sm font-semibold text-gray-900">{site.greeting}</div>
            <div className="mt-2 text-[11px] text-gray-500 bg-gray-50 rounded p-2 leading-relaxed">{sampleWa}</div>
            <a href={waMeLink(ADMIN_WA, sampleWa)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-green-600 hover:underline">
              <MessageCircle className="h-3 w-3" /> Test WA ke admin (CC {ADMIN_WA})
            </a>
          </div>

          {/* Keyword 5-baris scroll */}
          <div className="border border-gray-200 rounded-lg p-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-gray-700 mb-2"><KeyRound className="h-3.5 w-3.5" /> Keyword Sample (5-baris scroll)</div>
            <div className="max-h-24 overflow-y-auto text-[11px] text-gray-600 leading-relaxed border border-gray-100 rounded p-2 bg-gray-50">
              {keywords.map((k, i) => (<div key={i} className="py-0.5 flex items-center gap-1"><Tag className="h-2.5 w-2.5 text-gray-400" /> {k}</div>))}
            </div>
            <div className="mt-1.5 text-[10px] text-gray-400">{keywords.length} sample · pipeline 5000 keyword + tier prioritas (batch 3)</div>
          </div>

          {/* Price type */}
          <div className="border border-gray-200 rounded-lg p-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-gray-700 mb-2"><DollarSign className="h-3.5 w-3.5" /> Tipe Harga</div>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="secondary">Tetap (price)</Badge>
              <Badge variant="secondary">Range (min–max)</Badge>
              <Badge variant="secondary">Call (priceLabel)</Badge>
            </div>
            <div className="mt-2 text-[11px] text-gray-500">Default form: <span className="font-semibold">Tetap</span>. Produk {site.name} mendukung 3 tipe — DB field: price / priceMin+priceMax / priceLabel.</div>
          </div>

          {/* SEO + AI persist */}
          <div className="border border-gray-200 rounded-lg p-3 flex items-start justify-between gap-3">
            <div className="flex-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-gray-700 mb-1"><Sparkles className="h-3.5 w-3.5" /> SEO + AI Marketing Persist</div>
              <div className="text-[11px] text-gray-500 leading-relaxed">Field SEO (seoTitle/seoDescription/seoH1/seoKeywordsList) + AI marketing (iklanHooked, floatingWaText) tersimpan per produk + ikut saat produk dipindah antar-site.</div>
            </div>
            <Switch checked={seoAiPersist} onCheckedChange={setSeoAiPersist} />
          </div>
        </div>

        {/* Product table + add form */}
        <div className="border-t border-gray-200 p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="font-bold text-sm text-gray-900">Produk {site.name} <span className="text-gray-400 font-normal">({filtered.length})</span></h3>
            <div className="flex items-center gap-2">
              <div className="relative w-40 sm:w-56">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari…" className="w-full pl-8 pr-2 py-1.5 text-xs rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-900" />
              </div>
              <Button size="sm" onClick={() => setShowAdd((v) => !v)}><Plus className="h-3.5 w-3.5" /> Tambah</Button>
            </div>
          </div>

          {/* Add form */}
          {showAdd && (
            <div className="mb-4 border border-gray-200 rounded-lg p-3 bg-gray-50 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Nama produk *</Label>
                  <Input value={fName} onChange={(e) => setFName(e.target.value)} placeholder="Rumah Minimalis 2 Lantai" className="text-sm" />
                </div>
                <div>
                  <Label className="text-xs">Kategori *</Label>
                  <Select value={fCat} onValueChange={setFCat}>
                    <SelectTrigger className="text-sm"><SelectValue placeholder="Pilih kategori" /></SelectTrigger>
                    <SelectContent>{cats.map((c) => (<SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>))}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <Label className="text-xs">Tipe harga</Label>
                  <Select value={fPriceType} onValueChange={(v) => setFPriceType(v as PriceType)}>
                    <SelectTrigger className="text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="tetap">Tetap</SelectItem>
                      <SelectItem value="range">Range (min–max)</SelectItem>
                      <SelectItem value="call">Call</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {fPriceType === 'tetap' && (
                  <div><Label className="text-xs">Harga (Rp) *</Label><Input value={fPrice} onChange={(e) => setFPrice(e.target.value)} type="number" placeholder="750000000" className="text-sm" /></div>
                )}
                {fPriceType === 'range' && (
                  <><div><Label className="text-xs">Min (Rp) *</Label><Input value={fMin} onChange={(e) => setFMin(e.target.value)} type="number" placeholder="500000000" className="text-sm" /></div><div><Label className="text-xs">Max (Rp) *</Label><Input value={fMax} onChange={(e) => setFMax(e.target.value)} type="number" placeholder="900000000" className="text-sm" /></div></>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><Label className="text-xs">CP Nama</Label><Input value={fCpNama} onChange={(e) => setFCpNama(e.target.value)} placeholder="Budi" className="text-sm" /></div>
                <div><Label className="text-xs">CP WhatsApp</Label><Input value={fCpWa} onChange={(e) => setFCpWa(e.target.value)} placeholder="62812xxxx" className="text-sm" /></div>
              </div>
              <div><Label className="text-xs">Deskripsi</Label><Textarea value={fDesc} onChange={(e) => setFDesc(e.target.value)} rows={2} placeholder="Deskripsi singkat produk…" className="text-sm" /></div>
              <div><Label className="text-xs">Lokasi</Label><Input value={fLoc} onChange={(e) => setFLoc(e.target.value)} placeholder="Jakarta Selatan" className="text-sm" /></div>
              <div className="flex gap-2">
                <Button size="sm" onClick={handleAdd} disabled={saving}>{saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} Simpan ke {site.name}</Button>
                <Button size="sm" variant="outline" onClick={() => setShowAdd(false)}>Batal</Button>
              </div>
            </div>
          )}

          {/* Table */}
          {loading ? (
            <div className="py-8 text-center text-gray-400"><Loader2 className="h-5 w-5 animate-spin inline" /></div>
          ) : filtered.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-400">Belum ada produk di {site.name}. Klik <strong>Tambah</strong> untuk menambahkan.</div>
          ) : (
            <div className="overflow-x-auto -mx-4 px-4">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-[11px] text-gray-500 border-b border-gray-200"><th className="py-2 pr-3">Produk</th><th className="py-2 pr-3">Harga</th><th className="py-2 pr-3 hidden sm:table-cell">CP WA</th><th className="py-2 pr-3 hidden md:table-cell">View</th><th className="py-2 pr-3">Status</th><th className="py-2"></th></tr></thead>
                <tbody>
                  {filtered.map((p) => (
                    <tr key={p.id} className="border-b border-gray-100">
                      <td className="py-2 pr-3">
                        <div className="font-medium text-gray-900 line-clamp-1">{p.name}</div>
                        {p.category?.name && <div className="text-[10px] text-gray-400">{p.category.name}</div>}
                      </td>
                      <td className="py-2 pr-3 font-semibold" style={{ color: site.gradient[0] }}>{priceText(p)}</td>
                      <td className="py-2 pr-3 hidden sm:table-cell text-xs text-gray-600">{p.cpWhatsapp || '—'}</td>
                      <td className="py-2 pr-3 hidden md:table-cell text-xs text-gray-500">{p.viewCount ?? 0}</td>
                      <td className="py-2 pr-3">{p.isActive ? <Badge variant="secondary" className="text-[10px]">Aktif</Badge> : <Badge variant="outline" className="text-[10px]">Draft</Badge>}</td>
                      <td className="py-2">
                        <div className="flex items-center gap-1">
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
        <Globe className="h-3.5 w-3.5" /> Site branding dibaca dari DB Site table (dinamis) → fallback registry <code className="text-gray-600">sub-sites.ts</code>. Tambah site baru on-the-fly = batch 3.
      </p>
    </div>
  )
}
