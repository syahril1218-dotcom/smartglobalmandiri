'use client'

import { useEffect, useState, useCallback } from 'react'
import { Reply, Plus, Trash2, Pencil, Copy, Loader2, Search, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { toast } from 'sonner'

interface QuickReply {
  id: string
  title: string
  content: string
  category: string
  shortcut: string | null
  isActive: boolean
  usageCount: number
  createdAt: string
}

const CATEGORIES = [
  { id: 'umum', label: 'Umum', icon: '💬' },
  { id: 'harga', label: 'Harga', icon: '💰' },
  { id: 'produk', label: 'Produk', icon: '📦' },
  { id: 'pengiriman', label: 'Pengiriman', icon: '🚚' },
  { id: 'garansi', label: 'Garansi', icon: '✅' },
  { id: 'promosi', label: 'Promosi', icon: '🎉' },
]

// Default templates that will be seeded on first load
const DEFAULT_TEMPLATES = [
  { title: 'Sapaan Awal', content: 'Halo Kak! 👋 Selamat datang di PT. Smart Global Mandiri. Ada yang bisa saya bantu? Kami menyediakan ribuan produk dari 60+ kategori.', category: 'umum', shortcut: '/halo' },
  { title: 'Info Harga', content: 'Halo Kak, untuk info harga silakan sebutkan produk yang dimaksud ya. Atau cek detail produk di website kami: https://smartglobalmandiri.com', category: 'harga', shortcut: '/harga' },
  { title: 'Cek Stok', content: 'Stok produk kami selalu update di website Kak. Silakan cek di halaman detail produk. Jika stok habis, bisa request pre-order ya!', category: 'produk', shortcut: '/stok' },
  { title: 'Info Pengiriman', content: 'Kami melayani pengiriman ke seluruh Indonesia Kak! Gratis ongkir untuk pembelian min. Rp 500.000. Estimasi 1-3 hari kerja untuk Jabodetabek, 3-7 hari untuk luar kota.', category: 'pengiriman', shortcut: '/kirim' },
  { title: 'Garansi & Retur', content: 'Semua produk bergaransi resmi Kak. Bisa retur dalam 7 hari jika ada cacat atau tidak sesuai. Hubungi kami via WhatsApp untuk klaim garansi.', category: 'garansi', shortcut: '/garansi' },
  { title: 'Promo Bulanan', content: '🎉 PROMO BULAN INI! Diskon hingga 70% untuk produk pilihan. Cek di website kami: https://smartglobalmandiri.com — buruan sebelum kehabisan!', category: 'promosi', shortcut: '/promo' },
  { title: 'Kerjasama Reseller', content: 'Tertarik jadi reseller SGM? Dapatkan harga grosir khusus untuk reseller. Min. order 5 pcs per produk. Chat admin untuk info lebih lanjut ya Kak!', category: 'umum', shortcut: '/reseller' },
  { title: 'Lokasi Toko', content: 'Toko kami online Kak, bisa diakses 24/7 di https://smartglobalmandiri.com. Admin kami siap melayani via WhatsApp 0821-2215-4618 setiap hari 08:00-22:00 WIB.', category: 'umum', shortcut: '/lokasi' },
]

export function AdminQuickReply() {
  const [replies, setReplies] = useState<QuickReply[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterCat, setFilterCat] = useState('all')
  const [editing, setEditing] = useState<QuickReply | null>(null)
  const [showForm, setShowForm] = useState(false)

  const fetchReplies = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (filterCat !== 'all') params.set('category', filterCat)
    const res = await fetch(`/api/quick-reply?${params}`)
    const data = await res.json()
    setReplies(data.replies || [])
    setLoading(false)
  }, [filterCat])

  useEffect(() => {
    let mounted = true
    ;(async () => {
      const params = new URLSearchParams()
      if (filterCat !== 'all') params.set('category', filterCat)
      const res = await fetch(`/api/quick-reply?${params}`)
      const data = await res.json()
      if (mounted) {
        setReplies(data.replies || [])
        setLoading(false)
      }
    })()
    return () => { mounted = false }
  }, [filterCat])

  // Auto-seed default templates if empty
  useEffect(() => {
    if (!loading && replies.length === 0) {
      ;(async () => {
        for (const t of DEFAULT_TEMPLATES) {
          await fetch('/api/quick-reply', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(t),
          })
        }
        toast.success('Template default ditambahkan!')
        fetchReplies()
      })()
    }
  }, [loading, replies.length, fetchReplies])

  const filtered = replies.filter(r =>
    r.title.toLowerCase().includes(search.toLowerCase()) ||
    r.content.toLowerCase().includes(search.toLowerCase())
  )

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus template ini?')) return
    await fetch(`/api/quick-reply/${id}`, { method: 'DELETE' })
    fetchReplies()
    toast.success('Template dihapus')
  }

  const copyContent = (content: string) => {
    navigator.clipboard.writeText(content)
    toast.success('Template disalin ke clipboard')
  }

  const toggleActive = async (reply: QuickReply) => {
    await fetch(`/api/quick-reply/${reply.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !reply.isActive }),
    })
    fetchReplies()
  }

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="bg-white rounded-xl p-3 shadow-sm flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari template..." className="pl-8 h-9" />
        </div>
        <Select value={filterCat} onValueChange={setFilterCat}>
          <SelectTrigger className="w-36 h-9"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Kategori</SelectItem>
            {CATEGORIES.map(c => <SelectItem key={c.id} value={c.id}>{c.icon} {c.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button onClick={() => { setEditing(null); setShowForm(true) }} className="bg-brand hover:bg-brand-dark text-white h-9">
          <Plus className="h-4 w-4 mr-1" /> Tambah Template
        </Button>
      </div>

      {/* List */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {loading ? (
          <div className="col-span-full text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto text-brand" /></div>
        ) : filtered.length === 0 ? (
          <div className="col-span-full text-center py-8 text-xs text-gray-400">
            Belum ada template. Klik "Tambah Template" untuk membuat.
          </div>
        ) : filtered.map(r => {
          const cat = CATEGORIES.find(c => c.id === r.category)
          return (
            <div key={r.id} className={`bg-white rounded-xl p-3 border-2 shadow-sm ${r.isActive ? 'border-gray-200' : 'border-gray-200 opacity-50'}`}>
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-base">{cat?.icon || '💬'}</span>
                  <span className="font-semibold text-xs text-gray-900">{r.title}</span>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => copyContent(r.content)} className="h-6 w-6 rounded hover:bg-blue-50 text-blue-600 flex items-center justify-center" title="Salin">
                    <Copy className="h-3 w-3" />
                  </button>
                  <button onClick={() => { setEditing(r); setShowForm(true) }} className="h-6 w-6 rounded hover:bg-blue-50 text-blue-600 flex items-center justify-center" title="Edit">
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button onClick={() => handleDelete(r.id)} className="h-6 w-6 rounded hover:bg-red-50 text-red-600 flex items-center justify-center" title="Hapus">
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-gray-600 line-clamp-3 mb-2">{r.content}</p>
              <div className="flex items-center justify-between text-[10px] text-gray-400">
                <span className="bg-gray-100 px-1.5 py-0.5 rounded">{r.shortcut || '—'}</span>
                <span>Used: {r.usageCount}x</span>
              </div>
              <button
                onClick={() => toggleActive(r)}
                className="mt-2 w-full text-[10px] py-1 rounded border border-gray-200 hover:bg-gray-50"
              >
                {r.isActive ? '✓ Aktif' : '○ Nonaktif'}
              </button>
            </div>
          )
        })}
      </div>

      {showForm && (
        <QuickReplyForm
          reply={editing}
          onClose={() => { setShowForm(false); setEditing(null) }}
          onSaved={() => { setShowForm(false); setEditing(null); fetchReplies() }}
        />
      )}
    </div>
  )
}

function QuickReplyForm({ reply, onClose, onSaved }: {
  reply: QuickReply | null
  onClose: () => void
  onSaved: () => void
}) {
  const [form, setForm] = useState({
    title: reply?.title || '',
    content: reply?.content || '',
    category: reply?.category || 'umum',
    shortcut: reply?.shortcut || '',
    isActive: reply?.isActive !== false,
  })
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    if (!form.title || !form.content) { toast.error('Title & content wajib diisi'); return }
    setSaving(true)
    try {
      const method = reply ? 'PATCH' : 'POST'
      const url = reply ? `/api/quick-reply/${reply.id}` : '/api/quick-reply'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) throw new Error('Gagal')
      toast.success(reply ? 'Template diupdate' : 'Template ditambahkan')
      onSaved()
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{reply ? 'Edit Template' : 'Tambah Template Balasan Cepat'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">Judul *</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">Kategori</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(c => <SelectItem key={c.id} value={c.id}>{c.icon} {c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label className="text-xs">Shortcut (opsional)</Label>
            <Input value={form.shortcut} onChange={(e) => setForm({ ...form, shortcut: e.target.value })} placeholder="/halo" className="mt-1 font-mono text-xs" />
            <p className="text-[10px] text-gray-500 mt-0.5">Ketik shortcut di chat untuk auto-insert template</p>
          </div>
          <div>
            <Label className="text-xs">Isi Pesan *</Label>
            <Textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} rows={5} className="mt-1 text-sm" />
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={form.isActive} onCheckedChange={(v) => setForm({ ...form, isActive: v })} />
            <Label className="text-xs">Aktif (tampil di chat widget)</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Batal</Button>
          <Button onClick={submit} disabled={saving} className="bg-brand hover:bg-brand-dark text-white">
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Zap className="h-4 w-4 mr-1" />}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
