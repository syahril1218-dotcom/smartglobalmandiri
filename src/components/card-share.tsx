'use client'
import { useState } from 'react'
import { Share2 } from 'lucide-react'
import { ShareLinks } from './share-links'

/**
 * CardShare — tombol share kecil untuk product card.
 * Membuka popover berisi ShareLinks (WA/FB/X/Telegram/Copy).
 * Tombol ini ditempatkan sebagai SAUDARA (sibling) dari <a> kartu, BUKAN di dalamnya,
 * supaya tidak ada elemen interaktif bersarang di dalam <a> (valid HTML) dan klik share
 * tidak memicu navigasi kartu.
 */
export function CardShare({ url, text }: { url: string; text: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <button
        type="button"
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(o => !o) }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        className="flex items-center gap-0.5 text-[9px] font-bold text-gray-600 hover:text-indigo-700 bg-white/90 hover:bg-indigo-50 px-1.5 py-0.5 rounded-full border border-gray-200 shadow-sm transition-colors"
        aria-label={`Bagikan ${text}`}
        aria-expanded={open}
      >
        <Share2 className="h-3 w-3" /> Share
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(false) }} />
          <div
            className="absolute bottom-full right-0 mb-1 z-50 bg-white rounded-xl shadow-2xl border border-gray-200 p-2"
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <ShareLinks url={url} text={text} size="sm" />
          </div>
        </>
      )}
    </div>
  )
}
