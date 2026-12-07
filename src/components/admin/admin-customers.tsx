'use client'

import { useEffect, useState, useCallback } from 'react'
import {
  Users, Search, Trash2, Loader2, Phone, MessageCircle, MapPin, Clock,
  Package, CheckCircle2, AlertCircle, XCircle, Plus, ExternalLink, Download
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { formatDateTime, timeAgo } from '@/lib/format'
import { toast } from 'sonner'

interface Customer {
  id: string
  name: string
  phone: string | null
  whatsapp: string | null
  email: string | null
  address: string | null
  productLink: string | null
  productId: string | null
  product?: { id: string; name: string; slug: string; price: number } | null
  message: string | null
  source: string
  status: string
  notes: string | null
  contactedAt: string | null
  handledAt: string | null
  createdAt: string
}

export function AdminCustomers() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Customer | null>(null)

  const fetchCustomers = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (search) params.set('q', search)
    if (filter !== 'all') params.set('status', filter)
    const res = await fetch(`/api/customers?${params}`)
    const data = await res.json()
    setCustomers(data.customers || [])
    setLoading(false)
  }, [search, filter])

  useEffect(() => {
    const t = setTimeout(fetchCustomers, 300)
    return () => clearTimeout(t)
  }, [fetchCustomers])

  const updateStatus = async (id: string, status: string) => {
    const res = await fetch(`/api/customers/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    if (res.ok) {
      toast.success(`Status diubah ke: ${status}`)
      fetchCustomers()
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus customer ini?')) return
    await fetch(`/api/customers/${id}`, { method: 'DELETE' })
    fetchCustomers()
    toast.success('Customer dihapus')
  }

  const exportCSV = () => {
    const headers = ['Nama', 'HP', 'WhatsApp', 'Email', 'Alamat', 'Produk', 'Link', 'Status', 'Catatan', 'Tanggal']
    const rows = customers.map(c => [
      c.name,
      c.phone || '',
      c.whatsapp || '',
      c.email || '',
      c.address || '',
      c.product?.name || '',
      c.productLink || '',
      c.status,
      c.notes || '',
      formatDateTime(c.createdAt),
    ])
    const csv = [headers, ...rows].map(r => r.map(f => `"${String(f).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `customers-sgm-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const stats = {
    total: customers.length,
    new: customers.filter(c => c.status === 'new').length,
    contacted: customers.filter(c => c.status === 'contacted').length,
    handled: customers.filter(c => c.status === 'handled').length,
  }

  return (
    <div className="space-y-3">
      {/* Stat cards */}
      <div className="grid grid-cols-4 gap-2">
        <div className="bg-white rounded-lg p-2.5 border border-gray-200">
          <div className="text-[10px] text-gray-500">Total</div>
          <div className="text-lg font-bold text-gray-900">{stats.total}</div>
        </div>
        <div className="bg-white rounded-lg p-2.5 border border-yellow-200">
          <div className="text-[10px] text-gray-500 flex items-center gap-1"><Clock className="h-2.5 w-2.5" /> Baru</div>
          <div className="text-lg font-bold text-yellow-600">{stats.new}</div>
        </div>
        <div className="bg-white rounded-lg p-2.5 border border-blue-200">
          <div className="text-[10px] text-gray-500 flex items-center gap-1"><Phone className="h-2.5 w-2.5" /> Dihubungi</div>
          <div className="text-lg font-bold text-blue-600">{stats.contacted}</div>
        </div>
        <div className="bg-white rounded-lg p-2.5 border border-green-200">
          <div className="text-[10px] text-gray-500 flex items-center gap-1"><CheckCircle2 className="h-2.5 w-2.5" /> Selesai</div>
          <div className="text-lg font-bold text-green-600">{stats.handled}</div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-xl p-3 shadow-sm flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama, HP, alamat..." className="pl-8 h-9" />
        </div>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-36 h-9"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Status</SelectItem>
            <SelectItem value="new">Baru</SelectItem>
            <SelectItem value="contacted">Dihubungi</SelectItem>
            <SelectItem value="handled">Selesai</SelectItem>
            <SelectItem value="closed">Ditutup</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={exportCSV} variant="outline" size="sm" className="h-9">
          <Download className="h-4 w-4 mr-1" /> Export CSV
        </Button>
        <Button onClick={() => { setEditing(null); setShowForm(true) }} className="bg-brand hover:bg-brand-dark text-white h-9">
          <Plus className="h-4 w-4 mr-1" /> Tambah
        </Button>
      </div>

      {/* List */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs text-gray-600">
              <tr>
                <th className="text-left p-3 font-medium">Nama</th>
                <th className="text-left p-3 font-medium hidden md:table-cell">Kontak</th>
                <th className="text-left p-3 font-medium hidden lg:table-cell">Produk</th>
                <th className="text-left p-3 font-medium hidden xl:table-cell">Alamat</th>
                <th className="text-center p-3 font-medium">Status</th>
                <th className="text-left p-3 font-medium hidden sm:table-cell">Waktu</th>
                <th className="text-center p-3 font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="text-center py-8 text-gray-400"><Loader2 className="h-5 w-5 animate-spin mx-auto" /></td></tr>
              ) : customers.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-8 text-gray-400">Belum ada customer</td></tr>
              ) : customers.map(c => (
                <tr key={c.id} className="border-t hover:bg-gray-50">
                  <td className="p-3">
                    <div className="font-medium text-gray-900">{c.name}</div>
                    <div className="text-[10px] text-gray-500">{c.source}</div>
                  </td>
                  <td className="p-3 hidden md:table-cell text-xs">
                    {c.phone && <div className="flex items-center gap-1"><Phone className="h-3 w-3 text-gray-400" /> {c.phone}</div>}
                    {c.whatsapp && <div className="flex items-center gap-1 text-green-600"><MessageCircle className="h-3 w-3" /> {c.whatsapp}</div>}
                    {c.email && <div className="text-gray-500 truncate max-w-[150px]">{c.email}</div>}
                  </td>
                  <td className="p-3 hidden lg:table-cell text-xs">
                    {c.product ? (
                      <div className="truncate max-w-[150px]" title={c.product.name}>{c.product.name}</div>
                    ) : c.productLink ? (
                      <a href={c.productLink} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center gap-1">
                        <ExternalLink className="h-3 w-3" /> Link
                      </a>
                    ) : <span className="text-gray-400">—</span>}
                  </td>
                  <td className="p-3 hidden xl:table-cell text-xs text-gray-600">
                    <div className="truncate max-w-[150px]" title={c.address || ''}>{c.address || '—'}</div>
                  </td>
                  <td className="p-3 text-center">
                    <Select value={c.status} onValueChange={(v) => updateStatus(c.id, v)}>
                      <SelectTrigger className="h-7 text-[10px] w-28 mx-auto">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="new">🆕 Baru</SelectItem>
                        <SelectItem value="contacted">📞 Dihubungi</SelectItem>
                        <SelectItem value="handled">✅ Selesai</SelectItem>
                        <SelectItem value="closed">❌ Tutup</SelectItem>
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="p-3 hidden sm:table-cell text-xs text-gray-600">
                    <div>{formatDateTime(c.createdAt)}</div>
                    <div className="text-[10px] text-gray-400">{timeAgo(c.createdAt)}</div>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center justify-center gap-1">
                      {c.whatsapp && (
                        <a href={`https://wa.me/${c.whatsapp.replace(/[^\d]/g, '').replace(/^0/, '62')}`} target="_blank" rel="noopener noreferrer" className="h-7 w-7 rounded hover:bg-green-50 text-green-600 flex items-center justify-center" title="Chat WhatsApp">
                          <MessageCircle className="h-3.5 w-3.5" />
                        </a>
                      )}
                      <button onClick={() => { setEditing(c); setShowForm(true) }} className="h-7 w-7 rounded hover:bg-blue-50 text-blue-600 flex items-center justify-center" title="Edit">
                        <Package className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => handleDelete(c.id)} className="h-7 w-7 rounded hover:bg-red-50 text-red-600 flex items-center justify-center" title="Hapus">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <CustomerForm
          customer={editing}
          onClose={() => { setShowForm(false); setEditing(null) }}
          onSaved={() => { setShowForm(false); setEditing(null); fetchCustomers() }}
        />
      )}
    </div>
  )
}

