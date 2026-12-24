'use client'

import { useEffect, useState, useCallback } from 'react'
import { Plus, Search, Pencil, Trash2, Loader2, Eye, Newspaper, Upload, Image as ImageIcon } from 'lucide-react'
import { parseResponseSafe, friendlyResponseError } from '@/lib/json-safe'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { formatDateTime } from '@/lib/format'
import { toast } from 'sonner'

export function AdminArticles() {
  const [articles, setArticles] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<any | null>(null)
  const [showForm, setShowForm] = useState(false)

  const fetchArticles = useCallback(async () => {
    setLoading(true)
    const res = await fetch('/api/articles?limit=100&published=all')
    const data = await res.json()
    setArticles(data.articles || [])
    setLoading(false)
  }, [])

  useEffect(() => {
    let mounted = true
    ;(async () => {
      const res = await fetch('/api/articles?limit=100&published=all')
      const data = await res.json()
      if (mounted) {
        setArticles(data.articles || [])
        setLoading(false)
      }
    })()
    return () => { mounted = false }
  }, [])

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus artikel ini?')) return
    await fetch(`/api/articles/${id}`, { method: 'DELETE' })
    fetchArticles()
    toast.success('Artikel dihapus')
  }

  const filtered = articles.filter(a =>
    a.title.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-3">
      <div className="bg-white rounded-xl p-3 shadow-sm flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari artikel..." className="pl-8 h-9" />
        </div>
        <Button onClick={() => { setEditing(null); setShowForm(true) }} className="bg-brand hover:bg-brand-dark text-white h-9">
          <Plus className="h-4 w-4 mr-1" /> Tambah Artikel
        </Button>
        <button onClick={async () => {
          if (!confirm('Sembunyikan (hide) ALL artikel keywords?')) return
          const res = await fetch('/api/seo-keywords/bulk-toggle', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ segment: 'article', visible: false }) })
          const d = await res.json(); alert(`${d.updated} artikel di-hide`); fetchArticles()
        }} className="text-xs bg-gray-600 hover:bg-gray-700 text-white px-2 py-1 rounded">Hide All Keywords</button>
        <button onClick={async () => {
          if (!confirm('Tampilkan (unhide) ALL artikel keywords?')) return
          const res = await fetch('/api/seo-keywords/bulk-toggle', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ segment: 'article', visible: true }) })
          const d = await res.json(); alert(`${d.updated} artikel di-unhide`); fetchArticles()
        }} className="text-xs bg-purple-600 hover:bg-purple-700 text-white px-2 py-1 rounded">Show All Keywords</button>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs text-gray-600">
              <tr>
                <th className="text-left p-3 font-medium">Judul</th>
                <th className="text-left p-3 font-medium hidden sm:table-cell">Kategori</th>
                <th className="text-center p-3 font-medium hidden sm:table-cell">Views</th>
                <th className="text-center p-3 font-medium">Status</th>
                <th className="text-left p-3 font-medium hidden md:table-cell">Tanggal</th>
                <th className="text-center p-3 font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="text-center py-8 text-gray-400"><Loader2 className="h-5 w-5 animate-spin mx-auto" /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-8 text-gray-400">
                  <Newspaper className="h-8 w-8 mx-auto mb-2 opacity-30" />
                  Belum ada artikel. Klik "Tambah Artikel" untuk membuat.
                </td></tr>
              ) : filtered.map(a => (
                <tr key={a.id} className="border-t hover:bg-gray-50">
                  <td className="p-3">
                    <div className="font-medium text-gray-900 truncate max-w-[250px]">{a.title}</div>
                    {a.excerpt && <div className="text-[10px] text-gray-500 truncate max-w-[250px]">{a.excerpt}</div>}
                  </td>
                  <td className="p-3 hidden sm:table-cell">
                    <span className="bg-blue-100 text-blue-700 text-[10px] px-2 py-0.5 rounded">{a.category}</span>
                  </td>
                  <td className="p-3 text-center text-xs">
                    <span className="flex items-center justify-center gap-0.5">
                      <Eye className="h-3 w-3 text-blue-500" /> {a.viewCount || 0}
                    </span>
                  </td>
                  <td className="p-3 text-center">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${a.isPublished ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {a.isPublished ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td className="p-3 hidden md:table-cell text-xs text-gray-500">{formatDateTime(a.publishedAt)}</td>
                  <td className="p-3">
                    <div className="flex items-center justify-center gap-1">
                      <button onClick={() => { setEditing(a); setShowForm(true) }} className="h-7 w-7 rounded hover:bg-blue-50 text-blue-600 flex items-center justify-center">
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => handleDelete(a.id)} className="h-7 w-7 rounded hover:bg-red-50 text-red-600 flex items-center justify-center">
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
        <ArticleForm
          article={editing}
          onClose={() => { setShowForm(false); setEditing(null) }}
          onSaved={() => { setShowForm(false); setEditing(null); fetchArticles() }}
        />
      )}
    </div>
  )
}

