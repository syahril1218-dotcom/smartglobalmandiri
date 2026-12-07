'use client'
import { useState, useEffect, useCallback } from 'react'

interface ImageItem {
  id: string
  mime: string
  bytes: number
  width?: number | null
  height?: number | null
  source?: string | null
  refId?: string | null
  altText?: string | null
  caption?: string | null
  seoKeywordsList?: string | null
  seoKeywordsVisible?: boolean
  createdAt: string
}

export function AdminImages() {
  const [images, setImages] = useState<ImageItem[]>([])
  const [loading, setLoading] = useState(true)
  const [toggling, setToggling] = useState<string | null>(null)

  const fetchImages = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/images')
      const d = await res.json()
      setImages(d.images || [])
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchImages() }, [fetchImages])

  const toggleOne = async (id: string, visible: boolean) => {
    setToggling(id)
    try {
      await fetch('/api/seo-keywords/bulk-toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ segment: 'imageAsset', ids: [id], visible }),
      })
      setImages(prev => prev.map(im => im.id === id ? { ...im, seoKeywordsVisible: visible } : im))
    } finally {
      setToggling(null)
    }
  }

  const toggleAll = async (visible: boolean) => {
    if (!confirm(visible ? 'Tampilkan (unhide) ALL gambar keywords?' : 'Sembunyikan (hide) ALL gambar keywords?')) return
    const res = await fetch('/api/seo-keywords/bulk-toggle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ segment: 'imageAsset', visible }),
    })
    const d = await res.json()
    alert(`${d.updated} gambar di-${visible ? 'unhide' : 'hide'}`)
    fetchImages()
  }

  const visibleCount = images.filter(i => i.seoKeywordsVisible).length
  const hiddenCount = images.length - visibleCount

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => toggleAll(false)} className="text-xs bg-gray-600 hover:bg-gray-700 text-white px-3 py-1.5 rounded">
          Hide All Keywords ({hiddenCount} hidden)
        </button>
        <button onClick={() => toggleAll(true)} className="text-xs bg-purple-600 hover:bg-purple-700 text-white px-3 py-1.5 rounded">
          Show All Keywords ({visibleCount} visible)
        </button>
        <button onClick={fetchImages} className="text-xs border px-3 py-1.5 rounded">Refresh</button>
        <div className="text-sm text-gray-600 ml-auto">{images.length} gambar total</div>
      </div>

      <p className="text-xs text-gray-500 bg-blue-50 border border-blue-200 rounded p-2">
        💡 Setiap gambar punya ratusan keyword SEO (auto-generated dari alt/caption/source). Toggle <strong>visible</strong> untuk menampilkan keyword di halaman terkait (mis. ruang iklan showcase). Default: <strong>hidden</strong> untuk semua.
      </p>

      {loading ? (
        <div className="text-center py-8 text-gray-500">Memuat gambar...</div>
      ) : images.length === 0 ? (
        <div className="text-center py-8 text-gray-500">Tidak ada gambar di database.</div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left p-2">#</th>
                <th className="text-left p-2">Source / Ref</th>
                <th className="text-left p-2">Ukuran</th>
                <th className="text-left p-2">Keywords</th>
                <th className="text-left p-2">Dibuat</th>
                <th className="text-center p-2">Keywords Visible</th>
              </tr>
            </thead>
            <tbody>
              {images.map((im, i) => {
                const kwCount = im.seoKeywordsList?.split(',').filter(Boolean).length || 0
                return (
                  <tr key={im.id} className="border-t hover:bg-gray-50">
                    <td className="p-2 text-gray-500">{i + 1}</td>
                    <td className="p-2">
                      <span className="font-mono text-xs">{im.source || '-'}</span>
                      {im.altText && <div className="text-[10px] text-gray-500">alt: {im.altText.slice(0, 40)}</div>}
                      {im.refId && <div className="text-[10px] text-gray-400">ref: {im.refId.slice(0, 16)}</div>}
                    </td>
                    <td className="p-2 text-xs">
                      {(im.bytes / 1024).toFixed(0)} KB
                      {im.width && im.height && <div className="text-gray-400">{im.width}×{im.height}</div>}
                    </td>
                    <td className="p-2 text-xs">{kwCount} keyword</td>
                    <td className="p-2 text-xs text-gray-500">{new Date(im.createdAt).toLocaleDateString('id-ID')}</td>
                    <td className="p-2 text-center">
                      <button
                        disabled={toggling === im.id}
                        onClick={() => toggleOne(im.id, !im.seoKeywordsVisible)}
                        className={`text-xs px-2 py-1 rounded ${im.seoKeywordsVisible ? 'bg-purple-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
                      >
                        {toggling === im.id ? '⏳' : im.seoKeywordsVisible ? '👁 Visible' : '🚫 Hidden'}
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
  )
}
