'use client'
import { useState, useRef } from 'react'
import { Upload, Sparkles, RotateCw, RotateCcw, Check, X, Loader2,
  ImageIcon, Wand2, Crop, ZoomIn, AlertCircle
} from 'lucide-react'
import { compressImageFile, readUploadResponse, uploadErrorMessage } from '@/lib/image-client'
import { parseResponseSafe } from '@/lib/json-safe'

interface Props {
  initialUrl?: string | null
  initialRotation?: number
  initialAspect?: string
  isPremium: boolean
  onSave: (data: { url: string; rotation: number; aspect: string; aiEnhanced: boolean }) => void
  onClose: () => void
}

const ASPECTS = [
  { id: '1:1', label: 'Square', w: 1, h: 1 },
  { id: '4:3', label: 'Landscape', w: 4, h: 3 },
  { id: '16:9', label: 'Wide', w: 16, h: 9 },
  { id: '3:4', label: 'Portrait', w: 3, h: 4 },
]

export function ImageEditor({ initialUrl, initialRotation = 0, initialAspect = '1:1', isPremium, onSave, onClose }: Props) {
  const [url, setUrl] = useState(initialUrl || '')
  const [rotation, setRotation] = useState(initialRotation || 0)
  const [aspect, setAspect] = useState(initialAspect || '1:1')
  const [aiEnhanced, setAiEnhanced] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [enhancing, setEnhancing] = useState(false)
  const [error, setError] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const aspectObj = ASPECTS.find(a => a.id === aspect) || ASPECTS[0]

  const handleFile = async (file: File) => {
    setError(''); setUploading(true)
    try {
      if (!file.type.startsWith('image/')) { setError('File harus gambar'); return }
      if (file.size > 15 * 1024 * 1024) { setError('Gambar terlalu besar (max 15MB). Foto HP biasanya 3-8MB — otomatis dikecilkan dulu.'); return }
      // Kompres di browser: foto HP 8-12MB menjadi ±200-400KB → aman dari batas body server.
      const small = await compressImageFile(file)
      const formData = new FormData()
      formData.append('file', small)
      const res = await fetch('/api/ruangiklan/upload', { method: 'POST', body: formData })
      const data = await readUploadResponse(res)
      if (!res.ok || !data?.url) throw new Error(uploadErrorMessage(res, data))
      setUrl(data.url)
      setAiEnhanced(false)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setUploading(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) handleFile(file)
  }

  const handleAIEnhance = async () => {
    if (!url) { setError('Upload gambar dulu'); return }
    setError(''); setEnhancing(true)
    try {
      const res = await fetch('/api/ruangiklan/ai-enhance-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl: url.startsWith('data:') ? undefined : url, imageBase64: url.startsWith('data:') ? url.split(',')[1] : undefined }),
      })
      const data = await parseResponseSafe(res)
      if (!data) throw new Error('Server tidak membalas JSON (HTTP ' + res.status + ')')
      if (!res.ok) throw new Error(data.error || 'AI enhance gagal')
      if (data.fallback) {
        setError('AI SDK tidak tersedia, gambar tetap dipakai apa adanya')
        return
      }
      setUrl(data.enhancedUrl)
      setAiEnhanced(true)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setEnhancing(false)
    }
  }

  const handleRotate = (dir: 'cw' | 'ccw') => {
    setRotation(prev => {
      const next = dir === 'cw' ? prev + 90 : prev - 90
      return ((next % 360) + 360) % 360
    })
  }

  const handleSave = () => {
    if (!url) { setError('Upload gambar dulu'); return }
    onSave({ url, rotation, aspect, aiEnhanced })
  }

  return (
    <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl my-4">
        <div className="sticky top-0 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-5 py-3 flex items-center justify-between rounded-t-2xl z-10">
          <h2 className="font-black text-base sm:text-lg flex items-center gap-2">
            <ImageIcon className="h-5 w-5" /> Image Editor
          </h2>
          <button onClick={onClose} className="text-white/80 hover:text-white text-2xl leading-none">×</button>
        </div>

        <div className="p-4 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg p-2 flex items-center gap-2">
              <AlertCircle className="h-4 w-4" /> {error}
            </div>
          )}

          {/* Preview Area */}
          <div className="bg-gray-100 rounded-xl p-4">
            <div 
              className="mx-auto bg-white border-2 border-dashed border-gray-300 rounded-lg overflow-hidden relative flex items-center justify-center"
              style={{ 
                aspectRatio: `${aspectObj.w} / ${aspectObj.h}`,
                maxHeight: '320px',
                maxWidth: '100%',
              }}
            >
              {url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img 
                  src={url} 
                  alt="Preview" 
                  className="max-w-full max-h-full object-contain transition-transform"
                  style={{ transform: `rotate(${rotation}deg)` }}
                />
              ) : dragOver ? (
                <div className="text-center text-purple-600 p-8">
                  <Upload className="h-12 w-12 mx-auto mb-2" />
                  <p className="text-sm font-bold">Drop gambar di sini</p>
                </div>
              ) : (
                <div className="text-center text-gray-400 p-8">
                  <ImageIcon className="h-12 w-12 mx-auto mb-2" />
                  <p className="text-sm">Preview gambar akan muncul di sini</p>
                </div>
              )}
              {aiEnhanced && (
                <span className="absolute top-2 right-2 bg-purple-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Sparkles className="h-3 w-3" /> AI Enhanced
                </span>
              )}
            </div>

            {/* Rotation indicator */}
            {url && (
              <div className="text-center mt-2 text-xs text-gray-600">
                Rotasi: <strong className="text-purple-600">{rotation}°</strong> · Aspect: <strong className="text-purple-600">{aspect}</strong>
              </div>
            )}
          </div>

          {/* Upload buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold py-2.5 rounded-lg flex items-center justify-center gap-1.5"
            >
              {uploading ? <><Loader2 className="h-4 w-4 animate-spin" /> Uploading...</> : <><Upload className="h-4 w-4" /> Ambil dari PC</>}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = '' }}
            />
            <button
              onClick={handleAIEnhance}
              disabled={enhancing || !url}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:opacity-90 disabled:opacity-50 text-white text-xs font-bold py-2.5 rounded-lg flex items-center justify-center gap-1.5"
            >
              {enhancing ? <><Loader2 className="h-4 w-4 animate-spin" /> AI Enhancing...</> : <><Wand2 className="h-4 w-4" /> AI Full HD ✨</>}
            </button>
          </div>

          {/* Drop zone hint */}
          <div 
            onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            className="border border-dashed border-gray-300 rounded-lg p-2 text-center text-[11px] text-gray-500"
          >
            💡 Atau drag & drop gambar ke area preview
          </div>

          {/* Rotation Control */}
          {url && (
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="text-xs font-bold text-gray-700 mb-2 flex items-center gap-1">
                <RotateCw className="h-3.5 w-3.5" /> Rotasi 360°
              </div>
              <div className="flex items-center gap-2 mb-2">
                <button onClick={() => handleRotate('ccw')} className="bg-white border border-gray-300 hover:bg-gray-100 rounded-lg p-2">
                  <RotateCcw className="h-4 w-4" />
                </button>
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={rotation}
                  onChange={(e) => setRotation(Number(e.target.value))}
                  className="flex-1 accent-purple-600"
                />
                <button onClick={() => handleRotate('cw')} className="bg-white border border-gray-300 hover:bg-gray-100 rounded-lg p-2">
                  <RotateCw className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {[0, 90, 180, 270].map(deg => (
                  <button
                    key={deg}
                    onClick={() => setRotation(deg)}
                    className={`text-[10px] font-bold py-1 rounded ${rotation === deg ? 'bg-purple-600 text-white' : 'bg-white border border-gray-300 text-gray-600'}`}
                  >
                    {deg}°
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Aspect Ratio */}
          {url && (
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="text-xs font-bold text-gray-700 mb-2 flex items-center gap-1">
                <Crop className="h-3.5 w-3.5" /> Aspect Ratio (Proporsional)
              </div>
              <div className="grid grid-cols-4 gap-1">
                {ASPECTS.map(a => (
                  <button
                    key={a.id}
                    onClick={() => setAspect(a.id)}
                    className={`text-[10px] font-bold py-1.5 rounded ${aspect === a.id ? 'bg-purple-600 text-white' : 'bg-white border border-gray-300 text-gray-600'}`}
                  >
                    {a.id}<br/><span className="text-[9px] opacity-80">{a.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* URL display (if external) */}
          {url && !url.startsWith('data:') && (
            <div className="bg-gray-50 rounded-lg p-2 text-[10px] text-gray-600 truncate">
              URL: <a href={url} target="_blank" className="text-blue-600 hover:underline">{url}</a>
            </div>
          )}

          {/* Premium info */}
          {!isPremium && (
            <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border border-orange-200 rounded-lg p-2 text-[10px] text-orange-700 flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5" /> Upgrade Premium untuk: video produk, custom backlink, 8 gambar gallery, scheduled publish
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white border-t p-3 flex gap-2">
          <button onClick={onClose} className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-bold text-sm hover:bg-gray-50">
            Batal
          </button>
          <button
            onClick={handleSave}
            disabled={!url}
            className="flex-1 px-4 py-2.5 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold text-sm hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Check className="h-4 w-4" /> Simpan Gambar
          </button>
        </div>
      </div>
    </div>
  )
}
