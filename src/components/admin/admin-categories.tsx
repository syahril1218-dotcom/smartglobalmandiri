'use client'

import { useEffect, useState, useCallback } from 'react'
import { Plus, Pencil, Trash2, Loader2, FolderOpen, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { toast } from 'sonner'

/**
 * AdminCategories — Kelola kategori PRODUK per-website (isolated, tidak campur).
 *
 * Site tabs (filter by Category.siteId):
 *   • SGM Utama      → siteId=null (kategori global, id 1-61 existing)
 *   • Ruang Iklan    → siteId='ruangiklan'
 *   • CariRuang      → siteId='cariruang'
 *   • OtoHub         → siteId='otohub'
 *
 * Add/Edit/Delete di tiap tab hanya affect website tsb — tidak mengganggu website lain.
 * Req: "penambahan dan delete kategori pada tiap website berdiri sendiri".
 */

type SiteKey = 'sgm' | 'ruangiklan' | 'cariruang' | 'otohub'

interface SiteTab {
  key: SiteKey
  label: string
  siteId: string | null
  emoji: string
  activeBg: string      // static Tailwind classes (Tailwind v4 — no safelist)
  activeText: string
  accentText: string
}

const SITE_TABS: SiteTab[] = [
  { key: 'sgm', label: 'SGM Utama', siteId: null, emoji: '🛒', activeBg: 'bg-indigo-600', activeText: 'text-white', accentText: 'text-indigo-600' },
  { key: 'ruangiklan', label: 'Ruang Iklan', siteId: 'ruangiklan', emoji: '📢', activeBg: 'bg-yellow-600', activeText: 'text-white', accentText: 'text-yellow-600' },
  { key: 'cariruang', label: 'CariRuang', siteId: 'cariruang', emoji: '🏠', activeBg: 'bg-teal-600', activeText: 'text-white', accentText: 'text-teal-600' },
  { key: 'otohub', label: 'OtoHub', siteId: 'otohub', emoji: '🚗', activeBg: 'bg-amber-600', activeText: 'text-white', accentText: 'text-amber-600' },
]

export function AdminCategories({ initialSite = 'sgm' }: { initialSite?: SiteKey } = {}) {
  const [siteKey, setSiteKey] = useState<SiteKey>(initialSite)
  const [categories, setCategories] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<any | null>(null)
  const [showForm, setShowForm] = useState(false)

  const activeSite = SITE_TABS.find(s => s.key === siteKey)!
  const apiSiteId = activeSite.siteId === null ? 'main' : activeSite.siteId

  const fetchCategories = useCallback(async () => {
    setLoading(true)
    const res = await fetch(`/api/categories?siteId=${apiSiteId}`)
    const data = await res.json()
    setCategories(data.categories || [])
    setLoading(false)
  }, [apiSiteId])

  useEffect(() => { fetchCategories() }, [fetchCategories])

  const handleDelete = async (id: number, name: string, count: number) => {
    if (count > 0) {
      alert(`❌ Tidak bisa hapus kategori "${name}" karena masih ada ${count} produk. Pindahkan/hapus produk dulu.`)
      return
    }
    if (!confirm(`Hapus kategori "${name}" dari ${activeSite.label}?\n\n(Kategori disembunyikan, bukan dihapus permanen — bisa restore dari DB)`)) return
    const res = await fetch(`/api/categories/${id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success(`Kategori "${name}" dihapus dari ${activeSite.label}`)
      fetchCategories()
    } else {
      toast.error('Gagal hapus kategori')
    }
  }

  const filtered = categories.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-3">
      {/* Site tabs — pilih website mana yg kategorinya dikelola */}
      <div className="bg-white rounded-xl p-2 shadow-sm">
        <div className="flex flex-wrap gap-1">
          {SITE_TABS.map(s => (
            <button
              key={s.key}
              onClick={() => { setSiteKey(s.key); setSearch('') }}
              className={`px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                siteKey === s.key
                  ? `${s.activeBg} ${s.activeText} shadow-sm`
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              title={`Kelola kategori ${s.label} saja (isolated)`}
            >
              <span>{s.emoji}</span>
              <span>{s.label}</span>
              {siteKey === s.key && (
                <span className="ml-1 bg-white/20 px-1.5 py-0.5 rounded text-[10px]">
                  {filtered.length}
                </span>
              )}
            </button>
          ))}
        </div>
        <p className="text-[10px] text-gray-500 mt-1.5 px-1">
          💡 Kategori tiap website berdiri sendiri — add/delete di sini tidak mengganggu website lain.
          Sedang mengelola: <b className={activeSite.accentText}>{activeSite.emoji} {activeSite.label}</b>
        </p>
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-xl p-3 shadow-sm flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={`Cari kategori ${activeSite.label}...`} className="pl-8 h-9" />
        </div>
        <Button onClick={() => { setEditing(null); setShowForm(true) }} className="bg-brand hover:bg-brand-dark text-white h-9">
          <Plus className="h-4 w-4 mr-1" /> Tambah Kategori {activeSite.label}
        </Button>
      </div>

      {/* List */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto text-brand" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <FolderOpen className="h-8 w-8 mx-auto mb-2 opacity-30" />
            Belum ada kategori di {activeSite.label}
            <div className="mt-1 text-[10px]">Klik "Tambah Kategori {activeSite.label}" untuk membuat kategori baru.</div>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 p-3">
            {filtered.map(c => (
              <div key={c.id} className="bg-gray-50 rounded-lg p-3 border border-gray-200 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm text-gray-900 truncate">{activeSite.emoji} {c.name}</div>
                    <div className="text-[10px] text-gray-500">ID: {c.id} · Slug: {c.slug}</div>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <button
                      onClick={() => { setEditing(c); setShowForm(true) }}
                      className="h-6 w-6 rounded hover:bg-blue-50 text-blue-600 flex items-center justify-center"
                      title="Edit"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => handleDelete(c.id, c.name, c._count?.products || 0)}
                      className="h-6 w-6 rounded hover:bg-red-50 text-red-600 flex items-center justify-center"
                      title="Hapus"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-[10px]">
                  <span className={`px-1.5 py-0.5 rounded font-semibold ${c.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {c.isActive ? '✓ Aktif' : '○ Nonaktif'}
                  </span>
                  <span className="text-gray-500">{c._count?.products || 0} produk</span>
                </div>
                {c.description && (
                  <p className="text-[10px] text-gray-400 mt-1 line-clamp-2">{c.description}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <CategoryForm
          category={editing}
          siteId={activeSite.siteId}
          siteLabel={activeSite.label}
          onClose={() => { setShowForm(false); setEditing(null) }}
          onSaved={() => { setShowForm(false); setEditing(null); fetchCategories() }}
        />
      )}
    </div>
  )
}

function CategoryForm({ category, siteId, siteLabel, onClose, onSaved }: {
  category: any | null
  siteId: string | null
  siteLabel: string
  onClose: () => void
  onSaved: () => void
}) {
  const [form, setForm] = useState({
    name: category?.name || '',
    description: category?.description || '',
    isActive: category?.isActive !== false,
  })
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    if (!form.name.trim()) { toast.error('Nama kategori wajib diisi'); return }
    setSaving(true)
    try {
      const method = category ? 'PATCH' : 'POST'
      const url = category ? `/api/categories/${category.id}` : '/api/categories'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, siteId }),  // kirim siteId supaya kategori tersimpan di website yg dipilih
      })
      if (!res.ok) throw new Error('Gagal')
      toast.success(category ? `Kategori "${form.name}" diupdate di ${siteLabel}` : `Kategori "${form.name}" ditambahkan ke ${siteLabel}`)
      onSaved()
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{category ? 'Edit Kategori' : `Tambah Kategori Baru — ${siteLabel}`}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Nama Kategori *</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1" autoFocus placeholder={`mis. Elektronik / Rumah / Toyota`} />
          </div>
          <div>
            <Label className="text-xs">Deskripsi (opsional)</Label>
            <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1" />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="rounded"
            />
            <Label className="text-xs cursor-pointer">Aktif (tampil di website {siteLabel})</Label>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-2 text-[10px] text-blue-700">
            ℹ️ Kategori ini akan tersimpan khusus untuk website <b>{siteLabel}</b> dan tidak akan muncul di website lain.
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Batal</Button>
          <Button onClick={submit} disabled={saving} className="bg-brand hover:bg-brand-dark text-white">
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
            Simpan ke {siteLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
