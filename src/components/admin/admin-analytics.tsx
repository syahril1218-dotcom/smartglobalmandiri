'use client'

import { useEffect, useState } from 'react'
import {
  BarChart3, TrendingUp, Users, Send, CheckCircle2, XCircle, Clock,
  Loader2, Activity, Target, ArrowUpRight, ArrowDownRight
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatIDR, formatNumber, timeAgo } from '@/lib/format'

interface AnalyticsData {
  broadcastStats: Array<{
    platform: string
    sent: number
    failed: number
    pending: number
    total: number
    successRate: number
  }>
  dailyTraffic: Array<{ date: string; visitors: number; pageViews: number }>
  topProducts: any[]
  customerGrowth: Array<{ date: string; newCustomers: number }>
  customerStatus: Array<{ status: string; count: number }>
  customerSource: Array<{ source: string; count: number }>
  recentBroadcasts: any[]
  funnel: {
    visitors: number
    customers: number
    handled: number
    conversionRate: string
    closeRate: string
  }
}

export function AdminAnalytics() {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/analytics').then(r => r.json()).then(d => {
      setData(d)
      setLoading(false)
    })
  }, [])

  if (loading || !data) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-28 rounded-xl shimmer" />
        ))}
      </div>
    )
  }

  const maxTraffic = Math.max(...data.dailyTraffic.map(d => d.pageViews), 1)
  const maxCustomers = Math.max(...data.customerGrowth.map(d => d.newCustomers), 1)

  return (
    <div className="space-y-3">
      {/* Conversion Funnel */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <h3 className="font-bold text-sm text-gray-900 mb-3 flex items-center gap-2">
          <Target className="h-4 w-4 text-brand" /> Conversion Funnel (30 hari)
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <FunnelCard label="Visitor" value={data.funnel.visitors} color="bg-blue-500" icon={Users} />
          <FunnelCard label="Customer" value={data.funnel.customers} color="bg-purple-500" icon={Target} />
          <FunnelCard label="Handled" value={data.funnel.handled} color="bg-green-500" icon={CheckCircle2} />
          <FunnelCard label="Conversion Rate" value={data.funnel.conversionRate} color="bg-orange-500" icon={TrendingUp} text />
        </div>
      </div>

      {/* Broadcast Performance */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <h3 className="font-bold text-sm text-gray-900 mb-3 flex items-center gap-2">
          <Send className="h-4 w-4 text-brand" /> Performa Broadcast per Platform
        </h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {data.broadcastStats.length === 0 ? (
            <div className="col-span-full text-center py-6 text-xs text-gray-400">
              Belum ada broadcast. Buat di menu Broadcast →
            </div>
          ) : data.broadcastStats.map(s => (
            <div key={s.platform} className="bg-gray-50 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-xs capitalize">{s.platform}</span>
                <span className={cn(
                  'text-[10px] font-bold px-1.5 py-0.5 rounded',
                  s.successRate >= 80 ? 'bg-green-100 text-green-700' :
                  s.successRate >= 50 ? 'bg-yellow-100 text-yellow-700' :
                  'bg-red-100 text-red-700'
                )}>
                  {s.successRate}%
                </span>
              </div>
              <div className="text-2xl font-bold text-gray-900">{s.total}</div>
              <div className="text-[10px] text-gray-500 mt-1">total broadcast</div>
              <div className="flex gap-2 mt-2 text-[10px]">
                <span className="text-green-600">✓ {s.sent}</span>
                <span className="text-red-600">✕ {s.failed}</span>
                <span className="text-yellow-600">⏳ {s.pending}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Traffic + Customer Growth Charts */}
      <div className="grid lg:grid-cols-2 gap-3">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <h3 className="font-bold text-sm text-gray-900 mb-3 flex items-center gap-2">
            <Activity className="h-4 w-4 text-brand" /> Trafik 7 Hari Terakhir
          </h3>
          <div className="space-y-2">
            {data.dailyTraffic.map(d => (
              <div key={d.date} className="flex items-center gap-2 text-xs">
                <span className="text-gray-500 w-20">{new Date(d.date).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric' })}</span>
                <div className="flex-1 h-5 bg-gray-100 rounded overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded flex items-center justify-end px-1"
                    style={{ width: `${(d.pageViews / maxTraffic) * 100}%` }}
                  >
                    <span className="text-[9px] text-white font-bold">{d.pageViews}</span>
                  </div>
                </div>
                <span className="text-gray-500 w-12 text-right">{d.visitors} visit</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <h3 className="font-bold text-sm text-gray-900 mb-3 flex items-center gap-2">
            <Users className="h-4 w-4 text-brand" /> Customer Growth (30 hari)
          </h3>
          <div className="space-y-1.5">
            {data.customerGrowth.slice(-14).map(d => (
              <div key={d.date} className="flex items-center gap-2 text-xs">
                <span className="text-gray-500 w-20">{new Date(d.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span>
                <div className="flex-1 h-4 bg-gray-100 rounded overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-green-500 to-emerald-500 rounded"
                    style={{ width: `${(d.newCustomers / maxCustomers) * 100}%` }}
                  />
                </div>
                <span className="text-gray-500 w-6 text-right">{d.newCustomers}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top Products + Customer Status */}
      <div className="grid lg:grid-cols-2 gap-3">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <h3 className="font-bold text-sm text-gray-900 mb-3 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-brand" /> Top 10 Produk Terlaris
          </h3>
          <div className="space-y-2">
            {data.topProducts.map((p, i) => (
              <div key={p.id} className="flex items-center gap-2 p-2 rounded hover:bg-gray-50">
                <div className={cn(
                  'h-6 w-6 rounded-full text-xs font-bold flex items-center justify-center flex-shrink-0',
                  i === 0 ? 'bg-yellow-400 text-yellow-900' :
                  i === 1 ? 'bg-gray-300 text-gray-800' :
                  i === 2 ? 'bg-orange-400 text-orange-900' :
                  'bg-brand/10 text-brand'
                )}>
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium text-gray-900 truncate">{p.name}</div>
                  <div className="text-[10px] text-gray-500">{p.category?.name} · ⭐ {p.rating}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold text-brand">{formatIDR(p.price)}</div>
                  <div className="text-[10px] text-gray-500">{p.soldCount} terjual</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <h3 className="font-bold text-sm text-gray-900 mb-3 flex items-center gap-2">
              <Users className="h-4 w-4 text-brand" /> Status Customer
            </h3>
            <div className="space-y-2">
              {data.customerStatus.map(s => {
                const total = data.customerStatus.reduce((sum, x) => sum + x.count, 0) || 1
                const pct = (s.count / total) * 100
                const color = s.status === 'new' ? 'yellow' : s.status === 'contacted' ? 'blue' : s.status === 'handled' ? 'green' : 'gray'
                return (
                  <div key={s.status}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="capitalize">{s.status}</span>
                      <span className="font-bold">{s.count} ({Math.round(pct)}%)</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded overflow-hidden">
                      <div className={cn('h-full rounded', `bg-${color}-500`)} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )
              })}
              {data.customerStatus.length === 0 && (
                <p className="text-xs text-gray-400 text-center py-3">Belum ada customer</p>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <h3 className="font-bold text-sm text-gray-900 mb-3 flex items-center gap-2">
              <Activity className="h-4 w-4 text-brand" /> Sumber Customer
            </h3>
            <div className="space-y-2">
              {data.customerSource.map(s => (
                <div key={s.source} className="flex justify-between text-xs">
                  <span className="capitalize text-gray-700">{s.source}</span>
                  <span className="font-bold">{s.count}</span>
                </div>
              ))}
              {data.customerSource.length === 0 && (
                <p className="text-xs text-gray-400 text-center py-3">Belum ada data</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Broadcasts */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <h3 className="font-bold text-sm text-gray-900 mb-3 flex items-center gap-2">
          <Send className="h-4 w-4 text-brand" /> Broadcast Terbaru
        </h3>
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
              {data.recentBroadcasts.length === 0 ? (
                <tr><td colSpan={4} className="py-4 text-center text-gray-400">Belum ada broadcast</td></tr>
              ) : data.recentBroadcasts.map(b => (
                <tr key={b.id} className="border-b last:border-0">
                  <td className="py-2 truncate max-w-[200px]">{b.productName || '—'}</td>
                  <td className="py-2 capitalize">{b.platform}</td>
                  <td className="py-2 text-gray-500">{timeAgo(b.scheduledAt)}</td>
                  <td className="py-2">
                    <span className={cn(
                      'px-1.5 py-0.5 rounded text-[10px] font-semibold',
                      b.status === 'sent' ? 'bg-green-100 text-green-700' :
                      b.status === 'failed' ? 'bg-red-100 text-red-700' :
                      'bg-yellow-100 text-yellow-700'
                    )}>
                      {b.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function FunnelCard({ label, value, color, icon: Icon, text }: any) {
  return (
    <div className="bg-gray-50 rounded-lg p-3">
      <div className="flex items-center justify-between mb-2">
        <div className={cn('h-7 w-7 rounded-lg flex items-center justify-center text-white', color)}>
          <Icon className="h-3.5 w-3.5" />
        </div>
      </div>
      <div className={cn('font-bold', text ? 'text-lg' : 'text-2xl')}>{value}</div>
      <div className="text-[10px] text-gray-500 mt-0.5">{label}</div>
    </div>
  )
}
