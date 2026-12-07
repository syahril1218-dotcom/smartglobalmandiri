'use client'

import { useEffect, useState, useCallback } from 'react'
import { Megaphone, Plus, Trash2, Send, Clock, CheckCircle2, AlertCircle, Loader2, Zap, RefreshCw, Rocket, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { formatDateTime, formatIDR } from '@/lib/format'
import { toast } from 'sonner'

interface Broadcast {
  id: string
  platform: string
  message: string
  scheduledAt: string
  sentAt: string | null
  status: string
  errorLog: string | null
  product: { id: string; name: string; slug: string; imageUrl?: string | null; price: number }
}

export function AdminBroadcast() {
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [showForm, setShowForm] = useState(false)
  const [showQuickForm, setShowQuickForm] = useState(false)
  const [showAutoForm, setShowAutoForm] = useState(false)
  const [processing, setProcessing] = useState(false)

  const fetchBroadcasts = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (filter !== 'all') params.set('status', filter)
    params.set('limit', '50')
    const res = await fetch(`/api/broadcast?${params}`)
    const data = await res.json()
    setBroadcasts(data.broadcasts || [])
    setLoading(false)
  }, [filter])

  const fetchProducts = async () => {
    const res = await fetch('/api/products?limit=200')
    const data = await res.json()
    setProducts(data.products || [])
  }

  useEffect(() => { fetchBroadcasts() }, [fetchBroadcasts])
  useEffect(() => { fetchProducts() }, [])

  const handleRun = async () => {
    setProcessing(true)
    try {
      const res = await fetch('/api/broadcast/run', { method: 'POST' })
      const data = await res.json()
      toast.success(`${data.sent} broadcast terkirim, ${data.failed} gagal`)
      fetchBroadcasts()
    } catch {
      toast.error('Gagal memproses broadcast')
    } finally {
      setProcessing(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus broadcast ini?')) return
    await fetch(`/api/broadcast/${id}`, { method: 'DELETE' })
    fetchBroadcasts()
  }

  const stats = {
    pending: broadcasts.filter(b => b.status === 'pending').length,
    sent: broadcasts.filter(b => b.status === 'sent').length,
    failed: broadcasts.filter(b => b.status === 'failed').length,
  }

  return (
    <div className="space-y-3">
      {/* Stat cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white rounded-xl p-3 shadow-sm border border-yellow-100">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-yellow-500" />
            <span className="text-xs text-gray-500">Menunggu</span>
          </div>
          <div className="text-2xl font-bold text-yellow-600 mt-1">{stats.pending}</div>
        </div>
        <div className="bg-white rounded-xl p-3 shadow-sm border border-green-100">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-green-500" />
            <span className="text-xs text-gray-500">Terkirim</span>
          </div>
          <div className="text-2xl font-bold text-green-600 mt-1">{stats.sent}</div>
        </div>
        <div className="bg-white rounded-xl p-3 shadow-sm border border-red-100">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-red-500" />
            <span className="text-xs text-gray-500">Gagal</span>
          </div>
          <div className="text-2xl font-bold text-red-600 mt-1">{stats.failed}</div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-xl p-3 shadow-sm flex flex-wrap gap-2 items-center">
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-40 h-9"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Status</SelectItem>
            <SelectItem value="pending">Menunggu</SelectItem>
            <SelectItem value="sent">Terkirim</SelectItem>
            <SelectItem value="failed">Gagal</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex-1" />
        <Button onClick={() => setShowQuickForm(true)} variant="outline" className="h-9 border-green-500 text-green-600 hover:bg-green-50">
          <Send className="h-4 w-4 mr-1" /> Quick Broadcast
        </Button>
        <Button onClick={() => setShowAutoForm(true)} variant="outline" className="h-9 border-purple-500 text-purple-600 hover:bg-purple-50">
          <Rocket className="h-4 w-4 mr-1" /> Auto-Pilot
        </Button>
        <Button onClick={handleRun} variant="outline" disabled={processing} className="h-9">
          {processing ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Zap className="h-4 w-4 mr-1" />}
          Proses Sekarang
        </Button>
        <Button onClick={() => setShowForm(true)} className="bg-brand hover:bg-brand-dark text-white h-9">
          <Plus className="h-4 w-4 mr-1" /> Buat Broadcast
        </Button>
      </div>

      {/* List */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs text-gray-600">
              <tr>
                <th className="text-left p-3 font-medium">Produk</th>
                <th className="text-left p-3 font-medium">Platform</th>
                <th className="text-left p-3 font-medium">Jadwal</th>
                <th className="text-left p-3 font-medium">Status</th>
                <th className="text-center p-3 font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="text-center py-8 text-gray-400">
                  <Loader2 className="h-5 w-5 animate-spin mx-auto" />
                </td></tr>
              ) : broadcasts.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-8 text-gray-400">
                  Belum ada broadcast. Klik "Buat Broadcast" untuk menjadwalkan.
                </td></tr>
              ) : broadcasts.map(b => (
                <tr key={b.id} className="border-t hover:bg-gray-50">
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      {b.product?.imageUrl ? (
                         
                        <img src={b.product.imageUrl} alt="" className="h-9 w-9 rounded object-cover flex-shrink-0" />
                      ) : (
                        <div className="h-9 w-9 rounded bg-gray-200 flex-shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="font-medium text-gray-900 truncate max-w-[220px]">{b.product?.name}</div>
                        <div className="text-[10px] text-gray-500">{formatIDR(b.product?.price || 0)}</div>
                      </div>
                    </div>
                  </td>
                  <td className="p-3">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold capitalize ${
                      b.platform === 'telegram' ? 'bg-sky-100 text-sky-700' :
                      b.platform === 'whatsapp' ? 'bg-green-100 text-green-700' :
                      b.platform === 'facebook' ? 'bg-blue-100 text-blue-700' :
                      'bg-purple-100 text-purple-700'
                    }`}>
                      {b.platform}
                    </span>
                  </td>
                  <td className="p-3 text-xs text-gray-600">
                    {formatDateTime(b.scheduledAt)}
                    {b.sentAt && <div className="text-[10px] text-green-600">Dikirim: {formatDateTime(b.sentAt)}</div>}
                  </td>
                  <td className="p-3">
                    {b.status === 'sent' && <span className="inline-flex items-center gap-1 text-green-600 text-xs font-semibold"><CheckCircle2 className="h-3 w-3" /> Terkirim</span>}
                    {b.status === 'pending' && <span className="inline-flex items-center gap-1 text-yellow-600 text-xs font-semibold"><Clock className="h-3 w-3" /> Menunggu</span>}
                    {b.status === 'failed' && (
                      <div className="text-xs">
                        <span className="inline-flex items-center gap-1 text-red-600 font-semibold"><AlertCircle className="h-3 w-3" /> Gagal</span>
                        {b.errorLog && <div className="text-[10px] text-red-500 mt-0.5 max-w-[200px] truncate" title={b.errorLog}>{b.errorLog}</div>}
                      </div>
                    )}
                  </td>
                  <td className="p-3 text-center">
                    <button onClick={() => handleDelete(b.id)} className="h-7 w-7 rounded hover:bg-red-50 text-red-600 inline-flex items-center justify-center">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <BroadcastForm
          products={products}
          onClose={() => setShowForm(false)}
          onCreated={() => { setShowForm(false); fetchBroadcasts() }}
        />
      )}
      {showQuickForm && (
        <QuickBroadcastForm
          products={products}
          onClose={() => setShowQuickForm(false)}
          onSent={() => { setShowQuickForm(false); fetchBroadcasts() }}
        />
      )}
      {showAutoForm && (
        <AutoPilotForm
          onClose={() => setShowAutoForm(false)}
          onCreated={() => { setShowAutoForm(false); fetchBroadcasts() }}
        />
      )}
    </div>
  )
}

function BroadcastForm({ products, onClose, onCreated }: {
  products: any[]
  onClose: () => void
  onCreated: () => void
}) {
  const [productId, setProductId] = useState(products[0]?.id || '')
  const [platform, setPlatform] = useState('whatsapp')
  const [useGoldenTime, setUseGoldenTime] = useState(true)
  const [scheduledAt, setScheduledAt] = useState('')
  const [customMessage, setCustomMessage] = useState('')
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    if (!productId) return toast.error('Pilih produk dulu')
    setSaving(true)
    try {
      const res = await fetch('/api/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId, platform,
          scheduledAt: useGoldenTime ? undefined : scheduledAt,
          customMessage: customMessage || undefined,
          autoGoldenTime: useGoldenTime,
        }),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Gagal membuat broadcast')
      }
      toast.success('Broadcast dijadwalkan! 🎉')
      onCreated()
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSaving(false)
    }
  }

  const platformInfo: Record<string, { label: string; desc: string; color: string }> = {
    whatsapp: { label: 'WhatsApp', desc: 'Golden time: 19:00-21:00', color: 'green' },
    telegram: { label: 'Telegram', desc: 'Golden time: 07:00-09:00, 18:00-20:00', color: 'sky' },
    facebook: { label: 'Facebook Page', desc: 'Golden time: 11:00-13:00, 20:00-22:00', color: 'blue' },
    instagram: { label: 'Instagram', desc: 'Cross-post via FB', color: 'purple' },
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Buat Broadcast Baru</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Produk *</Label>
            <Select value={productId} onValueChange={setProductId}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Pilih produk..." /></SelectTrigger>
              <SelectContent>
                {products.map(p => (
                  <SelectItem key={p.id} value={p.id}>{p.name} — {formatIDR(p.price)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs">Platform Tujuan *</Label>
            <div className="grid grid-cols-2 gap-2 mt-1">
              {Object.entries(platformInfo).map(([key, info]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPlatform(key)}
                  className={`p-2 rounded-lg border-2 text-left transition-all ${
                    platform === key ? 'border-brand bg-brand/5' : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="font-semibold text-xs capitalize">{info.label}</div>
                  <div className="text-[10px] text-gray-500 mt-0.5">{info.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 py-1">
            <Switch checked={useGoldenTime} onCheckedChange={setUseGoldenTime} />
            <Label className="text-xs cursor-pointer">
              🕐 Otomatis pilih jam golden time (jam tersibuk pengguna medsos)
            </Label>
          </div>

          {!useGoldenTime && (
            <div>
              <Label className="text-xs">Jadwal Manual</Label>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm mt-1"
              />
            </div>
          )}

          <div>
            <Label className="text-xs">Custom Message (opsional)</Label>
            <Textarea
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              rows={3}
              placeholder="Kosongkan untuk auto-generate dari data produk..."
              className="mt-1"
            />
            <p className="text-[10px] text-gray-500 mt-1">
              💡 Jika dikosongkan, sistem akan membuat caption otomatis: nama produk, harga, link ke website, dan tombol chat WhatsApp.
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Batal</Button>
          <Button onClick={submit} disabled={saving} className="bg-brand hover:bg-brand-dark text-white">
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Send className="h-4 w-4 mr-1" />}
            Jadwalkan Broadcast
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ============= QUICK BROADCAST FORM (1 produk ke semua platform SEKARANG) =============
function QuickBroadcastForm({ products, onClose, onSent }: { products: any[]; onClose: () => void; onSent: () => void }) {
  const [productId, setProductId] = useState(products[0]?.id || '')
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<any>(null)

  const submit = async () => {
    if (!productId) return toast.error('Pilih produk dulu')
    setSending(true)
    setResult(null)
    try {
      const res = await fetch('/api/broadcast/quick', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId }),
      })
      const data = await res.json()
      setResult(data)
      if (data.ok) {
        toast.success(data.message)
        onSent()
      } else {
        toast.error(data.message)
      }
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>🚀 Quick Broadcast — Kirim Sekarang</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-xs text-green-800">
            <strong>⚡ Quick Broadcast</strong> mengirim 1 produk ke <strong>SEMUA platform yang sudah dikonfigurasi</strong> secara langsung. Tidak perlu jadwal, langsung kirim!
          </div>
          <div>
            <Label className="text-xs">Produk *</Label>
            <Select value={productId} onValueChange={setProductId}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Pilih produk..." /></SelectTrigger>
              <SelectContent>
                {products.map(p => (
                  <SelectItem key={p.id} value={p.id}>{p.name} — {formatIDR(p.price)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {result && (
            <div className="bg-gray-50 rounded-lg p-3 space-y-1">
              <div className="text-xs font-semibold text-gray-700">Hasil Pengiriman:</div>
              {result.results?.map((r: any, i: number) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <span className="capitalize">{r.platform}</span>
                  <span className={r.ok ? 'text-green-600 font-semibold' : 'text-red-600'}>
                    {r.ok ? '✓ Terkirim' : `✕ ${r.message}`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Tutup</Button>
          <Button onClick={submit} disabled={sending || !productId} className="bg-green-600 hover:bg-green-700 text-white">
            {sending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Send className="h-4 w-4 mr-1" />}
            Kirim ke Semua Platform
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ============= AUTO-PILOT BROADCAST FORM =============
function AutoPilotForm({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [days, setDays] = useState('7')
  const [platforms, setPlatforms] = useState<string[]>(['telegram', 'whatsapp', 'facebook'])
  const [creating, setCreating] = useState(false)
  const [result, setResult] = useState<any>(null)

  const togglePlatform = (p: string) => {
    setPlatforms(prev => prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p])
  }

  const submit = async () => {
    setCreating(true)
    setResult(null)
    try {
      const res = await fetch('/api/broadcast/autopilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ days: parseInt(days), platforms }),
      })
      const data = await res.json()
      setResult(data)
      if (data.ok) {
        toast.success(data.message)
        onCreated()
      } else {
        toast.error(data.message)
      }
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setCreating(false)
    }
  }

  const cancelAll = async () => {
    if (!confirm('Batalkan SEMUA broadcast yang pending?')) return
    const res = await fetch('/api/broadcast/autopilot', { method: 'DELETE' })
    const data = await res.json()
    toast.success(data.message)
    onCreated()
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>🤖 Auto-Pilot Broadcast Scheduler</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 text-xs text-purple-800">
            <strong>🤖 Auto-Pilot</strong> akan otomatis menjadwalkan broadcast produk ke <strong>golden time</strong> setiap hari ke platform yang dipilih. Sistem akan pick produk terlaris secara bergantian agar tidak monoton.
          </div>

          <div>
            <Label className="text-xs">Jadwal untuk berapa hari ke depan?</Label>
            <Select value={days} onValueChange={setDays}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="3">3 hari (9-12 broadcast)</SelectItem>
                <SelectItem value="7">7 hari (21-28 broadcast) — RECOMMENDED</SelectItem>
                <SelectItem value="14">14 hari (42-56 broadcast)</SelectItem>
                <SelectItem value="30">30 hari (90-120 broadcast)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs">Platform Target</Label>
            <div className="grid grid-cols-2 gap-2 mt-1">
              {[
                { id: 'telegram', label: 'Telegram', color: 'sky' },
                { id: 'whatsapp', label: 'WhatsApp', color: 'green' },
                { id: 'facebook', label: 'Facebook', color: 'blue' },
                { id: 'instagram', label: 'Instagram', color: 'purple' },
              ].map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => togglePlatform(p.id)}
                  className={`p-2 rounded-lg border-2 text-xs font-semibold transition-all ${
                    platforms.includes(p.id) ? `border-${p.color}-500 bg-${p.color}-50 text-${p.color}-700` : 'border-gray-200 text-gray-500'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-gray-500 mt-1">
              Hanya platform yang sudah dikonfigurasi yang akan menerima broadcast.
            </p>
          </div>

          {result && result.ok && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-xs text-green-800">
              ✅ {result.message}
              <div className="mt-1 text-[10px] text-green-600">
                {result.scheduled?.length} broadcast terjadwal — lihat detail di tabel utama
              </div>
            </div>
          )}
          {result && !result.ok && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-800">
              ⚠️ {result.message}
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={cancelAll} className="text-red-600 border-red-200 hover:bg-red-50">
            <Trash2 className="h-3 w-3 mr-1" /> Batalkan Semua Pending
          </Button>
          <Button onClick={submit} disabled={creating || platforms.length === 0} className="bg-purple-600 hover:bg-purple-700 text-white">
            {creating ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Rocket className="h-4 w-4 mr-1" />}
            Aktifkan Auto-Pilot
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
