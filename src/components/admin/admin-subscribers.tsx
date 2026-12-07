'use client'

import { useEffect, useState } from 'react'
import { Mail, Trash2, Loader2, Download, Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { formatDateTime } from '@/lib/format'

export function AdminSubscribers() {
  const [subscribers, setSubscribers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    ;(async () => {
      const res = await fetch('/api/subscribers')
      const data = await res.json()
      if (mounted) {
        setSubscribers(data.subscribers || [])
        setLoading(false)
      }
    })()
    return () => { mounted = false }
  }, [])

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus subscriber ini?')) return
    await fetch(`/api/subscribers/${id}`, { method: 'DELETE' })
    setSubscribers(prev => prev.filter(s => s.id !== id))
    toast.success('Subscriber dihapus')
  }

  const toggleActive = async (sub: any) => {
    await fetch(`/api/subscribers/${sub.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !sub.isActive }),
    })
    setSubscribers(prev => prev.map(s => s.id === sub.id ? { ...s, isActive: !s.isActive } : s))
  }

  const exportCSV = () => {
    const headers = ['Email', 'Nama', 'Phone', 'Status', 'Tanggal Daftar']
    const rows = subscribers.map(s => [
      s.email,
      s.name || '',
      s.phone || '',
      s.isActive ? 'Aktif' : 'Nonaktif',
      formatDateTime(s.createdAt),
    ])
    const csv = [headers, ...rows].map(r => r.map(f => `"${String(f).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `subscribers-sgm-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const activeCount = subscribers.filter(s => s.isActive).length

  return (
    <div className="space-y-3">
      <div className="bg-white rounded-xl p-3 shadow-sm flex flex-wrap gap-2 items-center">
        <div className="text-sm font-semibold text-gray-700">
          📧 Total: {subscribers.length} subscriber ({activeCount} aktif)
        </div>
        <div className="flex-1" />
        <Button onClick={exportCSV} variant="outline" size="sm" className="h-9" disabled={subscribers.length === 0}>
          <Download className="h-4 w-4 mr-1" /> Export CSV (Excel)
        </Button>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto text-brand" /></div>
        ) : subscribers.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <Mail className="h-10 w-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">Belum ada subscriber</p>
            <p className="text-xs mt-1">Subscriber akan muncul di sini saat customer subscribe via footer website</p>
          </div>
        ) : (
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-600">
                <tr>
                  <th className="text-left p-3 font-medium">Email</th>
                  <th className="text-left p-3 font-medium hidden sm:table-cell">Nama</th>
                  <th className="text-left p-3 font-medium hidden md:table-cell">Phone</th>
                  <th className="text-center p-3 font-medium">Status</th>
                  <th className="text-left p-3 font-medium hidden lg:table-cell">Tanggal Daftar</th>
                  <th className="text-center p-3 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {subscribers.map(s => (
                  <tr key={s.id} className="border-t hover:bg-gray-50">
                    <td className="p-3 font-medium text-gray-900">{s.email}</td>
                    <td className="p-3 hidden sm:table-cell text-gray-600">{s.name || '—'}</td>
                    <td className="p-3 hidden md:table-cell text-gray-600">{s.phone || '—'}</td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => toggleActive(s)}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${s.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}
                      >
                        {s.isActive ? '✓ Aktif' : '○ Nonaktif'}
                      </button>
                    </td>
                    <td className="p-3 hidden lg:table-cell text-xs text-gray-500">{formatDateTime(s.createdAt)}</td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => handleDelete(s.id)}
                        className="h-7 w-7 rounded hover:bg-red-50 text-red-600 flex items-center justify-center mx-auto"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
