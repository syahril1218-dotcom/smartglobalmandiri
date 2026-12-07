'use client'
import { useState } from 'react'
import { MessageCircle, Facebook, Twitter, Send, Link2, Check } from 'lucide-react'

/**
 * ShareLinks — baris tombol share ke medsos (WA, Facebook, X/Twitter, Telegram, Copy link).
 * Pakai URL absolut supaya link share mengarah ke halaman yang benar.
 */
export function ShareLinks({ url, text, size = 'md' }: { url: string; text: string; size?: 'sm' | 'md' }) {
  const [copied, setCopied] = useState(false)
  const e = encodeURIComponent
  // WA: kalau text sudah mengandung url (mis. copy marketing yang inline link),
  // jangan append url lagi — cukup text-nya saja, supaya link tidak muncul dobel.
  const wa = `https://wa.me/?text=${e(text.includes(url) ? text : text + '\n' + url)}`
  const fb = `https://www.facebook.com/sharer/sharer.php?u=${e(url)}`
  const x = `https://twitter.com/intent/tweet?text=${e(text)}&url=${e(url)}`
  const tg = `https://t.me/share/url?url=${e(url)}&text=${e(text)}`
  const sz = size === 'sm' ? 'h-7 w-7' : 'h-9 w-9'
  const ic = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'
  const base = `${sz} flex items-center justify-center rounded-full transition-transform hover:scale-110`

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch {}
  }

  return (
    <div className="flex items-center gap-1.5">
      <a href={wa} target="_blank" rel="noopener noreferrer" className={`${base} bg-green-500 text-white hover:bg-green-600`} aria-label="Bagikan ke WhatsApp" title="WhatsApp">
        <MessageCircle className={ic} />
      </a>
      <a href={fb} target="_blank" rel="noopener noreferrer" className={`${base} bg-blue-600 text-white hover:bg-blue-700`} aria-label="Bagikan ke Facebook" title="Facebook">
        <Facebook className={ic} />
      </a>
      <a href={x} target="_blank" rel="noopener noreferrer" className={`${base} bg-gray-900 text-white hover:bg-black`} aria-label="Bagikan ke X" title="X / Twitter">
        <Twitter className={ic} />
      </a>
      <a href={tg} target="_blank" rel="noopener noreferrer" className={`${base} bg-sky-500 text-white hover:bg-sky-600`} aria-label="Bagikan ke Telegram" title="Telegram">
        <Send className={ic} />
      </a>
      <button onClick={copy} className={`${base} bg-gray-200 text-gray-700 hover:bg-gray-300`} aria-label="Salin link" title="Salin link">
        {copied ? <Check className={ic} /> : <Link2 className={ic} />}
      </button>
    </div>
  )
}

/**
 * PageShareBar — bar share level halaman (dengan label).
 * Dipakai di hero /ruangiklan dan /ruangiklan/pasang-iklan.
 */
export function PageShareBar({ url, text, label = 'Bagikan halaman ini', light = false }: {
  url: string
  text: string
  label?: string
  light?: boolean // true kalau di hero gelap (label putih)
}) {
  return (
    <div className="flex items-center gap-2 flex-wrap justify-center">
      <span className={`text-xs font-semibold ${light ? 'text-white/90' : 'text-gray-600'}`}>{label}:</span>
      <ShareLinks url={url} text={text} />
    </div>
  )
}
