'use client'
import { useState, useEffect } from 'react'
import { X, Network, Loader2, Crown, Link2, CheckCircle2 } from 'lucide-react'

/**
 * DistributeModal — fitur Master-Slave produk antar website.
 *
 * Admin memilih website tujuan → produk master DISALIN ke situs tersebut sbg slave
 * (row sendiri, masterId → master). SEO+AI per slave di-generate dari dashboard
 * masing-masing supaya judul/isi iklan TIDAK SAMA antar situs (aman duplicate content).
 * Badge: 👑 MASTER (punya slave) / 🔗 SLAVE (menunjuk master).
 */
export const SITES: Array<{ id: 'sgm' | 'cariruang' | 'otohub' | 'ruangiklan'; label: string }> = [
  { id: 'sgm', label: 'SGM (Master Utama)' },
  { id: 'cariruang', label: 'CariRuang' },
  { id: 'otohub', label: 'OtoHub' },
  { id: 'ruangiklan', label: 'Ruang Iklan' },
]

export function DistributeModal({ open, sourceType, sourceId, sourceName, sourceSite, onClose, onDone }: {
  open: boolean
  sourceType: 'product' | 'iklan'
  sourceId: string
  sourceName: string
  sourceSite: 'sgm' | 'cariruang' | 'otohub' | 'ruangiklan'
  onClose: () => void
  onDone?: () => void
}) {
  const [selected, setSelected] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ created: Array<{ site: string; name: string }>; skipped: string[] } | null>(null)
  const [error, setError] = useState('')
  const [slaves, setSlaves] = useState<Array<{ site: string; name: string }>>([])

  useEffect(() => {
    if (!open) { setSelected([]); setResult(null); setError(''); setSlaves([]); return }
    // Muat slave yang sudah ada untuk master ini.
    fetch(`/api/products/distribute?masterId=${sourceId}`)
      .then(r => r.json())
      .then(d => {
        const list = [...(d.products || []), ...(d.iklan || [])].map((s: any) => ({ site: s.site, name: s.name }))
        setSlaves(list)
      })
      .catch(() => {})
  }, [open, sourceId])

  if (!open) return null

  const targets = SITES.filter(s => s.id !== sourceSite)

  const toggle = (id: string) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  const distribute = async () => {
    if (selected.length === 0) { setError('Pilih minimal 1 website tujuan'); return }
    setBusy(true); setError('')
    try {
      const res = await fetch('/api/products/distribute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sourceType, id: sourceId, targets: selected }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || 'Gagal distribusi')
      setResult({ created: d.created || [], skipped: d.skipped || [] })
      onDone?.()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 sticky top-0 bg-white">
          <div className="flex items-center gap-2 min-w-0">
            <Network className="h-4 w-4 text-indigo-600 flex-shrink-0" />
            <div className="min-w-0">
              <div className="font-black text-gray-900 text-sm">Tarik ke Website Lain</div>
              <div className="text-[10px] text-gray-500 truncate">{sourceName}</div>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><X className="h-4 w-4" /></button>
        </div>

        <div className="p-4 space-y-3">
          {!result && (
            <>
              <div className="text-[11px] bg-indigo-50 border border-indigo-100 rounded-lg p-2.5 text-gray-700 leading-relaxed">
                Produk disalin ke website tujuan sebagai <b>slave</b> (🔗) — muncul di semua website walau
                input sekali. Setelah ditarik, buka dashboard website tujuan untuk <b>generate SEO+AI sendiri</b>
                sehingga judul & isi iklan <b>tidak sama</b> antar website (aman dari duplicate content).
              </div>
              <div className="space-y-1.5">
                {targets.map(t => (
                  <label key={t.id} className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2 cursor-pointer hover:bg-gray-50">
                    <input type="checkbox" checked={selected.includes(t.id)} onChange={() => toggle(t.id)} className="accent-indigo-600" />
                    <span className="text-xs font-semibold text-gray-800">{t.label}</span>
                    {slaves.some(s => s.site === t.id) && (
                      <span className="ml-auto text-[10px] text-green-700 bg-green-50 border border-green-200 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                        <Link2 className="h-3 w-3" /> sudah ada
                      </span>
                    )}
                  </label>
                ))}
              </div>
              {slaves.length > 0 && (
                <div className="text-[10px] text-gray-500">Slave terdaftar: {slaves.map(s => SITES.find(x => x.id === s.site)?.label || s.site).join(', ')}</div>
              )}
              {error && <div className="text-[11px] text-red-600 bg-red-50 border border-red-200 rounded p-2">❌ {error}</div>}
              <button
                onClick={distribute}
                disabled={busy || selected.length === 0}
                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-black py-2.5 rounded-lg flex items-center justify-center gap-1.5"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Network className="h-3.5 w-3.5" />}
                Tarik ke {selected.length} website
              </button>
            </>
          )}

          {result && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-green-700 bg-green-50 border border-green-200 rounded-lg p-3">
                <CheckCircle2 className="h-4 w-4" />
                <span className="text-xs font-bold">Distribusi selesai!</span>
              </div>
              {result.created.length > 0 && (
                <div className="text-[11px] text-gray-700 space-y-1">
                  {result.created.map((c, i) => (
                    <div key={i} className="flex items-center gap-1.5">
                      <Link2 className="h-3 w-3 text-indigo-500" /> Slave dibuat di <b>{SITES.find(s => s.id === c.site)?.label || c.site}</b>: {c.name}
                    </div>
                  ))}
                </div>
              )}
              {result.skipped.length > 0 && (
                <div className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded p-2">
                  Dilewati (sudah ada / sama dgn sumber): {result.skipped.map(s => SITES.find(x => x.id === s)?.label || s).join(', ')}
                </div>
              )}
              <div className="text-[10px] text-gray-500 bg-gray-50 border border-gray-200 rounded p-2">
                Langkah berikutnya: buka dashboard <b>{result.created.map(c => SITES.find(s => s.id === c.site)?.label).join(' / ') || 'website tujuan'}</b> →
                edit produk slave → tab SEO → generate judul/deskripsi AI khusus website tsb.
              </div>
              <button onClick={onClose} className="w-full bg-gray-800 hover:bg-gray-900 text-white text-xs font-black py-2.5 rounded-lg">Selesai</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/** Badge master/slave kecil utk baris list dashboard. */
export function MasterSlaveBadge({ isMaster, isSlave }: { isMaster?: boolean; isSlave?: boolean }) {
  if (isSlave) return (
    <span className="inline-flex items-center gap-0.5 text-[9px] font-black text-sky-700 bg-sky-50 border border-sky-200 px-1 py-0.5 rounded" title="Slave — salinan dari produk master, SEO bisa di-edit di dashboard ini">
      <Link2 className="h-2.5 w-2.5" /> SLAVE
    </span>
  )
  if (isMaster) return (
    <span className="inline-flex items-center gap-0.5 text-[9px] font-black text-amber-700 bg-amber-50 border border-amber-200 px-1 py-0.5 rounded" title="Master — produk asal yang sudah ditarik ke website lain">
      <Crown className="h-2.5 w-2.5" /> MASTER
    </span>
  )
  return null
}
