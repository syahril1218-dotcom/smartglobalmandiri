'use client'

import { useEffect, useState } from 'react'
import { Trash2, Loader2, TrendingUp, Search, ExternalLink, RefreshCw, Lightbulb, CheckCircle2, AlertCircle, XCircle, Copy, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { formatDateTime } from '@/lib/format'

export function AdminRankTracker() {
  const [ranks, setRanks] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [autoLoading, setAutoLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [showAdvice, setShowAdvice] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [autoDetectLoading, setAutoDetectLoading] = useState(false)
  const [autoDetectProgress, setAutoDetectProgress] = useState<{ current: number; total: number; currentKeyword: string } | null>(null)

  // Copy text ke clipboard dengan feedback visual
  const copyToClipboard = async (text: string, id: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text)
      const key = `${id}-${field}`
      setCopiedId(key)
      toast.success(`📋 ${field === 'keyword' ? 'Keyword' : 'URL'} disalin!`)
      setTimeout(() => setCopiedId(null), 1500)
    } catch (err) {
      // Fallback untuk browser lama
      const textarea = document.createElement('textarea')
      textarea.value = text
      document.body.appendChild(textarea)
      textarea.select()
      try {
        document.execCommand('copy')
        toast.success(`📋 ${field === 'keyword' ? 'Keyword' : 'URL'} disalin!`)
      } catch {
        toast.error('Gagal menyalin')
      }
      document.body.removeChild(textarea)
    }
  }

  useEffect(() => {
    let mounted = true
    Promise.all([
      fetch('/api/rank-tracker').then(r => r.json()),
      fetch('/api/products?limit=200').then(r => r.json()),
    ]).then(([rankData, prodData]) => {
      if (mounted) {
        setRanks(rankData.ranks || [])
        setProducts(prodData.products || [])
        setLoading(false)
      }
    }).catch(() => { if (mounted) setLoading(false) })
    return () => { mounted = false }
  }, [])

  // Auto-generate keyword dari nama produk
  const generateKeyword = (name: string, category?: string) => {
    const cat = category || ''
    // Pattern: "jual [nama produk pendek] [kategori] bekasi"
    const shortName = name.split(' ').slice(0, 4).join(' ').toLowerCase()
    return `jual ${shortName} ${cat.toLowerCase()}`.trim()
  }

  // Auto-populate semua produk ke rank tracker + auto-detect rank
  const autoPopulate = async () => {
    setAutoLoading(true)
    let added = 0
    let skipped = 0
    const newRankIds: string[] = []
    for (const p of products) {
      const keyword = generateKeyword(p.name, p.category?.name)
      const url = `https://smartglobalmandiri.com/produk/${p.slug}`
      // Cek apakah sudah ada
      const exists = ranks.some(r => r.url === url)
      if (exists) { skipped++; continue }
      try {
        const res = await fetch('/api/rank-tracker', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ keyword, url }),
        })
        const data = await res.json()
        if (data.id) newRankIds.push(data.id)
        added++
      } catch {}
    }
    // Refresh list
    const res = await fetch('/api/rank-tracker')
    const data = await res.json()
    setRanks(data.ranks || [])
    setAutoLoading(false)
    toast.success(`✅ ${added} produk ditambahkan ke Rank Tracker! (${skipped} sudah ada)`)

    // Auto-detect rank untuk produk baru (atau semua jika tidak ada yang baru)
    if (added > 0 || skipped > 0) {
      toast.info('🔍 Auto-detect rank dimulai... Mohon tunggu, scrape Google untuk setiap keyword.')
      await autoDetectRanks()
    }
  }

  // Auto-detect rank dengan scrape Google + DuckDuckGo
  const autoDetectRanks = async () => {
    if (autoDetectLoading) return
    setAutoDetectLoading(true)
    setAutoDetectProgress({ current: 0, total: ranks.length, currentKeyword: 'Memulai...' })

    try {
      const res = await fetch('/api/rank-tracker/auto-detect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'all' }),
      })

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.error || `HTTP ${res.status}`)
      }

      const data = await res.json()
      const stats = data.stats || { total: 0, found: 0, notFound: 0, errors: 0 }

      // Refresh list dengan rank terbaru
      const refreshRes = await fetch('/api/rank-tracker')
      const refreshData = await refreshRes.json()
      setRanks(refreshData.ranks || [])

      setAutoDetectProgress(null)
      setAutoDetectLoading(false)

      if (stats.found > 0) {
        toast.success(
          `🎉 Auto-detect selesai! ${stats.found} keyword ranked ditemukan, ${stats.notFound} belum ranked, ${stats.errors} error dari total ${stats.total} keyword.`
        )
      } else if (stats.notFound > 0) {
        toast.warning(
          `⚠️ Auto-detect selesai. ${stats.notFound} keyword dicek tapi belum ada yang ranked. ${stats.errors} error. Coba lagi nanti atau cek manual.`
        )
      } else {
        toast.error(
          `❌ Auto-detect gagal untuk semua keyword (${stats.errors} error). Google mungkin memblokir scraping. Coba lagi nanti atau cek manual via tombol "Cek Google".`
        )
      }
    } catch (e: any) {
      setAutoDetectLoading(false)
      setAutoDetectProgress(null)
      toast.error(`❌ Gagal auto-detect: ${e.message}`)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus keyword ini?')) return
    await fetch(`/api/rank-tracker/${id}`, { method: 'DELETE' })
    setRanks(prev => prev.filter(r => r.id !== id))
    toast.success('Keyword dihapus')
  }

  const updateRank = async (id: string, rank: number | null) => {
    await fetch(`/api/rank-tracker/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rank, lastChecked: new Date() }),
    })
    setRanks(prev => prev.map(r => r.id === id ? { ...r, rank, lastChecked: new Date() } : r))
  }

  // Buka Google search dengan keyword
  const checkOnGoogle = (keyword: string) => {
    window.open(`https://www.google.com/search?q=${encodeURIComponent(keyword)}`, '_blank', 'noopener')
  }

  // Advice dinamis per ranking
  const getAdvice = (rank: number | null) => {
    if (rank === null) {
      return {
        title: 'URL Belum Terperingkat di Google',
        color: 'red',
        icon: XCircle,
        tips: [
          '🔍 Cari keyword ini di Google — apakah URL Anda muncul?',
          '📋 Kalau tidak muncul: Buka GSC → Inspeksi URL → Minta Pengindeksan',
          '📰 Buat artikel SEO dengan keyword ini (admin → Artikel → Generate AI)',
          '🔗 Share link produk ke Facebook/WhatsApp group',
          '⚡ Klik Force Inspect All di admin → Settings',
          '⏳ Tunggu 3-7 hari setelah request indexing',
        ],
      }
    }
    if (rank <= 3) {
      return {
        title: '🏆 Excellent! Page One Top 3!',
        color: 'green',
        icon: CheckCircle2,
        tips: [
          '✅ Pertahankan ranking dengan update konten rutin',
          '📰 Buat artikel baru yang link ke produk ini (internal linking)',
          '🔗 Terus share ke social media untuk backlink',
          '💡 Target keyword turunan (long-tail) untuk doubling traffic',
        ],
      }
    }
    if (rank <= 10) {
      return {
        title: '✅ Page One! (Posisi 4-10)',
        color: 'green',
        icon: CheckCircle2,
        tips: [
          '📈 Untuk naik ke top 3: perbanyak konten terkait keyword',
          '📰 Buat 2-3 artikel SEO yang link ke produk ini',
          '🔗 Share link produk ke grup WhatsApp/Facebook',
          '🔄 Update deskripsi produk dengan keyword yang lebih relevan',
          '⚡ Force Inspect All setiap 3 hari',
        ],
      }
    }
    if (rank <= 20) {
      return {
        title: '⚠️ Page Two (Posisi 11-20)',
        color: 'yellow',
        icon: AlertCircle,
        tips: [
          '🔥 Hampir sampai page one! Butuh push lebih:',
          '📰 Buat artikel SEO dengan keyword ini (prioritas!)',
          '🔗 Share link ke social media + marketplace',
          '🔄 Update SEO title & description produk',
          '⚡ Force Inspect All + GSC Request Indexing',
          '💬 Bikin konten video di YouTube → link ke produk',
        ],
      }
    }
    if (rank <= 30) {
      return {
        title: '🔶 Page Three (Posisi 21-30)',
        color: 'orange',
        icon: AlertCircle,
        tips: [
          '⚠️ Perlu strategi agresif untuk naik:',
          '📰 Buat 3-5 artikel SEO dengan variasi keyword',
          '🔗 Backlink dari Tokopedia/Shopee (buka toko → link ke website)',
          '🔄 Update konten produk: tambah spesifikasi detail, keyword',
          '⚡ Force Inspect All + GSC Request Indexing setiap 3 hari',
          '💬 Aktif di forum/grup yang relevan → share link',
        ],
      }
    }
    return {
      title: '🔴 Page 4+ atau Sulit Ditemukan',
      color: 'red',
      icon: XCircle,
      tips: [
        '🚨 Perlu strategi major:',
        '📰 Buat 5+ artikel SEO dengan keyword ini',
        '🔗 Backlink dari marketplace + social media + forum',
        '🔄 Rewrite deskripsi produk — tambah keyword natural',
        '⚡ Force Inspect All + GSC Request Indexing',
        '💬 Bikin video YouTube review produk → link ke website',
        '🤝 Kerjasama dengan blog/influencer → backlink',
        '⏳ Sabar — butuh 1-3 bulan untuk naik dari page 4+',
      ],
    }
  }

  const filtered = ranks.filter(r =>
    r.keyword.toLowerCase().includes(search.toLowerCase()) ||
    r.url.toLowerCase().includes(search.toLowerCase())
  )

  // Hitung halaman dari rank (1-10 = P1, 11-20 = P2, dst)
  const getPageFromRank = (rank: number | null): number | null => {
    if (!rank) return null
    return Math.ceil(rank / 10)
  }

  const pageOneCount = ranks.filter(r => r.rank && r.rank <= 10).length
  const pageTwoCount = ranks.filter(r => r.rank && r.rank > 10 && r.rank <= 20).length
  const pageThreeCount = ranks.filter(r => r.rank && r.rank > 20 && r.rank <= 30).length
  const pageFourPlusCount = ranks.filter(r => r.rank && r.rank > 30).length
  const notRankedCount = ranks.filter(r => !r.rank).length

  // Update rank via Page input (auto-calc: page 4 = rank 31 = top of page 4)
  const updateRankByPage = async (id: string, page: number | null) => {
    if (page === null) {
      await updateRank(id, null)
      return
    }
    // rank = (page - 1) * 10 + 1 → top of that page
    const rank = (page - 1) * 10 + 1
    await updateRank(id, rank)
  }

  return (
    <div className="space-y-3">
      {/* Quick SEO Strategy Panel */}
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-xl p-4 shadow-lg">
        <h3 className="font-bold text-sm mb-2 flex items-center gap-2">
          🚀 Strategi Cepat Page One Google (1-7 Hari)
        </h3>
        <div className="grid sm:grid-cols-2 gap-2 text-xs">
          <div className="bg-white/10 rounded-lg p-2">
            <div className="font-bold mb-1">⚡ Hari 1-2: Index Speed</div>
            <button
              onClick={() => window.open('https://search.google.com/search-console', '_blank')}
              className="text-[10px] bg-white/20 hover:bg-white/30 px-2 py-1 rounded inline-flex items-center gap-1 mb-1"
            >
              🔗 Buka GSC → Minta Pengindeksan (10 URL)
            </button>
            <p className="text-[10px] opacity-90">Force Inspect All juga → submit ke Bing/Yandex</p>
          </div>
          <div className="bg-white/10 rounded-lg p-2">
            <div className="font-bold mb-1">📰 Hari 2-3: Artikel SEO</div>
            <button
              onClick={() => window.open('/?view=admin&key=4a35de7a16f6766e67043cde158a058d', '_blank')}
              className="text-[10px] bg-white/20 hover:bg-white/30 px-2 py-1 rounded inline-flex items-center gap-1 mb-1"
            >
              ✍️ Admin → Artikel → Generate AI (5 artikel)
            </button>
            <p className="text-[10px] opacity-90">Artikel = keyword baru diindex Google = backlink internal</p>
          </div>
          <div className="bg-white/10 rounded-lg p-2">
            <div className="font-bold mb-1">🔗 Hari 3-5: Backlink</div>
            <button
              onClick={() => window.open('https://www.tokopedia.com', '_blank')}
              className="text-[10px] bg-white/20 hover:bg-white/30 px-2 py-1 rounded mr-1"
            >Tokopedia</button>
            <button
              onClick={() => window.open('https://www.shopee.co.id', '_blank')}
              className="text-[10px] bg-white/20 hover:bg-white/30 px-2 py-1 rounded mr-1"
            >Shopee</button>
            <button
              onClick={() => window.open('https://www.facebook.com', '_blank')}
              className="text-[10px] bg-white/20 hover:bg-white/30 px-2 py-1 rounded"
            >Facebook</button>
            <p className="text-[10px] opacity-90 mt-1">Buka toko → link ke website SGM = backlink berkualitas</p>
          </div>
          <div className="bg-white/10 rounded-lg p-2">
            <div className="font-bold mb-1">💬 Hari 5-7: Social Signal</div>
            <button
              onClick={() => window.open('https://wa.me/?text=' + encodeURIComponent('Cek produk SGM Store: https://smartglobalmandiri.com'), '_blank')}
              className="text-[10px] bg-white/20 hover:bg-white/30 px-2 py-1 rounded mr-1"
            >Share WA</button>
            <button
              onClick={() => window.open('https://www.youtube.com', '_blank')}
              className="text-[10px] bg-white/20 hover:bg-white/30 px-2 py-1 rounded"
            >YouTube</button>
            <p className="text-[10px] opacity-90 mt-1">Share link ke grup WA + bikin video YouTube review</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-5 gap-2">
        <div className="bg-green-50 border border-green-200 rounded-lg p-2 text-center">
          <div className="text-xl font-bold text-green-600">{pageOneCount}</div>
          <div className="text-[9px] text-green-700">Page 1 (1-10)</div>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-2 text-center">
          <div className="text-xl font-bold text-yellow-600">{pageTwoCount}</div>
          <div className="text-[9px] text-yellow-700">Page 2 (11-20)</div>
        </div>
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-2 text-center">
          <div className="text-xl font-bold text-orange-600">{pageThreeCount}</div>
          <div className="text-[9px] text-orange-700">Page 3 (21-30)</div>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-lg p-2 text-center">
          <div className="text-xl font-bold text-red-500">{pageFourPlusCount}</div>
          <div className="text-[9px] text-red-600">Page 4+ (di atas 30)</div>
        </div>
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-2 text-center">
          <div className="text-xl font-bold text-gray-500">{notRankedCount}</div>
          <div className="text-[9px] text-gray-600">Belum Ranked</div>
        </div>
      </div>

      {/* Auto-populate + Auto-Detect Rank + search */}
      <div className="bg-white rounded-xl p-3 shadow-sm flex flex-wrap gap-2 items-center">
        <Button
          onClick={autoPopulate}
          disabled={autoLoading || autoDetectLoading}
          className="bg-blue-600 hover:bg-blue-700 text-white h-9"
          title="Tambah semua URL produk ke Rank Tracker + auto-detect rank dari Google"
        >
          {autoLoading ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <RefreshCw className="h-4 w-4 mr-1" />}
          {autoLoading ? 'Menambahkan...' : `📥 Auto-Detect Semua Produk (${products.length})`}
        </Button>
        <Button
          onClick={autoDetectRanks}
          disabled={autoDetectLoading || autoLoading || ranks.length === 0}
          className="bg-purple-600 hover:bg-purple-700 text-white h-9"
          title="Scrape Google + DuckDuckGo untuk cari posisi URL di hasil pencarian (max 30 keyword per batch, ~2s per keyword)"
        >
          {autoDetectLoading ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Search className="h-4 w-4 mr-1" />}
          {autoDetectLoading ? 'Scraping Google...' : '🔍 Auto-Detect Rank (Google)'}
        </Button>
        <div className="relative flex-1 min-w-[150px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari keyword..." className="pl-8 h-9" />
        </div>
        <span className="text-xs text-gray-500">{ranks.length} keywords tracked</span>
      </div>

      {/* Auto-Detect Progress Bar */}
      {autoDetectLoading && (
        <div className="bg-purple-50 border-2 border-purple-300 rounded-xl p-3 animate-pulse">
          <div className="flex items-center gap-2 text-purple-800 text-xs font-bold mb-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            🔍 Sedang scrape Google untuk cari posisi URL...
          </div>
          <div className="text-[11px] text-purple-700 space-y-1">
            <div>⏱️ Proses ini memakan waktu ~2 detik per keyword (delay anti-rate-limit)</div>
            <div>📊 Max 30 keyword per batch. Jika lebih, klik lagi setelah selesai.</div>
            <div>🛡️ Sistem coba Google dulu, fallback ke DuckDuckGo kalau diblok</div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto text-brand" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <TrendingUp className="h-10 w-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm font-medium">Belum ada keyword dipantau</p>
            <p className="text-xs mt-1 mb-3">Klik "Auto-Detect Semua Produk" untuk auto-tambah semua URL produk</p>
          </div>
        ) : (
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-600">
                <tr>
                  <th className="text-left p-3 font-medium">Keyword & URL</th>
                  <th className="text-center p-3 font-medium">Page</th>
                  <th className="text-center p-3 font-medium">Posisi</th>
                  <th className="text-center p-3 font-medium">Status</th>
                  <th className="text-center p-3 font-medium">Cek</th>
                  <th className="text-center p-3 font-medium">Advice</th>
                  <th className="text-center p-3 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(r => {
                  const advice = getAdvice(r.rank)
                  const page = getPageFromRank(r.rank)
                  return (
                    <tr key={r.id} className="border-t hover:bg-gray-50">
                      <td className="p-3 text-xs">
                        {/* Keyword row */}
                        <div className="flex items-center gap-1">
                          <span className="flex-1 font-medium text-gray-900 break-all">{r.keyword}</span>
                          <button
                            onClick={() => copyToClipboard(r.keyword, r.id, 'keyword')}
                            className="h-6 w-6 rounded hover:bg-blue-100 text-gray-500 hover:text-blue-600 flex items-center justify-center flex-shrink-0 transition-colors"
                            title="Salin keyword"
                          >
                            {copiedId === `${r.id}-keyword` ? (
                              <Check className="h-3 w-3 text-green-600" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                        {/* URL row — tampil di mobile juga */}
                        <div className="flex items-center gap-1 mt-1">
                          <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline text-[10px] truncate flex-1 inline-flex items-center gap-0.5 min-w-0">
                            <span className="truncate">{r.url.replace('https://smartglobalmandiri.com', '') || r.url.slice(-40)}</span>
                            <ExternalLink className="h-3 w-3 flex-shrink-0" />
                          </a>
                          <button
                            onClick={() => copyToClipboard(r.url, r.id, 'url')}
                            className="h-6 w-6 rounded hover:bg-blue-100 text-gray-500 hover:text-blue-600 flex items-center justify-center flex-shrink-0 transition-colors"
                            title="Salin URL lengkap"
                          >
                            {copiedId === `${r.id}-url` ? (
                              <Check className="h-3 w-3 text-green-600" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="p-3 text-center">
                        <input
                          type="number"
                          value={page || ''}
                          onChange={(e) => {
                            const val = e.target.value ? parseInt(e.target.value) : null
                            updateRankByPage(r.id, val)
                          }}
                          className="w-12 text-center border border-blue-300 bg-blue-50 rounded px-1 py-0.5 text-sm font-bold text-blue-700"
                          placeholder="—"
                          min="1"
                          max="10"
                          title="Input halaman Google (1-10). Contoh: 4 = Page 4 → otomatis Posisi 31"
                        />
                      </td>
                      <td className="p-3 text-center">
                        <input
                          type="number"
                          value={r.rank || ''}
                          onChange={(e) => {
                            const val = e.target.value ? parseInt(e.target.value) : null
                            updateRank(r.id, val)
                          }}
                          className="w-14 text-center border border-gray-300 rounded px-1 py-0.5 text-sm"
                          placeholder="—"
                          min="1"
                          max="100"
                          title="Posisi absolut (1-100). Contoh: 31 = Page 4 posisi 1"
                        />
                      </td>
                      <td className="p-3 text-center">
                        {r.rank === null ? (
                          <span className="bg-gray-100 text-gray-700 text-[9px] font-bold px-1.5 py-0.5 rounded">❌ Not Ranked</span>
                        ) : page === 1 ? (
                          <span className="bg-green-100 text-green-700 text-[9px] font-bold px-1.5 py-0.5 rounded">✓ P1</span>
                        ) : page === 2 ? (
                          <span className="bg-yellow-100 text-yellow-700 text-[9px] font-bold px-1.5 py-0.5 rounded">P2</span>
                        ) : page === 3 ? (
                          <span className="bg-orange-100 text-orange-700 text-[9px] font-bold px-1.5 py-0.5 rounded">P3</span>
                        ) : page === 4 ? (
                          <span className="bg-red-100 text-red-700 text-[9px] font-bold px-1.5 py-0.5 rounded">P4</span>
                        ) : page === 5 ? (
                          <span className="bg-red-100 text-red-700 text-[9px] font-bold px-1.5 py-0.5 rounded">P5</span>
                        ) : page === 6 ? (
                          <span className="bg-red-100 text-red-700 text-[9px] font-bold px-1.5 py-0.5 rounded">P6</span>
                        ) : page === 7 ? (
                          <span className="bg-red-100 text-red-700 text-[9px] font-bold px-1.5 py-0.5 rounded">P7</span>
                        ) : (
                          <span className="bg-gray-200 text-gray-700 text-[9px] font-bold px-1.5 py-0.5 rounded">P{page}+</span>
                        )}
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex flex-col sm:flex-row gap-1 items-center justify-center">
                          <button
                            onClick={() => checkOnGoogle(r.keyword)}
                            className="text-[10px] bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700 inline-flex items-center gap-1 justify-center whitespace-nowrap"
                            title="Cari keyword di Google"
                          >
                            🔍 Rank
                          </button>
                          <button
                            onClick={() => window.open(`https://www.google.com/search?q=site:smartglobalmandiri.com+${encodeURIComponent(r.keyword.split(' ').slice(1, 4).join(' '))}`, '_blank')}
                            className="text-[10px] bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700 inline-flex items-center justify-center whitespace-nowrap"
                            title="Cek apakah URL sudah diindex Google"
                          >
                            ✓ Indexed?
                          </button>
                        </div>
                      </td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => setShowAdvice(showAdvice === r.id ? null : r.id)}
                          className="text-[10px] bg-amber-100 text-amber-700 px-2 py-1 rounded hover:bg-amber-200 inline-flex items-center gap-1"
                          title="Lihat advice"
                        >
                          <Lightbulb className="h-3 w-3" /> Tips
                        </button>
                      </td>
                      <td className="p-3 text-center">
                        <button onClick={() => handleDelete(r.id)} className="h-7 w-7 rounded hover:bg-red-50 text-red-600 flex items-center justify-center mx-auto">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Advice Popup */}
      {showAdvice && (() => {
        const r = ranks.find(x => x.id === showAdvice)
        if (!r) return null
        const advice = getAdvice(r.rank)
        const colorMap: Record<string, string> = {
          green: 'border-green-300 bg-green-50',
          yellow: 'border-yellow-300 bg-yellow-50',
          orange: 'border-orange-300 bg-orange-50',
          red: 'border-red-300 bg-red-50',
        }
        return (
          <div className={`rounded-xl p-4 border-2 ${colorMap[advice.color]} animate-slide-up`}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <advice.icon className="h-5 w-5" /> {advice.title}
              </h3>
              <button onClick={() => setShowAdvice(null)} className="text-gray-400 hover:text-gray-600 text-sm">✕</button>
            </div>
            <div className="mb-3">
              <span className="text-xs text-gray-600">Keyword: </span>
              <span className="text-xs font-bold text-gray-900">{r.keyword}</span>
              <span className="text-xs text-gray-400 ml-2">| Rank: {r.rank || 'Not Ranked'}</span>
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-gray-700 mb-1">📋 Solusi & Action Plan:</p>
              {advice.tips.map((tip, i) => (
                <div key={i} className="text-xs text-gray-700 bg-white/60 rounded p-2">{tip}</div>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => checkOnGoogle(r.keyword)}
                className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded hover:bg-blue-700 inline-flex items-center gap-1"
              >
                🔍 Cek di Google sekarang
              </button>
              <button
                onClick={() => setShowAdvice(null)}
                className="text-xs bg-gray-200 text-gray-700 px-3 py-1.5 rounded hover:bg-gray-300"
              >
                Tutup
              </button>
            </div>
          </div>
        )
      })()}

      {/* Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-800 space-y-2">
        <div>
          📊 <strong>Cara pakai:</strong><br/>
          1. Klik <strong>"Auto-Detect Semua Produk"</strong> → semua URL produk otomatis ditambahkan<br/>
          2. Klik <strong>"🔍 Rank"</strong> → Google terbuka dengan keyword → cari URL Anda di hasil<br/>
          3. <strong>Input di kolom Page</strong> (1-10) → otomatis isi Posisi. Contoh: ketik 4 = Page 4 = Posisi 31<br/>
          4. Atau <strong>Input di kolom Posisi</strong> (1-100) untuk posisi absolut lebih akurat<br/>
          5. Klik <strong>"💡 Tips"</strong> → lihat advice & solusi dinamis untuk naik ranking<br/>
          6. Klik tombol <strong>📋 Copy</strong> di samping keyword/URL untuk salin ke clipboard<br/>
          7. Cek minimal 1x seminggu untuk pantau progress
        </div>
        <div className="border-t border-blue-200 pt-2 mt-2">
          📖 <strong>Arti Status:</strong><br/>
          • <strong>❌ Not Ranked</strong> = URL produk Anda BELUM muncul di hasil pencarian Google untuk keyword tersebut. Kemungkinan belum diindex, atau sudah diindex tapi tidak masuk top 100. Solusi: minta pengindeksan di GSC + buat artikel SEO +Force Inspect All.<br/>
          • <strong>✓ Indexed?</strong> = Cek apakah URL sudah masuk database Google (pakai operator <code>site:</code>). Kalau muncul = sudah diindex. Kalau kosong = belum diindex sama sekali, harus daftarkan ulang via GSC.<br/>
          • <strong>Indexed ≠ Ranked</strong> — URL bisa sudah diindex Google tapi belum ranked (tidak muncul di top 100). Indexed adalah syarat awal, ranked adalah tujuan akhir.<br/>
          • <strong>P1/P2/P3/P4/P5/P6/P7+</strong> = Page 1 (posisi 1-10), Page 2 (11-20), Page 3 (21-30), Page 4 (31-40), Page 5 (41-50), Page 6 (51-60), Page 7+ (di atas 60). Target utama: masuk P1 (terutama top 3) karena 75% klik ada di page 1.
        </div>
        <div className="border-t border-blue-200 pt-2 mt-2 bg-yellow-50 -m-3 p-3 rounded-b-lg border-l-4 border-yellow-400">
          💡 <strong>Tips Konversi Page → Posisi:</strong><br/>
          • Page 1 = Posisi 1-10 (top 10 Google)<br/>
          • Page 2 = Posisi 11-20<br/>
          • Page 3 = Posisi 21-30<br/>
          • Page 4 = Posisi 31-40 (input 4 di kolom Page → otomatis Posisi 31)<br/>
          • Page 5 = Posisi 41-50, Page 6 = 51-60, Page 7 = 61-70, dst.
        </div>
      </div>
    </div>
  )
}