function ArticleForm({ article, onClose, onSaved }: { article: any | null; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    title: article?.title || '',
    content: article?.content || '',
    excerpt: article?.excerpt || '',
    imageUrl: article?.imageUrl || '',
    category: article?.category || 'News',
    tags: article?.tags || '',
    seoTitle: article?.seoTitle || '',
    seoDescription: article?.seoDescription || '',
    seoKeywordsList: article?.seoKeywordsList || '',
    seoKeywordsVisible: article?.seoKeywordsVisible || false,
    isPublished: article?.isPublished !== false,
  })
  const [saving, setSaving] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiTopic, setAiTopic] = useState('')
  const [uploading, setUploading] = useState(false)

  // Upload image from PC — same logic as product form (auto-resize + sharpen)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      alert('❌ File harus berupa gambar (JPG, PNG, WebP)')
      e.target.value = ''
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      alert('❌ Ukuran file maksimal 10MB.')
      e.target.value = ''
      return
    }
    setUploading(true)
    try {
      const dataUrl = await processImageClientSide(file)
      setForm(prev => ({ ...prev, imageUrl: dataUrl }))
      alert(`✅ Gambar berhasil dioptimasi!\n\n• Tampil menyeluruh (tidak terpotong)\n• Full HD (300-800px, quality 98%)\n• Sharpening diterapkan (lebih tajam)\n• 360° rotation siap pakai`)
    } catch (err: any) {
      alert('❌ Error: ' + err.message)
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const generateArticle = async () => {
    const topic = aiTopic.trim() || form.title.trim()
    if (!topic) {
      alert('❌ Isi Topik Artikel dulu di field AI, atau isi Judul manual lalu klik Generate AI')
      return
    }
    setAiLoading(true)
    try {
      const res = await fetch('/api/ai/article-content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          category: form.category,
          keywords: form.tags,
        }),
      })
      const data = await parseResponseSafe(res)
      if (!data) {
        alert('❌ ' + friendlyResponseError(res, null, 'Server tidak membalas JSON — coba lagi sebentar'))
        return
      }
      if (!res.ok) {
        alert('❌ ' + friendlyResponseError(res, data, 'Gagal generate artikel'))
        return
      }
      setForm(prev => ({
        ...prev,
        title: data.title || prev.title,
        content: data.content || prev.content,
        excerpt: data.excerpt || prev.excerpt,
        tags: data.tags || prev.tags,
        seoTitle: data.seoTitle || prev.seoTitle,
        seoDescription: data.seoDescription || prev.seoDescription,
      }))
      if (data._fallback) {
        alert('✨ Artikel berhasil di-generate!\n\nField yang terisi:\n• Judul, Konten, Excerpt\n• Tags, SEO Title, SEO Description\n\nReview dulu sebelum simpan. Anda bisa edit manual.')
      } else {
        alert('✨ Artikel berhasil di-generate AI!\n\nField yang terisi:\n• Judul, Konten, Excerpt\n• Tags, SEO Title, SEO Description\n\nReview dulu sebelum simpan.')
      }
    } catch (e: any) {
      alert('❌ Error: ' + e.message)
    } finally {
      setAiLoading(false)
    }
  }

  const submit = async () => {
    if (!form.title || !form.content) { toast.error('Title & content wajib diisi'); return }
    setSaving(true)
    try {
      const method = article ? 'PATCH' : 'POST'
      const url = article ? `/api/articles/${article.id}` : '/api/articles'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) throw new Error('Gagal')
      toast.success(article ? 'Artikel diupdate' : 'Artikel ditambahkan')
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
          <DialogTitle>{article ? 'Edit Artikel' : 'Tambah Artikel Baru'}</DialogTitle>
        </DialogHeader>

        {/* AI Generate Section */}
        <div className="bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-lg p-3 mb-3">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm">🤖</span>
            <h4 className="font-bold text-xs text-purple-900">AI Article Generator</h4>
          </div>
          <div className="flex gap-2">
            <Input
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              placeholder="Ketik topik artikel, misal: 'Tips memilih CCTV untuk rumah'"
              className="flex-1 text-xs"
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); generateArticle() } }}
            />
            <button
              type="button"
              onClick={generateArticle}
              disabled={aiLoading}
              className="flex items-center gap-1 text-[10px] bg-gradient-to-r from-purple-600 to-pink-600 text-white px-3 py-1.5 rounded hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
            >
              {aiLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : '✨'}
              {aiLoading ? 'Generating...' : 'Generate AI'}
            </button>
          </div>
          <p className="text-[10px] text-purple-600 mt-1">
            💡 Ketik topik → klik Generate AI → semua field (judul, konten, SEO, tags) terisi otomatis!
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <Label className="text-xs">Judul *</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1" />
          </div>
          <div>
            <Label className="text-xs">Kategori</Label>
            <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="News">News</SelectItem>
                <SelectItem value="Promo">Promo</SelectItem>
                <SelectItem value="Tips">Tips</SelectItem>
                <SelectItem value="Tutorial">Tutorial</SelectItem>
                <SelectItem value="Review">Review</SelectItem>
                <SelectItem value="Info">Info</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Tags (pisah koma)</Label>
            <Input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="cctv, tips, bekasi" className="mt-1" />
          </div>
          <div className="sm:col-span-2">
            <Label className="text-xs">Excerpt (ringkasan singkat)</Label>
            <Input value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} placeholder="Ringkasan 1-2 kalimat..." className="mt-1" />
          </div>
          <div className="sm:col-span-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs flex items-center gap-1">
                <ImageIcon className="h-3 w-3" /> Gambar Artikel
              </Label>
              <label
                className="flex items-center gap-1 text-[10px] bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700 cursor-pointer"
              >
                {uploading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
                {uploading ? 'Uploading...' : 'Upload dari PC'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </div>
            <Input value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="Upload dari PC atau ketik URL gambar..." className="mt-1" />
            {form.imageUrl && (
              <img src={form.imageUrl} alt="Preview" className="mt-2 h-24 w-24 object-cover rounded border" />
            )}
            <p className="text-[10px] text-blue-600 mt-0.5">
              💡 Klik "Upload dari PC" untuk pilih gambar dari laptop. Full HD 300-800px + sharpening. Format: JPG/PNG/WebP, max 10MB.
            </p>
          </div>
          <div className="sm:col-span-2">
            <Label className="text-xs">Konten Artikel *</Label>
            <Textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} rows={8} className="mt-1 text-sm" placeholder="Tulis artikel di sini..." />
          </div>
          <div>
            <Label className="text-xs">SEO Title</Label>
            <Input value={form.seoTitle} onChange={(e) => setForm({ ...form, seoTitle: e.target.value })} className="mt-1" />
          </div>
          <div>
            <Label className="text-xs">SEO Description</Label>
            <Input value={form.seoDescription} onChange={(e) => setForm({ ...form, seoDescription: e.target.value })} className="mt-1" />
          </div>
          <div className="sm:col-span-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs">SEO Keywords List (ratusan keyword — hide/unhide)</Label>
              <button type="button" onClick={async () => {
                if (!form.title?.trim()) { alert('❌ Isi Title dulu'); return }
                try {
                  const res = await fetch('/api/seo-keywords/generate', {
                    method: 'POST', headers: {'Content-Type':'application/json'},
                    body: JSON.stringify({ segment: 'article', attrs: { title: form.title, category: form.category, tags: form.tags } })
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
              Tampilkan Keywords di halaman artikel (unhide)
            </label>
          </div>
          <div className="sm:col-span-2 flex items-center gap-2">
            <Switch checked={form.isPublished} onCheckedChange={(v) => setForm({ ...form, isPublished: v })} />
            <Label className="text-xs">Published (tampil di website)</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Batal</Button>
          <Button onClick={submit} disabled={saving} className="bg-brand hover:bg-brand-dark text-white">
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// Helper: Process image entirely client-side (same as product form)
// 1. Auto-pilih ukuran optimal (250/300/400/500/600)
// 2. Fit entire image (contain, NO crop — tampil menyeluruh)
// 3. Sharpen with unsharp mask
// 4. Return as data URL
async function processImageClientSide(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        try {
          const maxDim = Math.max(img.width, img.height)
          let targetSize: number
          if (maxDim <= 300) targetSize = 300
          else if (maxDim <= 400) targetSize = 400
          else if (maxDim <= 500) targetSize = 500
          else if (maxDim <= 600) targetSize = 600
          else targetSize = 800

          const canvas = document.createElement('canvas')
          canvas.width = targetSize
          canvas.height = targetSize
          const ctx = canvas.getContext('2d')
          if (!ctx) { reject(new Error('Canvas tidak didukung browser ini')); return }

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
                const sharpened = center + amount * (center - blurred)
                data[idx + c] = Math.max(0, Math.min(255, sharpened))
              }
            }
          }
          ctx.putImageData(imageData, 0, 0)

          const dataUrl = canvas.toDataURL('image/jpeg', 0.98)
          resolve(dataUrl)
        } catch (err) {
          reject(err)
        }
      }
      img.onerror = () => reject(new Error('Gagal load gambar. Coba gambar lain.'))
      img.src = e.target?.result as string
    }
    reader.onerror = () => reject(new Error('Gagal baca file.'))
    reader.readAsDataURL(file)
  })
}
