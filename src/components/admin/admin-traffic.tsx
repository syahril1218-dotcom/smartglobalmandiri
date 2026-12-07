'use client'

import { useEffect, useState } from 'react'
import {
  Activity, Users, Eye, TrendingUp, Smartphone, Monitor, Tablet,
  Globe, Clock, RefreshCw, MapPin
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { timeAgo } from '@/lib/format'

interface TrafficData {
  activeVisitors: number
  activePageViews: number
  todayUniqueVisitors: number
  todayPageViews: number
  recentEvents: Array<{
    id: string
    path: string
    device: string | null
    browser: string | null
    referrer: string | null
    time: string
  }>
  topPages: Array<{ path: string; count: number }>
  devices: Array<{ name: string; count: number }>
  browsers: Array<{ name: string; count: number }>
  referrers: Array<{ name: string; count: number }>
  timestamp: string
}

export function AdminTraffic() {
  const [data, setData] = useState<TrafficData | null>(null)
  const [loading, setLoading] = useState(true)
  const [autoRefresh, setAutoRefresh] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch('/api/traffic/feed')
        if (res.ok) {
          const d = await res.json()
          setData(d)
        }
      } finally {
        setLoading(false)
      }
    }
    fetchData()
    const interval = autoRefresh ? setInterval(fetchData, 5000) : null
    return () => { if (interval) clearInterval(interval) }
  }, [autoRefresh])

  if (loading || !data) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-xl shimmer" />
        ))}
      </div>
    )
  }

  const deviceIcon = (name: string) => {
    if (name === 'mobile') return <Smartphone className="h-3 w-3" />
    if (name === 'tablet') return <Tablet className="h-3 w-3" />
    return <Monitor className="h-3 w-3" />
  }

  return (
    <div className="space-y-3">
      {/* Top stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-gradient-to-br from-green-500 to-emerald-600 text-white rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <Users className="h-5 w-5 opacity-80" />
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
            </span>
          </div>
          <div className="text-3xl font-bold">{data.activeVisitors}</div>
          <div className="text-xs opacity-90 mt-1">Online Sekarang</div>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <Eye className="h-5 w-5 text-blue-500" />
          </div>
          <div className="text-3xl font-bold text-gray-900">{data.activePageViews}</div>
          <div className="text-xs text-gray-500 mt-1">Page Views (5 menit)</div>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <TrendingUp className="h-5 w-5 text-purple-500" />
          </div>
          <div className="text-3xl font-bold text-gray-900">{data.todayUniqueVisitors}</div>
          <div className="text-xs text-gray-500 mt-1">Visitor Unik Hari Ini</div>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <Activity className="h-5 w-5 text-orange-500" />
          </div>
          <div className="text-3xl font-bold text-gray-900">{data.todayPageViews}</div>
          <div className="text-xs text-gray-500 mt-1">Total Page Views Hari Ini</div>
        </div>
      </div>

      <div className="flex items-center justify-between bg-white rounded-xl p-2 px-3 shadow-sm">
        <div className="flex items-center gap-2 text-xs text-gray-600">
          <Clock className="h-3.5 w-3.5" />
          Update terakhir: {data.timestamp ? timeAgo(data.timestamp) : '—'}
        </div>
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input type="checkbox" checked={autoRefresh} onChange={(e) => setAutoRefresh(e.target.checked)} className="rounded" />
          Auto-refresh (5s)
          <RefreshCw className={cn('h-3 w-3', autoRefresh && 'animate-spin')} />
        </label>
      </div>

      <div className="grid lg:grid-cols-3 gap-3">
        {/* Live feed */}
        <div className="lg:col-span-2 bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <h3 className="font-bold text-sm text-gray-900 mb-3 flex items-center gap-2">
            <Activity className="h-4 w-4 text-brand" /> Live Activity Feed
          </h3>
          <div className="space-y-1.5 max-h-[400px] overflow-y-auto scrollbar-thin">
            {data.recentEvents.length === 0 ? (
              <div className="text-center py-8 text-xs text-gray-400">
                Belum ada aktivitas dalam 1 jam terakhir
              </div>
            ) : data.recentEvents.map(e => (
              <div key={e.id} className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 text-xs">
                <div className="h-7 w-7 rounded-full bg-brand/10 flex items-center justify-center flex-shrink-0">
                  {e.device && deviceIcon(e.device)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900 truncate">
                    {e.path === '/' ? 'Homepage' : e.path.length > 50 ? '...' + e.path.slice(-50) : e.path}
                  </div>
                  <div className="text-[10px] text-gray-500 flex items-center gap-2">
                    <span>{e.browser}</span>
                    {e.referrer && (
                      <>
                        <span>·</span>
                        <span className="truncate max-w-[100px]" title={e.referrer}>dari {e.referrer}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="text-[10px] text-gray-400 flex-shrink-0">{timeAgo(e.time)}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Side panels */}
        <div className="space-y-3">
          {/* Top pages */}
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <h3 className="font-bold text-sm text-gray-900 mb-3 flex items-center gap-2">
              <Eye className="h-4 w-4 text-brand" /> Halaman Terpopuler
            </h3>
            <div className="space-y-2">
              {data.topPages.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-4">Belum ada data</p>
              ) : data.topPages.slice(0, 5).map((p, i) => (
                <div key={i} className="flex items-center gap-2 text-xs">
                  <span className="bg-brand/10 text-brand text-[10px] font-bold px-1.5 py-0.5 rounded w-5 text-center">{i + 1}</span>
                  <span className="flex-1 truncate text-gray-700">{p.path === '/' ? 'Homepage' : p.path}</span>
                  <span className="font-bold text-gray-900">{p.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Devices */}
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <h3 className="font-bold text-sm text-gray-900 mb-3 flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-brand" /> Device Breakdown
            </h3>
            <div className="space-y-2">
              {data.devices.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-4">Belum ada data</p>
              ) : data.devices.map(d => {
                const total = data.devices.reduce((s, x) => s + x.count, 0) || 1
                const pct = (d.count / total) * 100
                return (
                  <div key={d.name}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="capitalize flex items-center gap-1">{deviceIcon(d.name)} {d.name || 'unknown'}</span>
                      <span className="font-bold">{d.count} ({Math.round(pct)}%)</span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded overflow-hidden">
                      <div className="h-full bg-gradient-brand rounded" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Browsers */}
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <h3 className="font-bold text-sm text-gray-900 mb-3 flex items-center gap-2">
              <Globe className="h-4 w-4 text-brand" /> Browser
            </h3>
            <div className="space-y-2">
              {data.browsers.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-4">Belum ada data</p>
              ) : data.browsers.map(b => (
                <div key={b.name} className="flex justify-between text-xs">
                  <span className="text-gray-700">{b.name || 'unknown'}</span>
                  <span className="font-bold">{b.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Referrers */}
          {data.referrers.length > 0 && (
            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
              <h3 className="font-bold text-sm text-gray-900 mb-3 flex items-center gap-2">
                <MapPin className="h-4 w-4 text-brand" /> Sumber Trafik
              </h3>
              <div className="space-y-2">
                {data.referrers.slice(0, 5).map((r, i) => (
                  <div key={i} className="flex justify-between text-xs">
                    <span className="text-gray-700 truncate max-w-[150px]" title={r.name || ''}>{r.name || 'direct'}</span>
                    <span className="font-bold">{r.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
