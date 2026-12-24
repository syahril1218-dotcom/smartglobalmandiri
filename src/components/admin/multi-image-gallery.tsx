'use client'
import { useState } from 'react'
import { Upload, Trash2, Loader2, ImageIcon, Plus } from 'lucide-react'
import { compressImageFile, readUploadResponse, uploadErrorMessage } from '@/lib/image-client'

interface Props {
  value: string[]
  onChange: (urls: string[]) => void
  max?: number
}

/**
 * Multi-image gallery uploader untuk "Gambar Interaktif" (Premium)
 * Upload multiple images via /api/ruangiklan/upload
 * Returns array of URLs (HTTP or data URL)
 */
export function MultiImageGallery({ value, onChange, max = 6 }: Props) {
  const [uploading, setUploading] = useState(false)
  const urls = Array.isArray(value) ? value : []

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    const remaining = max - urls.length
    if (remaining <= 0) { alert(`Maksimal ${max} gambar`); return }
    const toUpload = Array.from(files).slice(0, remaining)
    setUploading(true)
    try {
      const newUrls: string[] = []
      const failed: string[] = []
      for (const file of toUpload) {
        if (!file.type.startsWith('image/')) continue
        if (file.size > 15 * 1024 * 1024) { alert(`${file.name} terlalu besar (max 15MB)`); continue }
        // Kompres di browser dulu (foto HP besar melewati batas body server bila dikirim mentah).
        const small = await compressImageFile(file)
        const formData = new FormData()
        formData.append('file', small)
        const res = await fetch('/api/ruangiklan/upload', { method: 'POST', body: formData })
        const data = await readUploadResponse(res)
        if (res.ok && data?.url) newUrls.push(data.url)
        else failed.push(`${file.name}: ${uploadErrorMessage(res, data)}`)
      }
      if (failed.length > 0) alert('Sebagian gambar gagal:\n' + failed.join('\n'))
      if (newUrls.length > 0) onChange([...urls, ...newUrls])
    } catch (e: any) {
      alert('Upload error: ' + e.message)
    } finally {
      setUploading(false)
    }
  }

  const removeAt = (idx: number) => {
    onChange(urls.filter((_, i) => i !== idx))
  }

  const addUrl = () => {
    const url = prompt('Paste URL gambar:')
    if (url && url.trim()) onChange([...urls, url.trim()])
  }

  return (
    <div className="space-y-2">
      {/* Thumbnails grid */}
      {urls.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {urls.map((url, idx) => (
            <div key={idx} className="relative group aspect-square rounded-lg overflow-hidden border border-gray-300 bg-gray-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="w-full h-full object-contain" />
              <button
                type="button"
                onClick={() => removeAt(idx)}
                className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition shadow-lg"
              >
                <Trash2 className="h-3 w-3" />
              </button>
              <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-[9px] px-1 py-0.5">
                Gambar {idx + 2}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload buttons */}
      <div className="flex gap-2">
        <label className="flex-1 flex items-center justify-center gap-1.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold py-2 rounded-lg cursor-pointer">
          {uploading ? (
            <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Uploading...</>
          ) : (
            <><Upload className="h-3.5 w-3.5" /> Upload Gambar Tambahan</>
          )}
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => { handleUpload(e.target.files); e.target.value = '' }}
            disabled={uploading || urls.length >= max}
          />
        </label>
        <button
          type="button"
          onClick={addUrl}
          disabled={urls.length >= max}
          className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-lg flex items-center gap-1 disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" /> URL
        </button>
      </div>

      {/* Status */}
      <div className="flex items-center justify-between text-[10px] text-gray-500">
        <span className="flex items-center gap-1">
          <ImageIcon className="h-3 w-3" /> {urls.length} / {max} gambar tambahan
        </span>
        {urls.length >= max && <span className="text-orange-600 font-bold">Maksimal tercapai</span>}
      </div>

      {/* Main image note */}
      <p className="text-[10px] text-gray-400 bg-gray-50 rounded p-1.5">
        💡 Gambar utama diupload di section "Data Produk". Gallery ini untuk gambar tambahan (sudut lain, detail, packaging, dll).
      </p>
    </div>
  )
}
