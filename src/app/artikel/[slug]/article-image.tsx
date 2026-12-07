'use client'

import { useState, useEffect } from 'react'
import { X, ZoomIn } from 'lucide-react'

export function ArticleImage({ src, alt }: { src: string; alt: string }) {
  const [zoomed, setZoomed] = useState(false)

  useEffect(() => {
    if (zoomed) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [zoomed])

  return (
    <>
      {/* Normal image — bisa diklik untuk zoom */}
      <div
        className="w-full bg-gray-50 flex items-center justify-center p-2 cursor-pointer group relative"
        style={{ maxHeight: '500px', minHeight: '300px' }}
        onClick={() => setZoomed(true)}
      >
        <img
          src={src}
          alt={alt}
          className="max-h-[480px] w-auto max-w-full object-contain rounded-lg transition-transform duration-300 group-hover:scale-[1.02]"
        />
        {/* Zoom icon overlay */}
        <div className="absolute top-3 right-3 bg-black/50 text-white rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <ZoomIn className="h-4 w-4" />
        </div>
        <p className="absolute bottom-2 left-0 right-0 text-center text-[10px] text-gray-400">
          🔍 Klik gambar untuk perbesar
        </p>
      </div>

      {/* Full screen zoom overlay */}
      {zoomed && (
        <div
          className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4 animate-slide-up"
          onClick={() => setZoomed(false)}
        >
          {/* Close button */}
          <button
            onClick={() => setZoomed(false)}
            className="absolute top-4 right-4 z-10 h-12 w-12 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors"
            aria-label="Tutup"
          >
            <X className="h-6 w-6" />
          </button>

          {/* Full screen image */}
          <img
            src={src}
            alt={alt}
            className="max-h-[90vh] max-w-[90vw] object-contain rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />

          {/* Back to normal button */}
          <button
            onClick={() => setZoomed(false)}
            className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-white text-gray-900 font-semibold px-6 py-2.5 rounded-full text-sm hover:bg-gray-100 transition-colors shadow-lg flex items-center gap-2"
          >
            <X className="h-4 w-4" />
            Kembali ke Ukuran Normal
          </button>
        </div>
      )}
    </>
  )
}
