'use client'

import { useEffect, useState } from 'react'
import {
  Plus, Trash2, Pencil, Save, Loader2, Image as ImageIcon, X,
  ExternalLink, Copy, Check, Eye, EyeOff, User, Link as LinkIcon,
  Smartphone, Globe, TrendingUp, Sparkles, Download, FileSpreadsheet, Search
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { formatDateTime } from '@/lib/format'
import { THEMES, FONTS } from '@/lib/card-themes'

interface DigitalCard {
  id: string
  slug: string
  photo: string | null
  name: string
  companyName: string | null
  position: string
  whatsapp: string
  email: string | null
  ecommerce: string | null
  website: string | null
  address: string | null
  tagline: string | null
  theme: string
  bgColor?: string | null
  textColor?: string | null
  accentColor?: string | null
  font?: string | null
  hideOrderCta: boolean
  hideProductsSection: boolean
  socialMedia?: string | null
  productUrl?: string | null
  productImages?: string | null
  shortUrl?: string | null
  logoUrl?: string | null
  galleryImages?: string | null
  startDate?: string | null
  expiryDate?: string | null
  status?: string | null
  keterangan?: string | null
  seoKeywordsList?: string | null
  seoKeywordsVisible?: boolean
  isActive: boolean
  viewCount: number
  createdAt: string
}

const SITE_URL = 'https://smartglobalmandiri.com'

// Helper: safe JSON parse — handle empty/non-JSON response (e.g., Vercel timeout)
async function safeJson(res: Response): Promise<any> {
  try {
    const text = await res.text()
    if (!text || text.trim() === '') {
      return { ok: false, error: 'Response kosong (kemungkinan timeout server)' }
    }
    return JSON.parse(text)
  } catch (e: any) {
    return { ok: false, error: `Gagal parse response: ${e.message}` }
  }
}

export function AdminDigitalCard() {
  const [cards, setCards] = useState<DigitalCard[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<DigitalCard | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null)
  const [generatingSlug, setGeneratingSlug] = useState<string | null>(null)
  const [detectingSlug, setDetectingSlug] = useState<string | null>(null) // card slug atau 'all'
  const [batchResult, setBatchResult] = useState<string | null>(null)

  const fetchCards = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/digital-card?all=true')
      const data = await safeJson(res)
      setCards(data.cards || [])
    } catch {
      toast.error('Gagal memuat kartu')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchCards() }, [])

  const handleDelete = async (card: DigitalCard) => {
    if (!confirm(`Hapus kartu nama "${card.name}"? Link /card/${card.slug} akan tidak aktif.`)) return
    await fetch(`/api/digital-card/${card.slug}`, { method: 'DELETE' })
    fetchCards()
    toast.success('Kartu dihapus')
  }

  const toggleActive = async (card: DigitalCard) => {
    await fetch(`/api/digital-card/${card.slug}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !card.isActive }),
    })
    fetchCards()
  }

  const copyLink = async (slug: string) => {
    const url = `${SITE_URL}/${slug}`
    try {
      await navigator.clipboard.writeText(url)
      setCopiedSlug(slug)
      toast.success('📋 Link kartu disalin!')
      setTimeout(() => setCopiedSlug(null), 2000)
    } catch {
      toast.error('Gagal menyalin')
    }
  }

  const copyShortLink = async (card: DigitalCard) => {
    if (!card.shortUrl) return
    try {
      await navigator.clipboard.writeText(card.shortUrl)
      setCopiedSlug(`short-${card.slug}`)
      toast.success('📋 Short link disalin!')
      setTimeout(() => setCopiedSlug(null), 2000)
    } catch {
      toast.error('Gagal menyalin')
    }
  }

  // 🔍 Auto-Detect Rank Google untuk satu kartu nama
  const handleAutoDetectRank = async (card: DigitalCard) => {
    setDetectingSlug(card.slug)
    try {
      const res = await fetch('/api/digital-card/rank-tracking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: card.slug, action: 'check-index' }),
      })
      const data = await safeJson(res)
      if (data.ok) {
        const status = data.indexed === true ? `✅ Terdeteksi terindeks (cek site: — indikatif)${data.rank ? ` (rank ~#${data.rank})` : ''}` :
                       data.indexed === false ? '❌ Belum terdeteksi terindeks (indikatif) — verifikasi di Search Console' :
                       '⚠️ Tidak bisa ditentukan (Google block) — cek manual via Search Console'
        toast.success(`${card.name}: ${status}`)
      } else {
        toast.error('Gagal: ' + (data.error || 'unknown'))
      }
    } catch (e: any) { toast.error('Error: ' + e.message) }
    finally { setDetectingSlug(null) }
  }

  // 📥 Auto-Detect Semua Kartu (batch)
  const handleAutoDetectAll = async () => {
    if (!confirm('Auto-Detect rank Google untuk SEMUA kartu nama aktif? Proses ~2-3 detik per kartu.')) return
    setDetectingSlug('all')
    setBatchResult(null)
    try {
      const res = await fetch('/api/digital-card/rank-tracking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'check-all' }),
      })
      const data = await safeJson(res)
      if (data.ok) {
        setBatchResult(`✅ Selesai: ${data.indexed} terindeks, ${data.notIndexed} belum, ${data.unknown} unknown dari ${data.total} kartu`)
        toast.success(`Auto-Detect selesai: ${data.indexed}/${data.total} terindeks Google`)
      } else {
        setBatchResult('❌ Gagal: ' + (data.error || 'unknown'))
      }
    } catch (e: any) { setBatchResult('❌ Error: ' + e.message) }
    finally { setDetectingSlug(null) }
  }

  const generateShortLink = async (card: DigitalCard) => {
    if (generatingSlug === card.slug) return
    setGeneratingSlug(card.slug)
    try {
      const res = await fetch(`/api/digital-card/${card.slug}/shorten`, {
        method: 'POST',
        signal: AbortSignal.timeout(15000), // client timeout 15s (API butuh waktu generate)
      })
      const data = await safeJson(res)
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Gagal (HTTP ${res.status})`)
      }
      toast.success('✅ Short link berhasil dibuat!')
      fetchCards()
    } catch (e: any) {
      const msg = e.name === 'TimeoutError' || e.name === 'AbortError'
        ? 'Timeout — server butuh waktu lama. Coba lagi dalam 10 detik, atau refresh halaman untuk cek apakah short link sudah ter-generate di background.'
        : e.message
      toast.error(`❌ ${msg}`)
    } finally {
      setGeneratingSlug(null)
    }
  }

  const stats = {
    total: cards.length,
    active: cards.filter(c => c.isActive).length,
    totalViews: cards.reduce((sum, c) => sum + c.viewCount, 0),
  }

  return (
    <div className="space-y-3">
      {/* Header info */}
      <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 text-white rounded-xl p-4 shadow-lg">
        <h3 className="font-bold text-sm mb-1 flex items-center gap-2">
          <Sparkles className="h-4 w-4" /> Kartu Nama Digital
        </h3>
        <p className="text-xs opacity-90">
          Buat kartu nama digital untuk tim/anggota. Setiap kartu punya link unik yang bisa di-share ke siapa saja,
          responsif di semua device, terhubung WhatsApp & otomatis backlink ke semua produk SGM.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-white rounded-xl p-3 shadow-sm border border-blue-100">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-blue-500" />
            <span className="text-[10px] text-gray-500">Total Kartu</span>
          </div>
          <div className="text-xl font-bold text-blue-600 mt-1">{stats.total}</div>
        </div>
        <div className="bg-white rounded-xl p-3 shadow-sm border border-green-100">
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 text-green-500" />
            <span className="text-[10px] text-gray-500">Kartu Aktif</span>
          </div>
          <div className="text-xl font-bold text-green-600 mt-1">{stats.active}</div>
        </div>
        <div className="bg-white rounded-xl p-3 shadow-sm border border-purple-100">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-purple-500" />
            <span className="text-[10px] text-gray-500">Total Views</span>
          </div>
          <div className="text-xl font-bold text-purple-600 mt-1">{stats.totalViews}</div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-xl p-3 shadow-sm flex flex-wrap items-center gap-2">
        <Button onClick={() => { setEditing(null); setShowForm(true) }} className="bg-brand hover:bg-brand-dark text-white h-9">
          <Plus className="h-4 w-4 mr-1" /> Buat Kartu Nama
        </Button>
        <a
          href="/digital-card"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold px-3 h-9 rounded-md"
        >
          <Globe className="h-3.5 w-3.5" /> Landing Page Marketing
        </a>
        <a
          href="/api/digital-card/export-excel"
          download
          className="inline-flex items-center gap-1 bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-3 h-9 rounded-md shadow-sm"
          title="Export semua data customer ke Excel (dengan highlight merah untuk yang akan expired)"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" /> Export Excel
        </a>
        <button
          onClick={handleAutoDetectAll}
          disabled={detectingSlug === 'all'}
          className="inline-flex items-center gap-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-90 text-white text-xs font-bold px-3 h-9 rounded-md shadow-sm disabled:opacity-50"
          title="Cek index & rank Google untuk semua kartu nama aktif (batch)"
        >
          {detectingSlug === 'all' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
          Auto-Detect Semua Kartu
        </button>
        <button onClick={async () => {
          if (!confirm('Sembunyikan (hide) ALL kartu keywords?')) return
          const res = await fetch('/api/seo-keywords/bulk-toggle', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ segment: 'digitalCard', visible: false }) })
          const d = await res.json(); alert(`${d.updated} kartu di-hide`); fetchCards()
        }} className="text-xs bg-gray-600 hover:bg-gray-700 text-white px-2 py-1 rounded">Hide All Keywords</button>
        <button onClick={async () => {
          if (!confirm('Tampilkan (unhide) ALL kartu keywords?')) return
          const res = await fetch('/api/seo-keywords/bulk-toggle', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ segment: 'digitalCard', visible: true }) })
          const d = await res.json(); alert(`${d.updated} kartu di-unhide`); fetchCards()
        }} className="text-xs bg-purple-600 hover:bg-purple-700 text-white px-2 py-1 rounded">Show All Keywords</button>
        <div className="flex-1" />
        <span className="text-xs text-gray-500">{cards.length} kartu</span>
      </div>

      {/* Batch result */}
      {batchResult && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm rounded-lg p-3 flex items-center justify-between gap-2">
          <span>{batchResult}</span>
          <button onClick={() => setBatchResult(null)} className="text-emerald-600 hover:text-emerald-800 text-xs font-bold">✕</button>
        </div>
      )}

      {/* Hint untuk Excel export */}
      <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-2.5 text-xs text-green-800 flex items-start gap-2">
        <FileSpreadsheet className="h-4 w-4 flex-shrink-0 mt-0.5 text-green-600" />
        <div>
          <strong>Export Excel:</strong> Klik tombol "Export Excel" untuk download semua data customer KND dalam format Excel.
          Baris akan <span className="inline-block bg-red-600 text-white px-1.5 py-0.5 rounded text-[10px] font-bold mx-0.5">menyala merah</span>
          otomatis jika tanggal expired dalam ≤ 7 hari. File berisi 3 sheet: Data Customer, Legenda, dan Statistik.
        </div>
      </div>

      {/* Cards grid */}
      {loading ? (
        <div className="text-center py-12"><Loader2 className="h-6 w-6 animate-spin mx-auto text-brand" /></div>
      ) : cards.length === 0 ? (
        <div className="bg-white rounded-xl py-12 text-center shadow-sm">
          <User className="h-12 w-12 mx-auto mb-2 text-gray-300" />
          <p className="text-sm font-medium text-gray-500">Belum ada kartu nama digital</p>
          <p className="text-xs text-gray-400 mt-1 mb-3">Klik "Buat Kartu Nama" untuk membuat kartu pertama Anda</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {cards.map(c => {
            const cardUrl = `${SITE_URL}/${c.slug}` // short URL: smartglobalmandiri.com/slug
            const cardUrlFull = `${SITE_URL}/card/${c.slug}` // fallback full URL
            return (
              <div key={c.id} className={cn(
                'bg-white rounded-xl shadow-sm border-2 overflow-hidden',
                c.isActive ? 'border-gray-100' : 'border-gray-200 opacity-60'
              )}>
                {/* Header — photo + name */}
                <div className="bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 p-4 text-white">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-full bg-white/20 border-2 border-white/30 overflow-hidden flex-shrink-0">
                      {c.photo ? (
                        <img src={c.photo} alt={c.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xl font-bold">
                          {c.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-sm truncate">{c.name}</div>
                      <div className="text-[10px] opacity-90 truncate">{c.position}</div>
                    </div>
                  </div>
                  {c.tagline && (
                    <p className="text-[10px] italic opacity-90 mt-2 line-clamp-2">"{c.tagline}"</p>
                  )}
                </div>

                {/* Body — link + stats */}
                <div className="p-3 space-y-2">
                  <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-100 rounded-lg p-2">
                    <div className="text-[9px] text-blue-700 uppercase tracking-wider mb-1 font-bold">Link Kartu (Short URL)</div>
                    {/* Display name sebagai link pendek */}
                    <div className="flex items-center gap-1">
                      <a
                        href={cardUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 min-w-0 text-sm font-bold text-blue-700 hover:text-blue-900 truncate inline-flex items-center gap-1"
                        title={cardUrl}
                      >
                        <span className="truncate">{c.name}</span>
                        <ExternalLink className="h-3 w-3 flex-shrink-0" />
                      </a>
                      <button
                        onClick={() => copyLink(c.slug)}
                        className="h-6 w-6 rounded hover:bg-blue-100 text-gray-500 hover:text-blue-600 flex items-center justify-center flex-shrink-0"
                        title="Salin link"
                      >
                        {copiedSlug === c.slug ? (
                          <Check className="h-3 w-3 text-green-600" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                    {/* Full URL kecil di bawah */}
                    <code className="block text-[9px] text-gray-500 font-mono truncate mt-1" title={cardUrlFull}>{cardUrl}</code>
                  </div>

                  {/* Short Link (external — TinyURL/is.gd, tanpa branding SGM) */}
                  {c.shortUrl ? (
                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-2">
                      <div className="text-[9px] text-green-700 uppercase tracking-wider mb-1 font-bold flex items-center gap-1">
                        ⚡ Short Link (Netral)
                      </div>
                      <div className="flex items-center gap-1">
                        <a
                          href={c.shortUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 min-w-0 text-[10px] text-gray-800 font-mono font-bold truncate inline-flex items-center gap-0.5"
                          title={c.shortUrl}
                        >
                          <span className="truncate">{c.shortUrl.replace(/^https?:\/\//, '')}</span>
                          <ExternalLink className="h-2.5 w-2.5 flex-shrink-0 text-green-600" />
                        </a>
                        <button
                          onClick={() => copyShortLink(c)}
                          className="h-5 w-5 rounded hover:bg-green-100 text-gray-500 hover:text-green-600 flex items-center justify-center flex-shrink-0"
                          title="Salin short link"
                        >
                          {copiedSlug === `short-${c.slug}` ? (
                            <Check className="h-2.5 w-2.5 text-green-600" />
                          ) : (
                            <Copy className="h-2.5 w-2.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => generateShortLink(c)}
                      disabled={generatingSlug === c.slug}
                      className="w-full bg-green-50 border border-green-200 text-green-700 text-[10px] font-semibold py-1.5 rounded hover:bg-green-100 disabled:opacity-50 inline-flex items-center justify-center gap-1"
                    >
                      {generatingSlug === c.slug ? (
                        <><Loader2 className="h-3 w-3 animate-spin" /> Generating...</>
                      ) : (
                        <>⚡ Buat Short Link</>
                      )}
                    </button>
                  )}

                  <div className="flex items-center justify-between text-[10px] text-gray-500">
                    <span className="inline-flex items-center gap-1">
                      <Smartphone className="h-3 w-3" /> {c.viewCount} views
                    </span>
                    <span>{formatDateTime(c.createdAt).split(' ')[0]}</span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 pt-1">
                    <button
                      onClick={() => toggleActive(c)}
                      className="h-7 w-7 rounded hover:bg-gray-100 flex items-center justify-center"
                      title={c.isActive ? 'Sembunyikan' : 'Tampilkan'}
                    >
                      {c.isActive ? <Eye className="h-3.5 w-3.5 text-green-600" /> : <EyeOff className="h-3.5 w-3.5 text-gray-400" />}
                    </button>
                    <button
                      onClick={() => { setEditing(c); setShowForm(true) }}
                      className="h-7 w-7 rounded hover:bg-blue-50 text-blue-600 flex items-center justify-center"
                      title="Edit"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => copyLink(c.slug)}
                      className="h-7 flex items-center gap-1 px-2 rounded hover:bg-blue-50 text-blue-600 text-[10px] font-semibold"
                      title="Salin link"
                    >
                      <Copy className="h-3 w-3" /> Salin Link
                    </button>
                    <button
                      onClick={() => handleAutoDetectRank(c)}
                      disabled={detectingSlug === c.slug}
                      className="h-7 flex items-center gap-1 px-2 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-semibold disabled:opacity-50"
                      title="Cek index & rank Google untuk kartu ini"
                    >
                      {detectingSlug === c.slug ? <Loader2 className="h-3 w-3 animate-spin" /> : <Search className="h-3 w-3" />} Auto-Detect Rank
                    </button>
                    <div className="flex-1" />
                    <button
                      onClick={() => handleDelete(c)}
                      className="h-7 w-7 rounded hover:bg-red-50 text-red-600 flex items-center justify-center"
                      title="Hapus"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showForm && (
        <CardForm
          card={editing}
          onClose={() => { setShowForm(false); setEditing(null) }}
          onSaved={() => { setShowForm(false); setEditing(null); fetchCards() }}
        />
      )}
    </div>
  )
}

// ===================== CARD FORM =====================
function CardForm({ card, onClose, onSaved }: {
  card: DigitalCard | null
  onClose: () => void
  onSaved: () => void
}) {
  const [form, setForm] = useState({
    name: card?.name || '',
    companyName: card?.companyName || 'PT. Smart Global Mandiri',
    position: card?.position || '',
    whatsapp: card?.whatsapp || '6282122154618',
    email: card?.email || '',
    ecommerce: card?.ecommerce || '',
    website: card?.website || 'https://smartglobalmandiri.com',
    address: card?.address || '',
    tagline: card?.tagline || '',
    theme: card?.theme || 'navy',
    bgColor: card?.bgColor || '',
    accentColor: card?.accentColor || '',
    font: card?.font || 'inter',
    shortSlug: card?.slug || '', // default back-half untuk short URL = slug (nama customer)
    photo: card?.photo || '',
    hideOrderCta: card?.hideOrderCta || false,
    hideProductsSection: card?.hideProductsSection || false,
    socialMedia: (() => {
      if (!card?.socialMedia) return { whatsapp: '', telegram: '', instagram: '', facebook: '', tiktok: '', twitter: '', youtube: '' }
      try { return typeof card.socialMedia === 'string' ? JSON.parse(card.socialMedia) : card.socialMedia }
      catch { return { whatsapp: '', telegram: '', instagram: '', facebook: '', tiktok: '', twitter: '', youtube: '' } }
    })(),
    productUrl: card?.productUrl || '',
    customerProducts: (() => {
      if (!card?.productImages) return []
      try { return typeof card.productImages === 'string' ? JSON.parse(card.productImages) : card.productImages }
      catch { return [] }
    })(),
    logoUrl: card?.logoUrl || '',
    galleryImages: (() => {
      if (!card?.galleryImages) return []
      try { return typeof card.galleryImages === 'string' ? JSON.parse(card.galleryImages) : card.galleryImages }
      catch { return [] }
    })(),
    startDate: card?.startDate ? new Date(card.startDate).toISOString().split('T')[0] : '',
    expiryDate: card?.expiryDate ? new Date(card.expiryDate).toISOString().split('T')[0] : '',
    status: card?.status || 'aktif',
    keterangan: card?.keterangan || '',
    seoKeywordsList: card?.seoKeywordsList || '',
    seoKeywordsVisible: card?.seoKeywordsVisible || false,
    isActive: card?.isActive !== false,
    // === PILIHAN PAKET — auto-enable/disable fields sesuai paket ===
    selectedPackage: (() => {
      // Infer paket dari data card yang ada
      if (!card) return 'basic'
      const hasLogo = !!card.logoUrl
      const hasGallery = !!card.galleryImages
      const productCount = (() => {
        if (!card.productImages) return 0
        try { return typeof card.productImages === 'string' ? JSON.parse(card.productImages).length : (card.productImages as any).length }
        catch { return 0 }
      })()
      if (hasGallery || productCount > 9) return 'vip'
      if (hasLogo || productCount > 6) return 'premium'
      if (productCount > 3 || card.ecommerce) return 'medium'
      return 'basic'
    })(),
  })
  const [slug, setSlug] = useState(card?.slug || '')
  const [saving, setSaving] = useState(false)
  const [savedLink, setSavedLink] = useState<string | null>(null)
  const [savedShortUrl, setSavedShortUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState<'full' | 'short' | null>(null)
  const [regenerating, setRegenerating] = useState(false)
  const [imageProcessing, setImageProcessing] = useState(false)

  const handleImageUpload = async (file: File) => {
    if (!file) return
    setImageProcessing(true)
    try {
      const dataUrl = await resizeAndSharpenToDataUrl(file)
      setForm({ ...form, photo: dataUrl })
      toast.success('Foto berhasil diupload!')
    } catch (e: any) {
      toast.error('Gagal upload foto: ' + e.message)
    } finally {
      setImageProcessing(false)
    }
  }

  // === PAKET FEATURES — auto-enable/disable fields sesuai paket yang dipilih ===
  const pkgFeatures: Record<string, {
    label: string
    emoji: string
    color: string
    bgColor: string
    fotoProduk: number
    shortLinkCustom: boolean
    ecommerce: boolean
    customColor: boolean
    hideCTA: boolean
    logo: boolean
    gallery: boolean
    seo: boolean
  }> = {
    basic: {
      label: 'Basic',
      emoji: '🥉',
      color: 'text-gray-300',
      bgColor: 'bg-gray-700',
      fotoProduk: 3,
      shortLinkCustom: false,
      ecommerce: false,
      customColor: false,
      hideCTA: false,
      logo: false,
      gallery: false,
      seo: false,
    },
    medium: {
      label: 'Medium',
      emoji: '🥈',
      color: 'text-cyan-300',
      bgColor: 'bg-cyan-600',
      fotoProduk: 6,
      shortLinkCustom: true,
      ecommerce: true,
      customColor: false,
      hideCTA: false,
      logo: false,
      gallery: false,
      seo: false,
    },
    premium: {
      label: 'Premium',
      emoji: '🥇',
      color: 'text-amber-300',
      bgColor: 'bg-amber-500',
      fotoProduk: 9,
      shortLinkCustom: true,
      ecommerce: true,
      customColor: true,
      hideCTA: true,
      logo: true,
      gallery: false,
      seo: true,
    },
    vip: {
      label: 'VIP',
      emoji: '💎',
      color: 'text-purple-300',
      bgColor: 'bg-gradient-to-r from-purple-500 to-pink-500',
      fotoProduk: 12,
      shortLinkCustom: true,
      ecommerce: true,
      customColor: true,
      hideCTA: true,
      logo: true,
      gallery: true,
      seo: true,
    },
  }
  const pkg = pkgFeatures[form.selectedPackage] || pkgFeatures.basic

  // Helper: render field dengan badge "Paket X" jika fitur tidak termasuk
  const LockedField = ({ children, locked, lockLabel }: { children: React.ReactNode; locked: boolean; lockLabel?: string }) => (
    <div className="relative">
      <div className={locked ? 'opacity-40 pointer-events-none' : ''}>{children}</div>
      {locked && lockLabel && (
        <div className="absolute top-0 right-0 bg-gray-600 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-bl rounded-tr">
          🔒 {lockLabel}
        </div>
      )}
    </div>
  )

  const save = async () => {
    if (!form.name || !form.position || !form.whatsapp) {
      toast.error('Nama, jabatan, dan WhatsApp wajib diisi')
      return
    }
    setSaving(true)
    try {
      // Build payload — exclude customerProducts from form (it's stored as productImages JSON)
      const { customerProducts, shortSlug, galleryImages, ...formWithoutExtra } = form
      const socialMediaClean: Record<string, string> = {}
      if (form.socialMedia) {
        Object.entries(form.socialMedia).forEach(([k, v]) => {
          if (v && String(v).trim()) socialMediaClean[k] = String(v).trim()
        })
      }
      const payload = {
        ...formWithoutExtra,
        socialMedia: Object.keys(socialMediaClean).length > 0 ? socialMediaClean : null,
        productImages: customerProducts.length > 0 ? customerProducts : null,
        galleryImages: galleryImages.length > 0 ? galleryImages : null,
        slug: slug || undefined,
      }
      console.log('Save payload:', payload) // debug log
      let res
      if (card) {
        // Edit existing — use slug from card
        res = await fetch(`/api/digital-card/${card.slug}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      } else {
        // Create new
        res = await fetch('/api/digital-card', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      }
      const data = await safeJson(res)
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan')

      const newSlug = data.card?.slug || slug
      const newLink = `${SITE_URL}/${newSlug}` // branded short URL (smartglobalmandiri.com/slug)
      setSavedLink(newLink)
      // Capture external short URL dari response (kalau sudah ada)
      setSavedShortUrl(data.shortUrl || data.card?.shortUrl || null)

      if (data.shortUrlPending && !card) {
        // Card baru — auto-generate short URL via /shorten endpoint (tidak block popup)
        toast.success('✅ Kartu dibuat! Sedang generate short link...')

        // Fire shorten request di background — tidak block UI
        ;(async () => {
          try {
            const shortenRes = await fetch(`/api/digital-card/${newSlug}/shorten`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ backHalf: form.shortSlug || newSlug }),
              signal: AbortSignal.timeout(20000), // 20s client timeout (API butuh waktu)
            })
            const shortenData = await safeJson(shortenRes)
            if (shortenRes.ok && shortenData.ok && shortenData.shortUrl) {
              setSavedShortUrl(shortenData.shortUrl)
              toast.success('✅ Short link berhasil dibuat!')
            } else {
              toast.warning(`⚠️ Short link gagal: ${shortenData.error || 'Unknown error'}. Klik "Buat Short Link" untuk coba lagi.`)
            }
          } catch (e: any) {
            const msg = e.name === 'TimeoutError' || e.name === 'AbortError'
              ? 'Timeout generate short link. Klik "Buat Short Link" untuk coba lagi.'
              : e.message
            toast.warning(`⚠️ ${msg}`)
          }
        })()
      } else {
        toast.success(card ? '✅ Kartu diupdate!' : '✅ Kartu dibuat!')
      }
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSaving(false)
    }
  }

  const copySavedLink = async (type: 'full' | 'short') => {
    const link = type === 'full' ? savedLink : savedShortUrl
    if (!link) return
    try {
      await navigator.clipboard.writeText(link)
      setCopied(type)
      toast.success(`📋 ${type === 'full' ? 'Link SGM' : 'Short Link'} disalin!`)
      setTimeout(() => setCopied(null), 2000)
    } catch {}
  }

  // Regenerate short URL via API (TinyURL/is.gd) — untuk card lama atau kalau mau ganti
  const regenerateShortUrl = async () => {
    const newSlug = savedLink?.split('/').pop()
    if (!newSlug) return
    setRegenerating(true)
    try {
      const res = await fetch(`/api/digital-card/${newSlug}/shorten`, {
        method: 'POST',
        signal: AbortSignal.timeout(15000),
      })
      const data = await safeJson(res)
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Gagal (HTTP ${res.status})`)
      }
      setSavedShortUrl(data.shortUrl)
      toast.success('✅ Short link baru berhasil dibuat!')
    } catch (e: any) {
      const msg = e.name === 'TimeoutError' || e.name === 'AbortError'
        ? 'Timeout — server butuh waktu lama. Coba lagi dalam 10 detik, atau refresh halaman.'
        : e.message
      toast.error(`❌ ${msg}`)
    } finally {
      setRegenerating(false)
    }
  }

  // themeOptions sudah di-import dari '@/lib/card-themes' sebagai THEMES
  // colorPresets untuk custom theme picker
  const colorPresets = [
    { name: 'Hitam', bg: '#000000', accent: '#fbbf24' },
    { name: 'Putih', bg: '#ffffff', accent: '#1e40af' },
    { name: 'Maroon', bg: '#7f1d1d', accent: '#fcd34d' },
    { name: 'Hijau Army', bg: '#14532d', accent: '#fde047' },
    { name: 'Biru Royal', bg: '#1e3a8a', accent: '#fbbf24' },
    { name: 'Ungu', bg: '#581c87', accent: '#f0abfc' },
    { name: 'Pink Soft', bg: '#fce7f3', accent: '#be185d' },
    { name: 'Cream', bg: '#fef3c7', accent: '#92400e' },
    { name: 'Mint', bg: '#d1fae5', accent: '#065f46' },
    { name: 'Sky', bg: '#e0f2fe', accent: '#075985' },
    { name: 'Choco', bg: '#451a03', accent: '#fbbf24' },
    { name: 'Teal', bg: '#134e4a', accent: '#fef08a' },
  ]

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{card ? 'Edit Kartu Nama Digital' : 'Buat Kartu Nama Digital Baru'}</DialogTitle>
        </DialogHeader>

        {savedLink ? (
          /* SUCCESS SCREEN — show link */
          <div className="py-6 text-center space-y-4">
            <div className="h-16 w-16 rounded-full bg-green-500 mx-auto flex items-center justify-center">
              <Check className="h-8 w-8 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-1">Kartu Berhasil Disimpan! 🎉</h3>
              <p className="text-xs text-gray-500">Link kartu nama digital Anda:</p>
            </div>

            {/* Display link singkat — pakai nama customer */}
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-blue-300 rounded-xl p-4 space-y-3">
              <div className="text-[10px] text-blue-700 uppercase font-bold mb-2">Link Kartu Nama Digital</div>

              {/* Display name sebagai link pendek */}
              <div className="text-center mb-2">
                <div className="inline-flex items-center gap-2 bg-white rounded-full px-4 py-2 shadow-sm border border-blue-200">
                  <span className="text-base font-bold text-blue-700">{form.name || card?.name || 'Kartu Anda'}</span>
                  <ExternalLink className="h-3.5 w-3.5 text-blue-400" />
                </div>
                <p className="text-[10px] text-gray-500 mt-1.5">Tampilan saat share: nama customer sebagai anchor text</p>
              </div>

              {/* Short Link External (TinyURL/is.gd) — TANPA branding SGM */}
              {savedShortUrl && (
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="text-[10px] text-green-700 uppercase font-bold">⚡ Short Link (Tanpa Branding SGM)</div>
                    <button
                      onClick={regenerateShortUrl}
                      disabled={regenerating}
                      className="text-[9px] text-green-700 hover:text-green-900 underline disabled:opacity-50"
                      title="Generate short link baru"
                    >
                      {regenerating ? '⏳ Generating...' : '🔄 Regenerate'}
                    </button>
                  </div>
                  <div className="flex items-center gap-2 bg-white rounded-lg p-2 border border-green-200">
                    <code className="flex-1 text-[11px] text-gray-800 font-mono truncate text-left font-bold">{savedShortUrl}</code>
                    <button
                      onClick={() => copySavedLink('short')}
                      className="bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-3 py-1.5 rounded inline-flex items-center gap-1 flex-shrink-0"
                    >
                      {copied === 'short' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {copied === 'short' ? 'Tersalin' : 'Salin'}
                    </button>
                  </div>
                  <p className="text-[9px] text-green-700 mt-1">
                    ✅ Sangat pendek & netral — cocok untuk share ke customer yang tidak mau kelihatan pakai SGM Store
                  </p>
                </div>
              )}

              {/* SGM Branded URL (fallback) */}
              <div>
                <div className="text-[10px] text-blue-700 uppercase font-bold mb-1">🔗 Link SGM (Branded)</div>
                <div className="flex items-center gap-2 bg-white rounded-lg p-2 border border-blue-100">
                  <code className="flex-1 text-[10px] text-gray-700 font-mono truncate text-left">{savedLink}</code>
                  <button
                    onClick={() => copySavedLink('full')}
                    className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-1.5 rounded inline-flex items-center gap-1 flex-shrink-0"
                  >
                    {copied === 'full' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copied === 'full' ? 'Tersalin' : 'Salin'}
                  </button>
                </div>
              </div>

              {/* Hint kalau belum ada short URL */}
              {!savedShortUrl && (
                <button
                  onClick={regenerateShortUrl}
                  disabled={regenerating}
                  className="w-full bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-2 rounded inline-flex items-center justify-center gap-1 disabled:opacity-50"
                >
                  {regenerating ? (
                    <><Loader2 className="h-3 w-3 animate-spin" /> Generating Short Link...</>
                  ) : (
                    <>⚡ Buat Short Link Tanpa Branding SGM</>
                  )}
                </button>
              )}
            </div>

            {/* Preview tampilan saat di-share (OG image preview) */}
            <div className="bg-gray-50 rounded-xl p-3 border border-gray-200">
              <div className="text-[10px] text-gray-600 uppercase font-bold mb-2">📱 Preview Tampilan Saat Di-share</div>
              <div className="bg-white rounded-lg overflow-hidden shadow-md text-left">
                <img
                  src={`/api/og/card/${savedLink.split('/').pop() || ''}`}
                  alt="Preview"
                  className="w-full h-auto"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                />
              </div>
              <p className="text-[10px] text-gray-500 mt-2 text-center">
                Saat share link ke WhatsApp/Telegram/Facebook, akan tampil preview kartu mini ini
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={savedLink}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-brand hover:bg-brand-dark text-white text-xs font-bold py-2.5 rounded inline-flex items-center justify-center gap-1"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Lihat Kartu
              </a>
              <button
                onClick={onSaved}
                className="bg-gray-200 hover:bg-gray-300 text-gray-700 text-xs font-bold py-2.5 rounded"
              >
                Selesai
              </button>
            </div>
            <p className="text-[10px] text-gray-400">
              💡 Share link ini ke WhatsApp, email, sosmed, atau cetak QR code di kartu fisik
            </p>
          </div>
        ) : (
          /* FORM */
          <div className="space-y-3">
            {/* === PILIH PAKET — auto-enable/disable fields sesuai paket === */}
            <div className="bg-gradient-to-r from-amber-50 to-yellow-50 border-2 border-amber-300 rounded-lg p-3 space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-900">
                📦 Pilih Paket Customer *
              </div>
              <p className="text-[10px] text-amber-800">
                Pilih paket terlebih dahulu. Form akan otomatis menyesuaikan fields yang tersedia sesuai paket.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['basic', 'medium', 'premium', 'vip'] as const).map(pkgId => {
                  const p = pkgFeatures[pkgId]
                  const isSelected = form.selectedPackage === pkgId
                  return (
                    <button
                      key={pkgId}
                      type="button"
                      onClick={() => setForm({ ...form, selectedPackage: pkgId })}
                      className={`border-2 rounded-lg p-2 text-left transition-all ${
                        isSelected
                          ? pkgId === 'basic' ? 'border-gray-400 bg-gray-700/20'
                          : pkgId === 'medium' ? 'border-cyan-400 bg-cyan-100/50'
                          : pkgId === 'premium' ? 'border-amber-400 bg-amber-100/50'
                          : 'border-purple-400 bg-purple-100/50'
                          : 'border-gray-200 bg-white hover:border-gray-400'
                      }`}
                    >
                      <div className="flex items-center gap-1">
                        <span className="text-base">{p.emoji}</span>
                        <span className="text-xs font-bold">{p.label}</span>
                      </div>
                      <div className="text-[9px] text-gray-600 mt-0.5">
                        {p.fotoProduk} foto · {p.seo ? 'SEO ✓' : 'No SEO'}
                      </div>
                      <div className="text-[9px] text-gray-500">
                        {pkgId === 'basic' && 'Rp 50rb / 6 bln'}
                        {pkgId === 'medium' && 'Rp 100rb / 12 bln'}
                        {pkgId === 'premium' && 'Rp 300rb / 12 bln'}
                        {pkgId === 'vip' && 'Rp 500rb / 12 bln'}
                      </div>
                    </button>
                  )
                })}
              </div>
              {/* Info fitur paket yang dipilih */}
              <div className="bg-white rounded p-2 border border-amber-200 text-[10px] space-y-1">
                <div className="font-bold text-amber-900">
                  {pkg.emoji} Paket {pkg.label} — Fitur:
                </div>
                <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-gray-700">
                  <span>📷 Foto Produk: <strong>{pkg.fotoProduk}</strong></span>
                  <span>🔗 Short Link Custom: <strong>{pkg.shortLinkCustom ? '✓' : '✗'}</strong></span>
                  <span>🛒 E-Commerce Link: <strong>{pkg.ecommerce ? '✓' : '✗'}</strong></span>
                  <span>🎨 Custom Color: <strong>{pkg.customColor ? '✓' : '✗'}</strong></span>
                  <span>🔒 Hide CTA/Backlink: <strong>{pkg.hideCTA ? '✓' : '✗'}</strong></span>
                  <span>🏢 Logo Perusahaan: <strong>{pkg.logo ? '✓' : '✗'}</strong></span>
                  <span>🖼️ Gallery Foto: <strong>{pkg.gallery ? '✓' : '✗'}</strong></span>
                  <span>🔍 SEO + Google Index: <strong>{pkg.seo ? '✓' : '✗'}</strong></span>
                </div>
              </div>
            </div>

            {/* Photo */}
            <div>
              <Label className="text-xs">Foto Profil</Label>
              <div className="flex items-center gap-3 mt-1">
                <div className="h-16 w-16 rounded-full overflow-hidden bg-gray-100 border-2 border-gray-200 flex-shrink-0">
                  {form.photo ? (
                    <img src={form.photo} alt="preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-2xl text-gray-400">
                      <ImageIcon className="h-6 w-6" />
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <label className="cursor-pointer">
                    <span className="inline-flex items-center gap-1 bg-blue-50 hover:bg-blue-100 text-blue-600 text-xs font-semibold px-3 py-2 rounded">
                      {imageProcessing ? <Loader2 className="h-3 w-3 animate-spin" /> : <ImageIcon className="h-3 w-3" />}
                      {imageProcessing ? 'Memproses...' : 'Upload Foto'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0])}
                    />
                  </label>
                  {form.photo && (
                    <button
                      onClick={() => setForm({ ...form, photo: '' })}
                      className="ml-2 text-[10px] text-red-500 hover:underline"
                    >
                      Hapus foto
                    </button>
                  )}
                  <p className="text-[10px] text-gray-500 mt-1">Auto-resize ke 800x800px + sharpening</p>
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Nama Lengkap *</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Budi Santoso" className="mt-1" />
              </div>
              <div>
                <Label className="text-xs">Jabatan *</Label>
                <Input value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} placeholder="Sales Manager" className="mt-1" />
              </div>
            </div>

            <div>
              <Label className="text-xs">Nama Perusahaan</Label>
              <Input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} placeholder="PT. Smart Global Mandiri" className="mt-1" />
            </div>

            <div>
              <Label className="text-xs">Tagline / Quote (opsional)</Label>
              <Input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} placeholder='"Melayani dengan sepenuh hati"' className="mt-1" />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">WhatsApp * (format: 62xxx)</Label>
                <Input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} placeholder="6282122154618" className="mt-1 font-mono text-sm" />
                <p className="text-[10px] text-gray-500 mt-0.5">Akan jadi tombol Chat + Voice Call + Video Call</p>
              </div>
              <div>
                <Label className="text-xs">Email</Label>
                <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="budi@sgm-store.com" className="mt-1" />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <LockedField locked={!pkg.ecommerce} lockLabel="Medium+">
                <Label className="text-xs">E-Commerce (URL) {!pkg.ecommerce && <span className="text-[9px] text-gray-400">(Medium+ only)</span>}</Label>
                <Input value={form.ecommerce} onChange={(e) => setForm({ ...form, ecommerce: e.target.value })} placeholder={pkg.ecommerce ? "https://tokopedia.com/sgm-store" : "Tidak tersedia di paket Basic"} className="mt-1 text-xs" disabled={!pkg.ecommerce} />
              </LockedField>
              <div>
                <Label className="text-xs">Website</Label>
                <Input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://smartglobalmandiri.com" className="mt-1 text-xs" />
              </div>
            </div>

            <div>
              <Label className="text-xs">Alamat Kantor</Label>
              <Textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} rows={2} placeholder="Jl. Raya Bekasi No. 123, Bekasi, Jawa Barat" className="mt-1" />
            </div>

            {/* TEMA WARNA — grid preview 17 tema */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-3">
              <div>
                <Label className="text-xs font-bold">Tema Warna (pilih 1 dari 17 tema)</Label>
                <p className="text-[10px] text-gray-500 mt-0.5">Klik tema untuk pilih. Text warna auto-adjust dengan background.</p>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {THEMES.map(t => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setForm({ ...form, theme: t.value })}
                    className={cn(
                      'relative rounded-lg overflow-hidden border-2 transition-all aspect-square flex flex-col items-center justify-center text-center p-1.5',
                      form.theme === t.value ? 'border-brand scale-105 shadow-lg ring-2 ring-brand/30' : 'border-gray-200 hover:border-gray-400'
                    )}
                    style={{
                      background: t.value === 'custom' ? 'linear-gradient(135deg, #f0f9ff 0%, #faf5ff 50%, #fef3c7 100%)' : `linear-gradient(135deg, ${t.preview.bg} 0%, ${t.preview.bg} 100%)`,
                      color: t.textColor === 'dark' ? '#111827' : '#ffffff',
                    }}
                    title={t.desc}
                  >
                    {/* Accent dot indicator */}
                    <div
                      className="absolute top-1 right-1 h-2.5 w-2.5 rounded-full border border-white/50"
                      style={{ backgroundColor: t.preview.accent }}
                    ></div>
                    {/* Selected check */}
                    {form.theme === t.value && (
                      <div className="absolute top-1 left-1 h-4 w-4 rounded-full bg-brand flex items-center justify-center">
                        <Check className="h-2.5 w-2.5 text-white" />
                      </div>
                    )}
                    <span className="text-[9px] font-bold leading-tight">{t.label}</span>
                  </button>
                ))}
              </div>
              {/* Selected theme desc */}
              {(() => {
                const selected = THEMES.find(t => t.value === form.theme)
                return selected ? (
                  <div className="bg-white border border-gray-200 rounded p-2 text-[10px] text-gray-700">
                    <strong className="text-brand">{selected.label}:</strong> {selected.desc}
                  </div>
                ) : null
              })()}
            </div>

            {/* FONT PICKER — 12 pilihan */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 space-y-2">
              <div>
                <Label className="text-xs font-bold">Font Family (12 pilihan)</Label>
                <p className="text-[10px] text-blue-700 mt-0.5">Font akan auto-load via Google Fonts. Pilih yang match dengan tema.</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {FONTS.map(f => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setForm({ ...form, font: f.value })}
                    className={cn(
                      'border-2 rounded-lg p-2 text-left transition-all',
                      form.font === f.value ? 'border-blue-500 bg-blue-100 shadow-sm' : 'border-gray-200 bg-white hover:border-blue-300'
                    )}
                  >
                    <div className="text-[11px] font-bold text-gray-900" style={{ fontFamily: f.fontFamily }}>
                      {f.label}
                    </div>
                    <div className="text-[9px] text-gray-600 mt-0.5 truncate" style={{ fontFamily: f.fontFamily }}>
                      {f.sample}
                    </div>
                  </button>
                ))}
              </div>
              {(() => {
                const selected = FONTS.find(f => f.value === form.font)
                return selected ? (
                  <div className="bg-white border border-blue-200 rounded p-2 text-[10px] text-gray-700">
                    <strong className="text-blue-700" style={{ fontFamily: selected.fontFamily }}>{selected.label}:</strong> {selected.desc}
                  </div>
                ) : null
              })()}
            </div>

            {/* SHORT URL CUSTOM — input back-half TinyURL */}
            <LockedField locked={!pkg.shortLinkCustom} lockLabel="Medium+">
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 space-y-2">
              <Label className="text-xs font-bold text-green-900">
                ⚡ Custom Short Link (Back-half TinyURL) {!pkg.shortLinkCustom && <span className="text-[9px] text-gray-500 font-normal">(Medium+ only — Basic pakai random)</span>}
              </Label>
              <p className="text-[10px] text-green-800">
                Bagian akhir short link (setelah tinyurl.com/). Default: nama customer. Contoh: <code className="bg-green-100 px-1 rounded">sri-ningsih</code> → <code className="bg-green-100 px-1 rounded">tinyurl.com/sri-ningsih</code>
              </p>
              <div className="flex items-center gap-2">
                <code className="text-xs text-gray-600 font-mono whitespace-nowrap">tinyurl.com/</code>
                <Input
                  value={form.shortSlug}
                  onChange={(e) => setForm({ ...form, shortSlug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 30) })}
                  placeholder="sri-ningsih"
                  className="font-mono text-sm flex-1"
                />
              </div>
              <p className="text-[9px] text-green-700">
                💡 Hanya huruf kecil, angka, dan dash. Maks 30 karakter. Kalau sudah dipakai orang lain, sistem fallback ke random.
              </p>
            </div>
            </LockedField>

            {/* Custom Color Pickers — tampil hanya saat theme = custom DAN paket Premium+ */}
            {form.theme === 'custom' && pkg.customColor && (
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 space-y-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-purple-900">
                  🎨 Custom Color Picker
                </div>

                {/* Quick presets */}
                <div>
                  <Label className="text-[11px]">Preset Warna Populer</Label>
                  <div className="grid grid-cols-6 gap-1.5 mt-1">
                    {colorPresets.map(p => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => setForm({ ...form, bgColor: p.bg, accentColor: p.accent })}
                        className="aspect-square rounded-lg border-2 border-white shadow-sm relative overflow-hidden hover:scale-110 transition-transform"
                        style={{ backgroundColor: p.bg }}
                        title={p.name}
                      >
                        <span
                          className="absolute bottom-0 left-0 right-0 h-1.5"
                          style={{ backgroundColor: p.accent }}
                        ></span>
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-purple-700 mt-1">Klik untuk pakai preset</p>
                </div>

                {/* Background color picker */}
                <div>
                  <Label className="text-[11px]">Warna Background</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <input
                      type="color"
                      value={form.bgColor || '#0f172a'}
                      onChange={(e) => setForm({ ...form, bgColor: e.target.value })}
                      className="h-9 w-12 rounded border border-gray-300 cursor-pointer"
                    />
                    <Input
                      value={form.bgColor || ''}
                      onChange={(e) => setForm({ ...form, bgColor: e.target.value })}
                      placeholder="#0f172a"
                      className="flex-1 font-mono text-sm"
                    />
                  </div>
                  <p className="text-[10px] text-purple-700 mt-1">
                    💡 Text akan auto-adjust: putih di background gelap, hitam di background terang
                  </p>
                </div>

                {/* Accent color picker */}
                <div>
                  <Label className="text-[11px]">Warna Aksen (tombol, highlight, garis)</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <input
                      type="color"
                      value={form.accentColor || '#fbbf24'}
                      onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                      className="h-9 w-12 rounded border border-gray-300 cursor-pointer"
                    />
                    <Input
                      value={form.accentColor || ''}
                      onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                      placeholder="#fbbf24"
                      className="flex-1 font-mono text-sm"
                    />
                  </div>
                </div>

                {/* Live preview */}
                <div className="rounded-lg p-3" style={{ backgroundColor: form.bgColor || '#0f172a' }}>
                  <div className="flex items-center gap-2">
                    <div
                      className="h-10 w-10 rounded-full flex items-center justify-center font-bold text-sm"
                      style={{
                        backgroundColor: form.accentColor || '#fbbf24',
                        color: (() => {
                          const hex = (form.bgColor || '#0f172a').replace('#', '')
                          const r = parseInt(hex.substring(0, 2), 16)
                          const g = parseInt(hex.substring(2, 4), 16)
                          const b = parseInt(hex.substring(4, 6), 16)
                          const yiq = (r * 299 + g * 587 + b * 114) / 1000
                          return yiq >= 140 ? '#111827' : '#ffffff'
                        })(),
                      }}
                    >
                      {form.name.charAt(0).toUpperCase() || 'A'}
                    </div>
                    <div>
                      <div
                        className="font-bold text-sm"
                        style={{
                          color: (() => {
                            const hex = (form.bgColor || '#0f172a').replace('#', '')
                            const r = parseInt(hex.substring(0, 2), 16)
                            const g = parseInt(hex.substring(2, 4), 16)
                            const b = parseInt(hex.substring(4, 6), 16)
                            const yiq = (r * 299 + g * 587 + b * 114) / 1000
                            return yiq >= 140 ? '#111827' : '#ffffff'
                          })(),
                        }}
                      >
                        {form.name || 'Nama Anda'}
                      </div>
                      <div className="text-[10px]" style={{ color: form.accentColor || '#fbbf24' }}>
                        {form.position || 'Jabatan'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SOSIAL MEDIA — 7 platform */}
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 space-y-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-purple-900">
                📱 Sosial Media (opsional — isi yang aktif saja)
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                <div>
                  <Label className="text-[11px]">💬 WhatsApp (nomor 62xxx)</Label>
                  <Input
                    value={form.socialMedia?.whatsapp || ''}
                    onChange={(e) => setForm({ ...form, socialMedia: { ...form.socialMedia, whatsapp: e.target.value } })}
                    placeholder="6282122154618"
                    className="mt-0.5 font-mono text-xs h-8"
                  />
                </div>
                <div>
                  <Label className="text-[11px]">✈️ Telegram (@username atau URL)</Label>
                  <Input
                    value={form.socialMedia?.telegram || ''}
                    onChange={(e) => setForm({ ...form, socialMedia: { ...form.socialMedia, telegram: e.target.value } })}
                    placeholder="@username atau https://t.me/username"
                    className="mt-0.5 text-xs h-8"
                  />
                </div>
                <div>
                  <Label className="text-[11px]">📷 Instagram (@username atau URL)</Label>
                  <Input
                    value={form.socialMedia?.instagram || ''}
                    onChange={(e) => setForm({ ...form, socialMedia: { ...form.socialMedia, instagram: e.target.value } })}
                    placeholder="@username atau https://instagram.com/..."
                    className="mt-0.5 text-xs h-8"
                  />
                </div>
                <div>
                  <Label className="text-[11px]">📘 Facebook (username atau URL)</Label>
                  <Input
                    value={form.socialMedia?.facebook || ''}
                    onChange={(e) => setForm({ ...form, socialMedia: { ...form.socialMedia, facebook: e.target.value } })}
                    placeholder="username atau https://facebook.com/..."
                    className="mt-0.5 text-xs h-8"
                  />
                </div>
                <div>
                  <Label className="text-[11px]">🎵 TikTok (@username atau URL)</Label>
                  <Input
                    value={form.socialMedia?.tiktok || ''}
                    onChange={(e) => setForm({ ...form, socialMedia: { ...form.socialMedia, tiktok: e.target.value } })}
                    placeholder="@username atau https://tiktok.com/@..."
                    className="mt-0.5 text-xs h-8"
                  />
                </div>
                <div>
                  <Label className="text-[11px]">🐦 X / Twitter (@username atau URL)</Label>
                  <Input
                    value={form.socialMedia?.twitter || ''}
                    onChange={(e) => setForm({ ...form, socialMedia: { ...form.socialMedia, twitter: e.target.value } })}
                    placeholder="@username atau https://x.com/..."
                    className="mt-0.5 text-xs h-8"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label className="text-[11px]">▶️ YouTube (channel URL atau @username)</Label>
                  <Input
                    value={form.socialMedia?.youtube || ''}
                    onChange={(e) => setForm({ ...form, socialMedia: { ...form.socialMedia, youtube: e.target.value } })}
                    placeholder="https://youtube.com/@channel atau @channel"
                    className="mt-0.5 text-xs h-8"
                  />
                </div>
              </div>
              <p className="text-[10px] text-purple-800">
                💡 Hanya sosmed yang diisi yang akan tampil di kartu. Bisa kosong semua.
              </p>
            </div>

            {/* PRODUK CUSTOMER — productUrl + productImages */}
            <div className="bg-cyan-50 border border-cyan-200 rounded-lg p-3 space-y-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-900">
                🛍️ Foto Produk Customer (per paket)
              </div>
              <div className="text-[10px] text-cyan-800 bg-cyan-100 rounded p-2">
                <strong>Limit foto produk per paket:</strong>
                <ul className="mt-1 space-y-0.5">
                  <li>🥉 <strong>Basic</strong> — 3 foto produk</li>
                  <li>🥈 <strong>Medium</strong> — 6 foto produk</li>
                  <li>🥇 <strong>Premium</strong> — 9 foto produk (+ SEO Google)</li>
                  <li>💎 <strong>VIP</strong> — 12 foto produk (+ SEO Google)</li>
                </ul>
                <p className="mt-1 italic">Tambahkan sesuai paket customer. Foto lebih dari limit akan diabaikan.</p>
              </div>
              <div>
                <Label className="text-[11px]">URL Website/E-commerce Customer</Label>
                <Input
                  value={form.productUrl}
                  onChange={(e) => setForm({ ...form, productUrl: e.target.value })}
                  placeholder="https://tokopedia.com/yourstore atau https://tokokamu.com"
                  className="mt-0.5 text-xs h-8"
                />
                <p className="text-[10px] text-cyan-800 mt-0.5">
                  Jika diisi, akan muncul tombol "Lihat Semua Produk [Nama Perusahaan]" di kartu
                </p>
              </div>

              {/* List produk customer */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-[11px]">
                    Daftar Produk (foto + nama + link opsional)
                    <span className="ml-2 text-[10px] text-cyan-700 font-bold">
                      ({(form.customerProducts || []).length} foto — limit per paket: Basic=3, Medium=6, Premium=9, VIP=12)
                    </span>
                  </Label>
                  <button
                    type="button"
                    onClick={() => {
                      setForm({
                        ...form,
                        customerProducts: [...(form.customerProducts || []), { name: '', image: '', url: '' }]
                      })
                    }}
                    className="text-[10px] bg-cyan-600 text-white px-2 py-1 rounded hover:bg-cyan-700 font-semibold"
                  >
                    + Tambah Produk
                  </button>
                </div>
                {(() => {
                  const current = (form.customerProducts || []).length
                  let inferredPkg = 'Basic (3 foto)'
                  if (current > 9) inferredPkg = 'VIP (12 foto)'
                  else if (current > 6) inferredPkg = 'Premium (9 foto)'
                  else if (current > 3) inferredPkg = 'Medium (6 foto)'
                  if (current > 0) {
                    return (
                      <div className="bg-amber-50 border border-amber-300 rounded p-2 text-[10px] text-amber-800 mb-2">
                        ℹ️ <strong>Info:</strong> Customer punya <strong>{current} foto produk</strong>. Pastikan customer berlangganan paket <strong>{inferredPkg}</strong> atau lebih tinggi.
                      </div>
                    )
                  }
                  return null
                })()}
                <div className="space-y-2">
                  {(form.customerProducts || []).map((p: any, i: number) => (
                    <div key={i} className="bg-white border border-cyan-200 rounded p-2 space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="h-10 w-10 rounded bg-gray-100 overflow-hidden flex-shrink-0">
                          {p.image ? (
                            <img src={p.image} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-400">
                              <ImageIcon className="h-4 w-4" />
                            </div>
                          )}
                        </div>
                        <Input
                          value={p.name}
                          onChange={(e) => {
                            const arr = [...(form.customerProducts || [])]
                            arr[i] = { ...arr[i], name: e.target.value }
                            setForm({ ...form, customerProducts: arr })
                          }}
                          placeholder="Nama produk (misal: Sepatu Sneakers)"
                          className="text-xs h-8 flex-1"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const arr = (form.customerProducts || []).filter((_, idx) => idx !== i)
                            setForm({ ...form, customerProducts: arr })
                          }}
                          className="text-red-500 hover:bg-red-50 rounded p-1 flex-shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          value={p.url || ''}
                          onChange={(e) => {
                            const arr = [...(form.customerProducts || [])]
                            arr[i] = { ...arr[i], url: e.target.value }
                            setForm({ ...form, customerProducts: arr })
                          }}
                          placeholder="URL produk (opsional)"
                          className="text-[10px] h-7"
                        />
                        <label className="cursor-pointer">
                          <span className="inline-flex items-center justify-center gap-1 bg-cyan-100 hover:bg-cyan-200 text-cyan-700 text-[10px] font-semibold px-2 py-1 rounded h-7 w-full">
                            <ImageIcon className="h-3 w-3" /> Upload Foto
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0]
                              if (!file) return
                              const dataUrl = await resizeAndSharpenToDataUrl(file)
                              const arr = [...(form.customerProducts || [])]
                              arr[i] = { ...arr[i], image: dataUrl }
                              setForm({ ...form, customerProducts: arr })
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                  {(!form.customerProducts || form.customerProducts.length === 0) && (
                    <div className="text-center py-3 text-[10px] text-cyan-700 bg-white/50 rounded">
                      Belum ada produk. Klik "+ Tambah Produk" untuk menambah.
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* LOGO PERUSAHAAN — Premium/VIP only */}
            {pkg.logo ? (
            <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3 space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-900">
                🏢 Logo Perusahaan (Premium &amp; VIP only)
              </div>
              <div className="flex items-center gap-3">
                <div className="h-14 w-14 rounded-lg overflow-hidden bg-white border-2 border-gray-200 flex-shrink-0 flex items-center justify-center">
                  {form.logoUrl ? (
                    <img src={form.logoUrl} alt="logo" className="w-full h-full object-contain" />
                  ) : (
                    <ImageIcon className="h-5 w-5 text-gray-400" />
                  )}
                </div>
                <div className="flex-1">
                  <label className="cursor-pointer">
                    <span className="inline-flex items-center gap-1 bg-indigo-100 hover:bg-indigo-200 text-indigo-700 text-xs font-semibold px-3 py-2 rounded">
                      <ImageIcon className="h-3 w-3" /> Upload Logo
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        const dataUrl = await resizeAndSharpenToDataUrl(file)
                        setForm({ ...form, logoUrl: dataUrl })
                      }}
                    />
                  </label>
                  {form.logoUrl && (
                    <button
                      onClick={() => setForm({ ...form, logoUrl: '' })}
                      className="ml-2 text-[10px] text-red-500 hover:underline"
                    >
                      Hapus logo
                    </button>
                  )}
                  <p className="text-[10px] text-gray-500 mt-1">Logo perusahaan akan tampil di kartu nama (pojok atas)</p>
                </div>
              </div>
            </div>
            ) : (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-2 text-[10px] text-gray-500 text-center">
                🔒 <strong>Logo Perusahaan</strong> hanya untuk paket <strong>Premium</strong> &amp; <strong>VIP</strong>. Upgrade paket untuk mengaktifkan fitur ini.
              </div>
            )}

            {/* GALLERY FOTO — VIP only */}
            {pkg.gallery ? (
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-[10px] font-bold uppercase tracking-wider text-purple-900">
                  🖼️ Gallery Foto (VIP only)
                </div>
                <button
                  type="button"
                  onClick={() => setForm({
                    ...form,
                    galleryImages: [...(form.galleryImages || []), { image: '', caption: '' }]
                  })}
                  className="text-[10px] bg-purple-600 text-white px-2 py-1 rounded hover:bg-purple-700 font-semibold"
                >
                  + Tambah Foto
                </button>
              </div>
              <div className="space-y-2">
                {(form.galleryImages || []).map((g: any, i: number) => (
                  <div key={i} className="bg-white border border-purple-200 rounded p-2 flex items-center gap-2">
                    <div className="h-10 w-10 rounded bg-gray-100 overflow-hidden flex-shrink-0">
                      {g.image ? <img src={g.image} alt="" className="w-full h-full object-cover" /> : <ImageIcon className="h-4 w-4 m-auto text-gray-400 mt-3" />}
                    </div>
                    <input
                      value={g.caption || ''}
                      onChange={(e) => {
                        const arr = [...(form.galleryImages || [])]
                        arr[i] = { ...arr[i], caption: e.target.value }
                        setForm({ ...form, galleryImages: arr })
                      }}
                      placeholder="Caption foto (opsional)"
                      className="text-xs h-8 flex-1"
                    />
                    <label className="cursor-pointer">
                      <span className="text-[10px] bg-purple-100 hover:bg-purple-200 text-purple-700 px-2 py-1 rounded">Upload</span>
                      <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        const dataUrl = await resizeAndSharpenToDataUrl(file)
                        const arr = [...(form.galleryImages || [])]
                        arr[i] = { ...arr[i], image: dataUrl }
                        setForm({ ...form, galleryImages: arr })
                      }} />
                    </label>
                    <button type="button" onClick={() => {
                      const arr = (form.galleryImages || []).filter((_, idx) => idx !== i)
                      setForm({ ...form, galleryImages: arr })
                    }} className="text-red-500 hover:bg-red-50 rounded p-1">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                {(!form.galleryImages || form.galleryImages.length === 0) && (
                  <div className="text-center py-2 text-[10px] text-purple-700 bg-white/50 rounded">
                    Belum ada foto. Klik "+ Tambah Foto" untuk menambah.
                  </div>
                )}
              </div>
            </div>
            ) : (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-2 text-[10px] text-gray-500 text-center">
                🔒 <strong>Gallery Foto</strong> hanya untuk paket <strong>VIP</strong>. Upgrade ke VIP untuk mengaktifkan fitur ini.
              </div>
            )}

            {/* MASA AKTIF — Start Date + Expiry Date + ON/OFF */}
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 space-y-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-red-900">
                ⏰ Masa Aktif & Status Customer
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-[11px]">Tanggal Mulai (Start)</Label>
                  <input
                    type="date"
                    value={form.startDate || ''}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs mt-1"
                  />
                </div>
                <div>
                  <Label className="text-[11px]">Tanggal Expired</Label>
                  <input
                    type="date"
                    value={form.expiryDate || ''}
                    onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                    className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs mt-1"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between bg-white rounded-lg p-2 border border-red-200">
                <div>
                  <Label className="text-xs font-bold text-gray-900">Status Kartu (ON/OFF)</Label>
                  <p className="text-[10px] text-gray-500 mt-0.5">
                    OFF = kartu tidak tampil untuk customer yang tidak perpanjang
                  </p>
                </div>
                <Switch
                  checked={form.isActive !== false}
                  onCheckedChange={(v) => setForm({ ...form, isActive: v })}
                />
              </div>
              <div className="text-[10px] font-semibold">
                Status: <span className={form.isActive !== false ? 'text-green-600' : 'text-red-600'}>
                  {form.isActive !== false ? '🟢 AKTIF' : '🔴 NONAKTIF (OFF)'}
                </span>
              </div>

              {/* Status & Keterangan — Kolom tambahan untuk Excel export */}
              <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-red-200">
                <div>
                  <Label className="text-[11px] font-bold">Status Customer</Label>
                  <select
                    value={form.status || 'aktif'}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs mt-1 bg-white"
                  >
                    <option value="aktif">🟢 Aktif</option>
                    <option value="trial">🎁 Trial</option>
                    <option value="pending">⏳ Pending</option>
                    <option value="expired">⏰ Expired</option>
                    <option value="nonaktif">🔴 Nonaktif</option>
                  </select>
                  <p className="text-[9px] text-gray-500 mt-1">Status ini muncul di kolom "Status" Excel export</p>
                </div>
                <div>
                  <Label className="text-[11px] font-bold">Keterangan</Label>
                  <Textarea
                    value={form.keterangan || ''}
                    onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                    placeholder="Catatan admin: mis. 'Sudah hubungi untuk perpanjang', 'Menunggu pembayaran', dll"
                    className="text-xs mt-1 min-h-[60px] resize-y"
                  />
                  <p className="text-[9px] text-gray-500 mt-1">Catatan internal admin (muncul di kolom "Keterangan" Excel)</p>
                </div>
              </div>
            </div>

            {/* Toggle hide/unhide CTA pemesanan & Produk SGM section */}
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-900">
                🔧 Pengaturan Visibility Section
              </div>

              {/* Toggle CTA Pemesanan */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1">
                  <Label className="text-xs font-bold text-amber-900">
                    🎨 Tampilkan CTA "Pesan Kartu Nama Digital"
                  </Label>
                  <p className="text-[10px] text-amber-800 mt-1">
                    Section marketing yang mengajak visitor untuk pesan kartu digital sendiri.
                    <strong> Hide</strong> untuk customer premium yang tidak mau ada iklan di kartunya.
                  </p>
                </div>
                <Switch
                  checked={!form.hideOrderCta}
                  onCheckedChange={(v) => setForm({ ...form, hideOrderCta: !v })}
                />
              </div>
              <div className="text-[10px] font-semibold">
                Status CTA Pemesanan: <span className={form.hideOrderCta ? 'text-red-600' : 'text-green-600'}>
                  {form.hideOrderCta ? '🔴 Tersembunyi (hidden)' : '🟢 Tampil (visible)'}
                </span>
              </div>

              <div className="border-t border-amber-200 my-2"></div>

              {/* Toggle Produk SGM Store Section */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1">
                  <Label className="text-xs font-bold text-amber-900">
                    🛍️ Tampilkan Section "Produk SGM Store"
                  </Label>
                  <p className="text-[10px] text-amber-800 mt-1">
                    Section backlink produk yang menampilkan 8 produk terlaris SGM di bawah kartu.
                    <strong> Hide</strong> untuk customer premium yang mau kartu bersih tanpa backlink produk.
                  </p>
                </div>
                <Switch
                  checked={!form.hideProductsSection}
                  onCheckedChange={(v) => setForm({ ...form, hideProductsSection: !v })}
                />
              </div>
              <div className="text-[10px] font-semibold">
                Status Produk Section: <span className={form.hideProductsSection ? 'text-red-600' : 'text-green-600'}>
                  {form.hideProductsSection ? '🔴 Tersembunyi (hidden)' : '🟢 Tampil (visible)'}
                </span>
              </div>
            </div>

            {/* SEO KEYWORDS LIST — ratusan keyword, hide/unhide per kartu */}
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-purple-900">
                🔍 SEO Keywords (hide/unhide)
              </div>
              <div className="flex items-center justify-between">
                <Label className="text-xs">SEO Keywords List (ratusan keyword — hide/unhide)</Label>
                <button type="button" onClick={async () => {
                  if (!form.name?.trim()) { alert('❌ Isi Name dulu'); return }
                  try {
                    const res = await fetch('/api/seo-keywords/generate', {
                      method: 'POST', headers: {'Content-Type':'application/json'},
                      body: JSON.stringify({ segment: 'digitalCard', attrs: { name: form.name, companyName: form.companyName, position: form.position, tagline: form.tagline } })
                    })
                    const data = await res.json()
                    if (!res.ok) { alert('❌ ' + (data.error || 'Gagal generate')); return }
                    setForm({ ...form, seoKeywordsList: data.keywords })
                    alert(`✨ ${data.count} keyword SEO di-generate! Aktifkan toggle di bawah untuk unhide.`)
                  } catch (e: any) { alert('❌ ' + e.message) }
                }} className="text-xs bg-purple-600 hover:bg-purple-700 text-white px-2 py-1 rounded font-semibold">⚡ Generate Keywords</button>
              </div>
              <Textarea value={form.seoKeywordsList || ''} onChange={(e) => setForm({ ...form, seoKeywordsList: e.target.value })} rows={4} placeholder="Klik Generate Keywords untuk auto-generate ratusan keyword SEO. Pisahkan koma. Bisa edit manual." className="mt-1 text-xs font-mono" />
              {form.seoKeywordsList && <p className="text-[10px] text-gray-500 mt-1">{form.seoKeywordsList.split(',').filter(Boolean).length} keyword terisi</p>}
              <label className="flex items-center gap-2 text-xs mt-2">
                <Switch checked={form.seoKeywordsVisible || false} onCheckedChange={(v) => setForm({ ...form, seoKeywordsVisible: v })} />
                Tampilkan Keywords di halaman kartu (unhide)
              </label>
            </div>

            {card && (
              <div>
                <Label className="text-xs">Slug URL (custom)</Label>
                <Input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder={card.slug} className="mt-1 font-mono text-xs" />
                <p className="text-[10px] text-gray-500 mt-0.5">URL: /card/{slug || card.slug}</p>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          {savedLink ? null : (
            <>
              <Button variant="outline" onClick={onClose}>Batal</Button>
              <Button onClick={save} disabled={saving} className="bg-brand hover:bg-brand-dark text-white">
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Save className="h-4 w-4 mr-1" />}
                {card ? 'Update Kartu' : 'Simpan & Generate Link'}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// Helper: Resize + sharpen → return data URL
async function resizeAndSharpenToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        try {
          const targetSize = 800
          const canvas = document.createElement('canvas')
          canvas.width = targetSize
          canvas.height = targetSize
          const ctx = canvas.getContext('2d')
          if (!ctx) { reject(new Error('Canvas tidak didukung')); return }

          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, targetSize, targetSize)

          const scale = Math.min(targetSize / img.width, targetSize / img.height)
          const drawWidth = img.width * scale
          const drawHeight = img.height * scale
          const offsetX = (targetSize - drawWidth) / 2
          const offsetY = (targetSize - drawHeight) / 2

          ctx.imageSmoothingEnabled = true
          ctx.imageSmoothingQuality = 'high'
          ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight)

          // Sharpening
          const imageData = ctx.getImageData(0, 0, targetSize, targetSize)
          const data = imageData.data
          const original = new Uint8ClampedArray(data)
          const amount = 0.7
          for (let y = 1; y < targetSize - 1; y++) {
            for (let x = 1; x < targetSize - 1; x++) {
              const idx = (y * targetSize + x) * 4
              for (let c = 0; c < 3; c++) {
                const center = original[idx + c]
                const top = original[((y - 1) * targetSize + x) * 4 + c]
                const bottom = original[((y + 1) * targetSize + x) * 4 + c]
                const left = original[(y * targetSize + (x - 1)) * 4 + c]
                const right = original[(y * targetSize + (x + 1)) * 4 + c]
                const blurred = (top + bottom + left + right) / 4
                data[idx + c] = Math.max(0, Math.min(255, center + amount * (center - blurred)))
              }
            }
          }
          ctx.putImageData(imageData, 0, 0)

          const dataUrl = canvas.toDataURL('image/jpeg', 0.98)
          resolve(dataUrl)
        } catch (err) { reject(err) }
      }
      img.onerror = () => reject(new Error('Gagal load gambar'))
      img.src = e.target?.result as string
    }
    reader.onerror = () => reject(new Error('Gagal baca file'))
    reader.readAsDataURL(file)
  })
}
