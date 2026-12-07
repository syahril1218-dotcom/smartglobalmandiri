'use client'

import { useEffect, useState, useCallback } from 'react'
import { Plus, Pencil, Trash2, Loader2, FolderOpen, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { toast } from 'sonner'

export function AdminCategories() {
  const [categories, setCategories] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<any | null>(null)
  const [showForm, setShowForm] = useState(false)

  const fetchCategories = async () => {
    setLoading(true)
    const res = await fetch('/api/categories')
    const data = await res.json()
    setCategories(data.categories || [])
    setLoading(false)
  }

  useEffect(() => {
    let mounted = true
    ;(async () => {
      const res = await fetch('/api/categories')
      const data = await res.json()
      if (mounted) {
        setCategories(data.categories || [])
        setLoading(false)
      }
    })()
    return () => { mounted = false }
  }, [])

  const handleDelete = async (id: number, name: string, count: number) => {
    if (count > 0) {
      alert(`❌ Tidak bisa hapus kategori "${name}" karena masih ada ${count} produk. Pindahkan/hapus produk dulu.`)
      return
    }
    if (!confirm(`Hapus kategori "${name}"?`)) return
    const res = await fetch(`/api/categories/${id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Kategori dihapus')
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
      <div className="bg-white rounded-xl p-3 shadow-sm flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari kategori..." className="pl-8 h-9" />
        </div>
        <Button onClick={() => { setEditing(null); setShowForm(true) }} className="bg-brand hover:bg-brand-dark text-white h-9">
          <Plus className="h-4 w-4 mr-1" /> Tambah Kategori
        </Button>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto text-brand" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <FolderOpen className="h-8 w-8 mx-auto mb-2 opacity-30" />
            Belum ada kategori
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 p-3">
            {filtered.map(c => (
              <div key={c.id} className="bg-gray-50 rounded-lg p-3 border border-gray-200 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm text-gray-900 truncate">{c.name}</div>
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
          onClose={() => { setShowForm(false); setEditing(null) }}
          onSaved={() => { setShowForm(false); setEditing(null); fetchCategories() }}
        />
      )}
    </div>
  )
}

function CategoryForm({ category, onClose, onSaved }: { category: any | null; onClose: () => void; onSaved: () => void }) {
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
        body: JSON.stringify(form),
      })
      if (!res.ok) throw new Error('Gagal')
      toast.success(category ? 'Kategori diupdate' : 'Kategori ditambahkan')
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
          <DialogTitle>{category ? 'Edit Kategori' : 'Tambah Kategori Baru'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Nama Kategori *</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1" autoFocus />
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
            <Label className="text-xs cursor-pointer">Aktif (tampil di website)</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Batal</Button>
          <Button onClick={submit} disabled={saving} className="bg-brand hover:bg-brand-dark text-white">
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
