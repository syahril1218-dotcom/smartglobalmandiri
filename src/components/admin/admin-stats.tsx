'use client'

import { useEffect, useState } from 'react'
import { Package, TrendingUp, Megaphone, MessageSquare, DollarSign, Clock, CheckCircle2, AlertCircle, Send, ArrowUpRight } from 'lucide-react'
import { formatIDR, formatNumber, timeAgo } from '@/lib/format'

interface Stats {
  counts: {
    totalProducts: number
    activeProducts: number
    totalCategories: number
    featuredProducts: number
    pendingBroadcasts: number
    sentBroadcasts: number
    failedBroadcasts: number
    activeChats: number
    escalatedChats: number
    totalSold: number
  }
  recentBroadcasts: any[]
  topProducts: any[]
  categoryCounts: Array<{ name: string; count: number }>
}

export function AdminStats() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch('/api/stats')
        const data = await res.json()
        setStats(data)
      } finally {
        setLoading(false)
      }
    }
    fetchStats()
    const t = setInterval(fetchStats, 30000)
    return () => clearInterval(t)
  }, [])

  if (loading || !stats) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-28 rounded-xl shimmer" />
        ))}
      </div>
    )
  }

  const c = stats.counts
  const cards = [
    { label: 'Total Produk', value: c.totalProducts, sub: `${c.activeProducts} aktif`, icon: Package, color: 'bg-blue-500' },
    { label: 'Kategori', value: c.totalCategories, sub: `${c.featuredProducts} unggulan`, icon: TrendingUp, color: 'bg-purple-500' },
    { label: 'Broadcast Terkirim', value: c.sentBroadcasts, sub: `${c.pendingBroadcasts} antrian`, icon: Send, color: 'bg-green-500' },
    { label: 'Chat Aktif', value: c.activeChats, sub: `${c.escalatedChats} butuh CS`, icon: MessageSquare, color: 'bg-orange-500' },
    { label: 'Total Terjual', value: formatNumber(c.totalSold), sub: 'unit', icon: CheckCircle2, color: 'bg-emerald-500' },
    { label: 'Broadcast Gagal', value: c.failedBroadcasts, sub: 'perlu cek API', icon: AlertCircle, color: 'bg-red-500' },
  ]

  return (
    <div className="space-y-4">
      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        {cards.map((card, i) => (
          <div key={i} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-start justify-between mb-2">
              <div className={`h-9 w-9 rounded-lg ${card.color} flex items-center justify-center text-white`}>
                <card.icon className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900">{card.value}</div>
            <div className="text-xs text-gray-500 mt-0.5">{card.label}</div>
            <div className="text-[10px] text-gray-400 mt-1">{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Top products + Category chart */}
      <div className="grid lg:grid-cols-2 gap-4">
        {/* Top products */}
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-sm text-gray-900 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-brand" /> Produk Terlaris
            </h3>
            <span className="text-xs text-gray-400">Top 5</span>
          </div>
          <div className="space-y-2">
            {stats.topProducts.map((p, i) => (
              <div key={p.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50">
                <div className="h-6 w-6 rounded-full bg-brand/10 text-brand text-xs font-bold flex items-center justify-center flex-shrink-0">
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium text-gray-900 truncate">{p.name}</div>
                  <div className="text-[10px] text-gray-500">
                    {formatIDR(p.price)} · Terjual {p.soldCount}
                  </div>
                </div>
                <ArrowUpRight className="h-3 w-3 text-green-500" />
              </div>
            ))}
          </div>
        </div>

        {/* Category distribution */}
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-sm text-gray-900 flex items-center gap-2">
              <Package className="h-4 w-4 text-brand" /> Distribusi Kategori
            </h3>
            <span className="text-xs text-gray-400">Top 10</span>
          </div>
          <div className="space-y-2">
            {stats.categoryCounts.map((c, i) => {
              const max = Math.max(...stats.categoryCounts.map(x => x.count), 1)
              const pct = (c.count / max) * 100
              return (
                <div key={i} className="flex items-center gap-2">
                  <div className="text-[11px] text-gray-700 w-28 truncate">{c.name}</div>
                  <div className="flex-1 h-5 bg-gray-100 rounded overflow-hidden">
                    <div
                      className="h-full bg-gradient-brand rounded flex items-center justify-end px-1"
                      style={{ width: `${pct}%` }}
                    >
                      <span className="text-[9px] text-white font-bold">{c.count}</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Recent broadcasts */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-sm text-gray-900 flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-brand" /> Broadcast Terbaru
          </h3>
        </div>
        {stats.recentBroadcasts.length === 0 ? (
          <div className="text-center py-6 text-xs text-gray-400">
            Belum ada broadcast. Buat dari menu Broadcast →
          </div>
        ) : (
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="pb-2 font-medium">Produk</th>
                  <th className="pb-2 font-medium">Platform</th>
                  <th className="pb-2 font-medium">Jadwal</th>
                  <th className="pb-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentBroadcasts.map(b => (
                  <tr key={b.id} className="border-b last:border-0">
                    <td className="py-2 pr-2 truncate max-w-[200px]">{b.product?.name || '—'}</td>
                    <td className="py-2 pr-2 capitalize">{b.platform}</td>
                    <td className="py-2 pr-2 text-gray-500">{timeAgo(b.scheduledAt)}</td>
                    <td className="py-2">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                        b.status === 'sent' ? 'bg-green-100 text-green-700' :
                        b.status === 'failed' ? 'bg-red-100 text-red-700' :
                        b.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {b.status}
                      </span>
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
