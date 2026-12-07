'use client'

import { useEffect, useState } from 'react'
import { Users, Calendar, CalendarDays, Globe } from 'lucide-react'

export function TrafficWidget() {
  const [stats, setStats] = useState({ today: 0, week: 0, month: 0, total: 0 })

  useEffect(() => {
    fetch('/api/traffic/public').then(r => r.json()).then(d => {
      if (d) setStats(d)
    }).catch(() => {})
    const t = setInterval(() => {
      fetch('/api/traffic/public').then(r => r.json()).then(d => {
        if (d) setStats(d)
      }).catch(() => {})
    }, 60000)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="container mx-auto px-4 py-3">
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl p-4 shadow-lg">
        <div className="flex items-center gap-2 mb-3">
          <div className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-300 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-400"></span>
          </div>
          <h3 className="font-bold text-sm flex items-center gap-1">
            <Users className="h-4 w-4" /> Live Traffic
          </h3>
        </div>
        <div className="grid grid-cols-4 gap-2 text-center">
          <div className="bg-white/10 rounded-lg p-2">
            <Calendar className="h-4 w-4 mx-auto mb-1 opacity-80" />
            <div className="text-xl font-bold">{stats.today}</div>
            <div className="text-[9px] opacity-80">Hari Ini</div>
          </div>
          <div className="bg-white/10 rounded-lg p-2">
            <CalendarDays className="h-4 w-4 mx-auto mb-1 opacity-80" />
            <div className="text-xl font-bold">{stats.week}</div>
            <div className="text-[9px] opacity-80">Minggu Ini</div>
          </div>
          <div className="bg-white/10 rounded-lg p-2">
            <CalendarDays className="h-4 w-4 mx-auto mb-1 opacity-80" />
            <div className="text-xl font-bold">{stats.month}</div>
            <div className="text-[9px] opacity-80">Bulan Ini</div>
          </div>
          <div className="bg-white/10 rounded-lg p-2">
            <Globe className="h-4 w-4 mx-auto mb-1 opacity-80" />
            <div className="text-xl font-bold">{stats.total}</div>
            <div className="text-[9px] opacity-80">Total</div>
          </div>
        </div>
      </div>
    </div>
  )
}
