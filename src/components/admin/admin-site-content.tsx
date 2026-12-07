'use client'

import { useEffect, useState } from 'react'
import {
  Layout, Plus, Trash2, Pencil, Save, Loader2, Image as ImageIcon,
  Type, Settings as SettingsIcon, Eye, EyeOff
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { toast } from 'sonner'

type SubTab = 'footer' | 'hero' | 'promo' | 'category-layout'

export function AdminSiteContent() {
  const [subTab, setSubTab] = useState<SubTab>('footer')

  return (
    <div className="space-y-3">
      {/* Sub tabs */}
      <div className="bg-white rounded-xl p-1 shadow-sm flex gap-1 overflow-x-auto">
        <button
          onClick={() => setSubTab('footer')}
          className={cn(
            'flex-1 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap',
            subTab === 'footer' ? 'bg-brand text-white' : 'text-gray-600 hover:bg-gray-100'
          )}
        >
          🛡️ Status & Footer
        </button>
        <button
          onClick={() => setSubTab('hero')}
          className={cn(
            'flex-1 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap',
            subTab === 'hero' ? 'bg-brand text-white' : 'text-gray-600 hover:bg-gray-100'
          )}
        >
          🖼️ Hero Slides
        </button>
        <button
          onClick={() => setSubTab('promo')}
          className={cn(
            'flex-1 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap',
            subTab === 'promo' ? 'bg-brand text-white' : 'text-gray-600 hover:bg-gray-100'
          )}
        >
          ⚡ Promo Produk
        </button>
        <button
          onClick={() => setSubTab('category-layout')}
          className={cn(
            'flex-1 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap',
            subTab === 'category-layout' ? 'bg-brand text-white' : 'text-gray-600 hover:bg-gray-100'
          )}
        >
          📐 Layout Kategori
        </button>
      </div>

      {subTab === 'footer' && <FooterEditor />}
      {subTab === 'hero' && <HeroEditor />}
      {subTab === 'promo' && <PromoEditor />}
      {subTab === 'category-layout' && <CategoryLayoutEditor />}
    </div>
  )
}

// ===================== FOOTER EDITOR =====================
function FooterEditor() {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<any | null>(null)
  const [showForm, setShowForm] = useState(false)

  const fetchItems = async () => {
    setLoading(true)
    const res = await fetch('/api/footer')
    const data = await res.json()
    setItems(data.items || [])
    setLoading(false)
  }

  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const res = await fetch('/api/footer')
        const data = await res.json()
        if (mounted) {
          setItems(data.items || [])
          setLoading(false)
        }
      } catch (e) {
        if (mounted) setLoading(false)
      }
    })()
    return () => { mounted = false }
  }, [])

  const handleSave = async (data: any) => {
    const method = editing ? 'PATCH' : 'POST'
    const url = editing ? `/api/footer/${editing.id}` : '/api/footer'
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) { toast.error('Gagal menyimpan'); return }
    toast.success(editing ? 'Item diupdate' : 'Item ditambahkan')
    setShowForm(false)
    setEditing(null)
    fetchItems()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus item ini?')) return
    await fetch(`/api/footer/${id}`, { method: 'DELETE' })
    fetchItems()
    toast.success('Item dihapus')
  }

  const toggleActive = async (item: any) => {
    await fetch(`/api/footer/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !item.isActive }),
    })
    fetchItems()
  }

  if (loading) return <div className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto text-brand" /></div>

  return (
    <div className="space-y-3">
      <div className="bg-white rounded-xl p-3 shadow-sm flex items-center justify-between">
        <div>
          <h3 className="font-bold text-sm text-gray-900">Status Trust & Footer Items</h3>
          <p className="text-xs text-gray-500">Edit: Gratis Ongkir, 100% Original, Pembayaran Aman, 7 Hari Retur, dll</p>
        </div>
        <Button onClick={() => { setEditing(null); setShowForm(true) }} className="bg-brand hover:bg-brand-dark text-white h-9">
          <Plus className="h-4 w-4 mr-1" /> Tambah Item
        </Button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {items.map(item => (
          <div key={item.id} className={cn(
            'bg-white rounded-xl p-3 border-2 shadow-sm',
            item.isActive ? 'border-gray-200' : 'border-gray-200 opacity-50'
          )}>
            <div className="flex items-start justify-between mb-2">
              <div className="h-9 w-9 rounded-lg flex items-center justify-center text-lg" style={{ backgroundColor: item.bgColor || '#3b82f6' }}>
                {item.icon || '⭐'}
              </div>
              <div className="flex gap-1">
                <button onClick={() => toggleActive(item)} className="h-6 w-6 rounded hover:bg-gray-100 flex items-center justify-center" title={item.isActive ? 'Sembunyikan' : 'Tampilkan'}>
                  {item.isActive ? <Eye className="h-3 w-3 text-green-600" /> : <EyeOff className="h-3 w-3 text-gray-400" />}
                </button>
                <button onClick={() => { setEditing(item); setShowForm(true) }} className="h-6 w-6 rounded hover:bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Pencil className="h-3 w-3" />
                </button>
                <button onClick={() => handleDelete(item.id)} className="h-6 w-6 rounded hover:bg-red-50 text-red-600 flex items-center justify-center">
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
            <div className="font-semibold text-xs text-gray-900">{item.title}</div>
            <div className="text-[10px] text-gray-500 mt-0.5">{item.description}</div>
            <div className="text-[9px] text-gray-400 mt-1 uppercase tracking-wider">{item.type}</div>
          </div>
        ))}
      </div>

      {showForm && (
        <FooterItemForm
          item={editing}
          onClose={() => { setShowForm(false); setEditing(null) }}
          onSave={handleSave}
        />
      )}
    </div>
  )
}

function FooterItemForm({ item, onClose, onSave }: {
  item: any | null
  onClose: () => void
  onSave: (data: any) => void
}) {
  const [form, setForm] = useState({
    type: item?.type || 'feature',
    title: item?.title || '',
    description: item?.description || '',
    icon: item?.icon || '⭐',
    url: item?.url || '',
    bgColor: item?.bgColor || '#3b82f6',
    order: item?.order || 0,
    isActive: item?.isActive !== false,
  })

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{item ? 'Edit Item' : 'Tambah Item Footer'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Tipe</Label>
            <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="feature">Status / Feature (icon + title + desc)</SelectItem>
                <SelectItem value="link">Link Footer</SelectItem>
                <SelectItem value="social">Social Media</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Icon (emoji atau teks)</Label>
            <Input value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} placeholder="🚚" className="mt-1" />
          </div>
          <div>
            <Label className="text-xs">Judul *</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Gratis Ongkir" className="mt-1" />
          </div>
          <div>
            <Label className="text-xs">Deskripsi</Label>
            <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Min. belanja Rp 500rb" className="mt-1" />
          </div>
          <div>
            <Label className="text-xs">URL (opsional)</Label>
            <Input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="/info/ongkir" className="mt-1" />
          </div>
          <div>
            <Label className="text-xs">Warna Background</Label>
            <div className="flex items-center gap-2 mt-1">
              <input type="color" value={form.bgColor} onChange={(e) => setForm({ ...form, bgColor: e.target.value })} className="h-9 w-12 rounded border" />
              <Input value={form.bgColor} onChange={(e) => setForm({ ...form, bgColor: e.target.value })} className="flex-1 font-mono text-sm" />
            </div>
          </div>
          <div>
            <Label className="text-xs">Urutan</Label>
            <Input type="number" value={form.order} onChange={(e) => setForm({ ...form, order: parseInt(e.target.value) || 0 })} className="mt-1" />
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={form.isActive} onCheckedChange={(v) => setForm({ ...form, isActive: v })} />
            <Label className="text-xs">Tampilkan di website</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Batal</Button>
          <Button onClick={() => onSave(form)} className="bg-brand hover:bg-brand-dark text-white">
            <Save className="h-4 w-4 mr-1" /> Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ===================== HERO EDITOR =====================
function HeroEditor() {
  const [slides, setSlides] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch('/api/footer').then(() => {}) // init
    // Load hero from site_content via stats or direct
    fetch('/api/site-content?section=hero').then(async r => {
      if (r.ok) {
        const data = await r.json()
        setSlides(data.data?.slides || [])
      }
      setLoading(false)
    })
  }, [])

  const update = (i: number, field: string, value: string) => {
    setSlides(prev => {
      const next = [...prev]
      next[i] = { ...next[i], [field]: value }
      return next
    })
  }

  const addSlide = () => {
    setSlides(prev => [...prev, {
      title: 'Slide Baru',
      subtitle: 'Deskripsi slide',
      cta: 'Belanja Sekarang',
      bg: 'from-cyan-500 via-blue-600 to-purple-600',
      emoji: '🆕',
    }])
  }

  const removeSlide = (i: number) => {
    if (!confirm('Hapus slide ini?')) return
    setSlides(prev => prev.filter((_, idx) => idx !== i))
  }

  const save = async () => {
    setSaving(true)
    try {
      const res = await fetch('/api/site-content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ section: 'hero', data: { slides } }),
      })
      if (!res.ok) throw new Error('Gagal')
      toast.success('Hero slides disimpan!')
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto text-brand" /></div>

  return (
    <div className="space-y-3">
      <div className="bg-white rounded-xl p-3 shadow-sm flex items-center justify-between">
        <div>
          <h3 className="font-bold text-sm text-gray-900">Hero Slides (Banner Utama)</h3>
          <p className="text-xs text-gray-500">Edit banner yang tampil di homepage</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={addSlide} variant="outline" size="sm" className="h-9">
            <Plus className="h-4 w-4 mr-1" /> Tambah Slide
          </Button>
          <Button onClick={save} disabled={saving} className="bg-brand hover:bg-brand-dark text-white h-9">
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Save className="h-4 w-4 mr-1" />}
            Simpan Semua
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        {slides.map((s, i) => (
          <div key={i} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-bold text-sm flex items-center gap-2">
                <span className="bg-brand/10 text-brand text-xs px-2 py-0.5 rounded">Slide {i + 1}</span>
              </h4>
              <button onClick={() => removeSlide(i)} className="h-7 w-7 rounded hover:bg-red-50 text-red-600 flex items-center justify-center">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              <div>
                <Label className="text-xs">Emoji</Label>
                <Input value={s.emoji || ''} onChange={(e) => update(i, 'emoji', e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label className="text-xs">Judul</Label>
                <Input value={s.title || ''} onChange={(e) => update(i, 'title', e.target.value)} className="mt-1" />
              </div>
              <div className="sm:col-span-2">
                <Label className="text-xs">Subtitle</Label>
                <Input value={s.subtitle || ''} onChange={(e) => update(i, 'subtitle', e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label className="text-xs">Teks Tombol (CTA)</Label>
                <Input value={s.cta || ''} onChange={(e) => update(i, 'cta', e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label className="text-xs">Gradient Background (Tailwind classes)</Label>
                <Input value={s.bg || ''} onChange={(e) => update(i, 'bg', e.target.value)} placeholder="from-cyan-500 via-blue-600 to-purple-600" className="mt-1 font-mono text-xs" />
              </div>
            </div>
            {/* Preview */}
            <div className="mt-3">
              <Label className="text-xs">Preview:</Label>
              <div className={cn('mt-1 rounded-lg p-4 text-white bg-gradient-to-br', s.bg || 'from-gray-500 to-gray-700')}>
                <div className="text-2xl mb-1">{s.emoji}</div>
                <div className="font-bold text-base">{s.title}</div>
                <div className="text-xs opacity-90 mt-1">{s.subtitle}</div>
                <div className="inline-block bg-white text-gray-900 text-xs font-bold px-3 py-1 rounded-full mt-2">{s.cta}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ===================== CATEGORY LAYOUT EDITOR =====================
function CategoryLayoutEditor() {
  const [categories, setCategories] = useState<any[]>([])
  const [layouts, setLayouts] = useState<Record<number, any>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<number | null>(null)

  useEffect(() => {
    Promise.all([
      fetch('/api/categories').then(r => r.json()),
      fetch('/api/category-layout').then(r => r.json()),
    ]).then(([catData, layoutData]) => {
      setCategories(catData.categories || [])
      const map: Record<number, any> = {}
      for (const l of layoutData.layouts || []) {
        map[l.categoryId] = l
      }
      setLayouts(map)
      setLoading(false)
    })
  }, [])

  const update = (catId: number, field: string, value: any) => {
    setLayouts(prev => ({
      ...prev,
      [catId]: { ...(prev[catId] || {}), categoryId: catId, [field]: value },
    }))
  }

  const save = async (catId: number) => {
    setSaving(catId)
    try {
      const layout = layouts[catId]
      const res = await fetch('/api/category-layout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(layout),
      })
      if (!res.ok) throw new Error('Gagal')
      toast.success('Layout disimpan')
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSaving(null)
    }
  }

  if (loading) return <div className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto text-brand" /></div>

  return (
    <div className="space-y-3">
      <div className="bg-white rounded-xl p-3 shadow-sm">
        <h3 className="font-bold text-sm text-gray-900">Layout per Kategori</h3>
        <p className="text-xs text-gray-500">Atur peletakan gambar & nama produk untuk setiap kategori. Berlaku juga untuk "Produk Pilihan" dan "Semua Produk".</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {categories.map(cat => {
          const layout = layouts[cat.id] || {
            categoryId: cat.id,
            showImage: true,
            showName: true,
            imagePosition: 'top',
            namePosition: 'bottom',
            cardSize: 'medium',
            columnsMobile: 2,
            columnsDesktop: 6,
          }
          return (
            <div key={cat.id} className="bg-white rounded-xl p-3 shadow-sm border border-gray-100">
              <h4 className="font-semibold text-xs text-gray-900 mb-2 truncate">{cat.name}</h4>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Switch checked={layout.showImage} onCheckedChange={(v) => update(cat.id, 'showImage', v)} />
                  <Label className="text-[11px]">Tampilkan Gambar</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={layout.showName} onCheckedChange={(v) => update(cat.id, 'showName', v)} />
                  <Label className="text-[11px]">Tampilkan Nama</Label>
                </div>
                <div>
                  <Label className="text-[10px]">Posisi Gambar</Label>
                  <Select value={layout.imagePosition} onValueChange={(v) => update(cat.id, 'imagePosition', v)}>
                    <SelectTrigger className="h-7 text-[11px] mt-0.5"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="top">Atas (vertical card)</SelectItem>
                      <SelectItem value="left">Kiri (horizontal card)</SelectItem>
                      <SelectItem value="background">Background (overlay)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-[10px]">Posisi Nama</Label>
                  <Select value={layout.namePosition} onValueChange={(v) => update(cat.id, 'namePosition', v)}>
                    <SelectTrigger className="h-7 text-[11px] mt-0.5"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bottom">Bawah gambar</SelectItem>
                      <SelectItem value="top">Atas gambar</SelectItem>
                      <SelectItem value="overlay">Overlay di gambar</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-[10px]">Ukuran Kartu</Label>
                  <Select value={layout.cardSize} onValueChange={(v) => update(cat.id, 'cardSize', v)}>
                    <SelectTrigger className="h-7 text-[11px] mt-0.5"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="small">Kecil (rapat)</SelectItem>
                      <SelectItem value="medium">Sedang (default)</SelectItem>
                      <SelectItem value="large">Besar (highlight)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <div>
                    <Label className="text-[10px]">Kolom Mobile</Label>
                    <Input type="number" min={1} max={4} value={layout.columnsMobile} onChange={(e) => update(cat.id, 'columnsMobile', parseInt(e.target.value) || 2)} className="h-7 text-xs mt-0.5" />
                  </div>
                  <div>
                    <Label className="text-[10px]">Kolom Desktop</Label>
                    <Input type="number" min={3} max={8} value={layout.columnsDesktop} onChange={(e) => update(cat.id, 'columnsDesktop', parseInt(e.target.value) || 6)} className="h-7 text-xs mt-0.5" />
                  </div>
                </div>
                <Button onClick={() => save(cat.id)} disabled={saving === cat.id} size="sm" className="w-full h-7 text-[11px] bg-brand hover:bg-brand-dark text-white mt-1">
                  {saving === cat.id ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Save className="h-3 w-3 mr-1" />}
                  Simpan
                </Button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ===================== PROMO EDITOR =====================
function PromoEditor() {
  const [config, setConfig] = useState<{
    flashSale: { title: string; subtitle: string; productIds: string[]; isActive: boolean }
    gratisOngkir: { title: string; subtitle: string; minPurchase: number; isActive: boolean }
  }>({
    flashSale: { title: 'Flash Sale', subtitle: 'Promo jam terbatas setiap hari', productIds: [], isActive: true },
    gratisOngkir: { title: 'Gratis Ongkir', subtitle: 'Gratis ongkir untuk pembelian minimal:', minPurchase: 500000, isActive: true },
  })
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    Promise.all([
      fetch('/api/site-content?section=promo').then(r => r.json()),
      fetch('/api/products?limit=200').then(r => r.json()),
    ]).then(([promoData, prodData]) => {
      if (promoData.data) {
        setConfig(prev => ({
          flashSale: { ...prev.flashSale, ...(promoData.data.flashSale || {}) },
          gratisOngkir: { ...prev.gratisOngkir, ...(promoData.data.gratisOngkir || {}) },
        }))
      }
      setProducts(prodData.products || [])
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  const toggleProduct = (id: string) => {
    setConfig(prev => ({
      ...prev,
      flashSale: {
        ...prev.flashSale,
        productIds: prev.flashSale.productIds.includes(id)
          ? prev.flashSale.productIds.filter(x => x !== id)
          : [...prev.flashSale.productIds, id],
      },
    }))
  }

  const save = async () => {
    setSaving(true)
    try {
      const res = await fetch('/api/site-content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ section: 'promo', data: config }),
      })
      if (!res.ok) throw new Error('Gagal')
      toast.success('✅ Promo config disimpan! Perubahan langsung tampil di homepage.')
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSaving(false)
    }
  }

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase())
  )

  if (loading) return <div className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto text-brand" /></div>

  return (
    <div className="space-y-3">
      {/* Header info */}
      <div className="bg-gradient-to-r from-purple-600 to-pink-500 text-white rounded-xl p-3">
        <h3 className="font-bold text-sm mb-1">⚡ Promo Produk Configuration</h3>
        <p className="text-xs opacity-90">
          Atur produk yang tampil di Flash Sale + konfigurasi Gratis Ongkir. Header homepage sudah dirampingkan jadi tidak menutupi list produk — promo hanya tampil saat user klik.
        </p>
      </div>

      {/* Flash Sale config */}
      <div className="bg-white rounded-xl p-4 shadow-sm border-2 border-green-200">
        <div className="flex items-center justify-between mb-3">
          <h4 className="font-bold text-sm text-gray-900 flex items-center gap-2">
            ⚡ Flash Sale Settings
          </h4>
          <div className="flex items-center gap-2">
            <Switch
              checked={config.flashSale.isActive}
              onCheckedChange={(v) => setConfig({ ...config, flashSale: { ...config.flashSale, isActive: v } })}
            />
            <Label className="text-xs">{config.flashSale.isActive ? 'Aktif' : 'Nonaktif'}</Label>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-2 mb-3">
          <div>
            <Label className="text-xs">Judul Flash Sale</Label>
            <Input
              value={config.flashSale.title}
              onChange={(e) => setConfig({ ...config, flashSale: { ...config.flashSale, title: e.target.value } })}
              placeholder="Flash Sale"
              className="mt-1"
            />
          </div>
          <div>
            <Label className="text-xs">Subtitle</Label>
            <Input
              value={config.flashSale.subtitle}
              onChange={(e) => setConfig({ ...config, flashSale: { ...config.flashSale, subtitle: e.target.value } })}
              placeholder="Promo jam terbatas setiap hari"
              className="mt-1"
            />
          </div>
        </div>
        <div className="bg-green-50 rounded-lg p-2 mb-3 text-xs text-green-800">
          ✅ <strong>{config.flashSale.productIds.length}</strong> produk terpilih untuk Flash Sale. Saat user klik "Flash Sale" di homepage, list produk ini akan muncul.
        </div>

        {/* Product picker */}
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <div className="bg-gray-50 p-2 flex items-center justify-between gap-2">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari produk..."
              className="h-8 text-xs"
            />
            {config.flashSale.productIds.length > 0 && (
              <Button
                size="sm"
                variant="outline"
                className="h-8 text-xs"
                onClick={() => setConfig({ ...config, flashSale: { ...config.flashSale, productIds: [] } })}
              >
                Hapus Semua
              </Button>
            )}
          </div>
          <div className="max-h-[280px] overflow-y-auto scrollbar-thin">
            {filteredProducts.length === 0 ? (
              <div className="text-center py-6 text-xs text-gray-400">Tidak ada produk ditemukan</div>
            ) : (
              <div className="divide-y">
                {filteredProducts.map(p => {
                  const selected = config.flashSale.productIds.includes(p.id)
                  return (
                    <button
                      key={p.id}
                      onClick={() => toggleProduct(p.id)}
                      className={cn(
                        'w-full flex items-center gap-2 p-2 text-left hover:bg-gray-50 transition-colors',
                        selected && 'bg-green-50'
                      )}
                    >
                      <div className="h-9 w-9 rounded bg-gray-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-sm">📦</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-gray-900 truncate">{p.name}</div>
                        <div className="text-[10px] text-gray-500">
                          Rp {p.price.toLocaleString('id-ID')} · {p.category?.name || '-'}
                        </div>
                      </div>
                      <div className={cn(
                        'h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0',
                        selected ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-400'
                      )}>
                        {selected ? '✓' : ''}
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Gratis Ongkir config */}
      <div className="bg-white rounded-xl p-4 shadow-sm border-2 border-yellow-200">
        <div className="flex items-center justify-between mb-3">
          <h4 className="font-bold text-sm text-gray-900 flex items-center gap-2">
            🚚 Gratis Ongkir Settings
          </h4>
          <div className="flex items-center gap-2">
            <Switch
              checked={config.gratisOngkir.isActive}
              onCheckedChange={(v) => setConfig({ ...config, gratisOngkir: { ...config.gratisOngkir, isActive: v } })}
            />
            <Label className="text-xs">{config.gratisOngkir.isActive ? 'Aktif' : 'Nonaktif'}</Label>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-2">
          <div>
            <Label className="text-xs">Judul</Label>
            <Input
              value={config.gratisOngkir.title}
              onChange={(e) => setConfig({ ...config, gratisOngkir: { ...config.gratisOngkir, title: e.target.value } })}
              placeholder="Gratis Ongkir"
              className="mt-1"
            />
          </div>
          <div>
            <Label className="text-xs">Subtitle (deskripsi singkat)</Label>
            <Input
              value={config.gratisOngkir.subtitle}
              onChange={(e) => setConfig({ ...config, gratisOngkir: { ...config.gratisOngkir, subtitle: e.target.value } })}
              placeholder="Gratis ongkir untuk pembelian minimal:"
              className="mt-1"
            />
          </div>
          <div className="sm:col-span-2">
            <Label className="text-xs">Minimum Pembelian (Rp)</Label>
            <Input
              type="number"
              value={config.gratisOngkir.minPurchase}
              onChange={(e) => setConfig({ ...config, gratisOngkir: { ...config.gratisOngkir, minPurchase: parseInt(e.target.value) || 0 } })}
              placeholder="500000"
              className="mt-1"
            />
            <p className="text-[10px] text-gray-500 mt-1">Contoh: 500000 = Rp 500.000. User lihat "Min. belanja Rp 500.000" di homepage.</p>
          </div>
        </div>
      </div>

      {/* Save button */}
      <div className="bg-white rounded-xl p-3 shadow-sm flex items-center justify-between sticky bottom-2 z-10 border-2 border-brand">
        <div className="text-xs text-gray-600">
          💾 Klik Simpan untuk menerapkan perubahan ke homepage.
        </div>
        <Button onClick={save} disabled={saving} className="bg-brand hover:bg-brand-dark text-white h-9">
          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Save className="h-4 w-4 mr-1" />}
          Simpan Promo Config
        </Button>
      </div>
    </div>
  )
}