function CustomerForm({ customer, onClose, onSaved }: {
  customer: Customer | null
  onClose: () => void
  onSaved: () => void
}) {
  const [form, setForm] = useState({
    name: customer?.name || '',
    phone: customer?.phone || '',
    whatsapp: customer?.whatsapp || '',
    email: customer?.email || '',
    address: customer?.address || '',
    productLink: customer?.productLink || '',
    message: customer?.message || '',
    status: customer?.status || 'new',
    notes: customer?.notes || '',
    source: customer?.source || 'manual',
  })
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    if (!form.name) { toast.error('Nama wajib diisi'); return }
    setSaving(true)
    try {
      const method = customer ? 'PATCH' : 'POST'
      const url = customer ? `/api/customers/${customer.id}` : '/api/customers'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) throw new Error('Gagal menyimpan')
      toast.success(customer ? 'Customer diupdate' : 'Customer ditambahkan')
      onSaved()
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{customer ? 'Edit Customer' : 'Tambah Customer Manual'}</DialogTitle>
        </DialogHeader>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">Nama *</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1" />
          </div>
          <div>
            <Label className="text-xs">No. HP</Label>
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="0821xxx" className="mt-1" />
          </div>
          <div>
            <Label className="text-xs">No. WhatsApp</Label>
            <Input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} placeholder="0821xxx" className="mt-1" />
          </div>
          <div>
            <Label className="text-xs">Email</Label>
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1" />
          </div>
          <div className="sm:col-span-2">
            <Label className="text-xs">Alamat</Label>
            <Textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} rows={2} className="mt-1" />
          </div>
          <div className="sm:col-span-2">
            <Label className="text-xs">Link Produk Dipesan</Label>
            <Input value={form.productLink} onChange={(e) => setForm({ ...form, productLink: e.target.value })} placeholder="https://smartglobalmandiri.com/?view=product&slug=..." className="mt-1" />
          </div>
          <div>
            <Label className="text-xs">Status</Label>
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="new">🆕 Baru</SelectItem>
                <SelectItem value="contacted">📞 Dihubungi</SelectItem>
                <SelectItem value="handled">✅ Selesai</SelectItem>
                <SelectItem value="closed">❌ Tutup</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Sumber</Label>
            <Select value={form.source} onValueChange={(v) => setForm({ ...form, source: v })}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="manual">Manual</SelectItem>
                <SelectItem value="web">Web Chat</SelectItem>
                <SelectItem value="whatsapp">WhatsApp</SelectItem>
                <SelectItem value="telegram">Telegram</SelectItem>
                <SelectItem value="facebook">Facebook</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="sm:col-span-2">
            <Label className="text-xs">Pesan / Catatan</Label>
            <Textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} rows={2} className="mt-1" />
          </div>
          <div className="sm:col-span-2">
            <Label className="text-xs">Catatan Internal</Label>
            <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} placeholder="Catatan untuk follow-up..." className="mt-1" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Batal</Button>
          <Button onClick={submit} disabled={saving} className="bg-brand hover:bg-brand-dark text-white">
            {saving && <Loader2 className="h-4 w-4 animate-spin mr-1" />} Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
