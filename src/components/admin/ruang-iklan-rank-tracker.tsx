'use client'
import { useState, useEffect } from 'react'
import {
  Copy, Check, ExternalLink, Search, TrendingUp, Globe, Loader2,
  Crown, Star, AlertCircle, BarChart3, Zap, X
} from 'lucide-react'

interface Props {
  item: {
    id: string; slug: string; namaProduk: string
    isFeatured?: boolean; isPremium?: boolean
    googleIndexed?: boolean; googleRank?: number | null
    lastCheckedAt?: string | null; gscSubmittedAt?: string | null
    viewCount?: number; klikWaCount?: number; shareCount?: number
    seoJudul?: string | null
  }
  onClose: () => void
}

export function RankTrackerModal({ item, onClose }: Props) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState<string | null>(null)
  const [rankInput, setRankInput] = useState<string>(item.googleRank?.toString() || '')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadRankInfo()
  }, [])

  const loadRankInfo = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/ruangiklan/rank-tracking?id=${item.id}`)
      const d = await res.json()
      if (res.ok) setData(d)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(key)
      setTimeout(() => setCopied(null), 2000)
    } catch {}
  }

  const handleAction = async (action: string, value?: any) => {
    setSaving(true)
    try {
      const res = await fetch('/api/ruangiklan/rank-tracking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, action, value }),
      })
      const d = await res.json()
      if (action === 'mark-submitted' && d.indexNow) {
        const ok = d.indexNow.filter((r: any) => r.ok).length
        const total = d.indexNow.length
        const detail = d.indexNow.map((r: any) => `${r.engine}: ${r.ok ? '✅' : '❌'} ${r.message}`).join('\n')
        alert(`📡 Submit ke IndexNow: ${ok}/${total} engine OK\n\n${detail}\n\nIndexNow dipakai Bing/Yandex/Naver — crawl biasanya 8-24 jam.\nGoogle TIDAK memakai IndexNow: halaman ditemukan lewat sitemap/crawl (waktu tidak pasti). Untuk mempercepat: Search Console → URL Inspection → "Minta pengindeksan".\n\nStatus "Terindeks" tidak berubah karena submit ini.`)
      } else if (action === 'check-index') {
        if (d.indexed === true) alert('✅ Terdeteksi terindeks (cek site: di aplikasi — indikatif). Verifikasi resmi: Search Console → URL Inspection.')
        else if (d.indexed === false) alert('❌ Belum terdeteksi terindeks (cek site: — tidak selalu akurat). Percepat: Search Console → URL Inspection → "Minta pengindeksan"; Bing via IndexNow.')
        else alert('⚠️ Tidak bisa cek otomatis (Google block/captcha). Coba lagi nanti, atau cek manual via "Cek Index Google" (site: search) / Search Console.')
      }
      await loadRankInfo()
    } catch (e) {
      alert('Error: ' + e)
    } finally {
      setSaving(false)
    }
  }

  const handleSetRank = async () => {
    await handleAction('set-rank', rankInput)
  }

  const productUrl = data?.productUrl || `https://smartglobalmandiri.com/ruangiklan/${item.slug}`
  const score = data?.score || 0
  const scoreColor = score >= 70 ? 'text-green-600' : score >= 40 ? 'text-yellow-600' : 'text-red-600'
  const scoreBg = score >= 70 ? 'from-green-500 to-emerald-500' : score >= 40 ? 'from-yellow-500 to-orange-500' : 'from-red-500 to-rose-500'

  return (
    <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl my-4 max-h-[95vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-5 py-3 flex items-center justify-between rounded-t-2xl z-10">
          <h2 className="font-black text-base sm:text-lg flex items-center gap-2">
            <BarChart3 className="h-5 w-5" /> SEO Tools & Rank Tracker
          </h2>
          <button onClick={onClose} className="text-white/80 hover:text-white text-2xl leading-none">×</button>
        </div>

        <div className="p-4 space-y-4">
          {/* Product info */}
          <div className="bg-gray-50 rounded-xl p-3">
            <div className="flex items-start justify-between gap-2 mb-1">
              <h3 className="font-bold text-sm text-gray-900 line-clamp-2">{item.namaProduk}</h3>
              <div className="flex gap-1 flex-shrink-0">
                {item.isPremium && <span className="text-[9px] bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded-full font-bold flex items-center gap-0.5"><Crown className="h-2.5 w-2.5" />PREMIUM</span>}
                {item.isFeatured && !item.isPremium && <span className="text-[9px] bg-pink-100 text-pink-700 px-1.5 py-0.5 rounded-full font-bold flex items-center gap-0.5"><Star className="h-2.5 w-2.5" />FEATURED</span>}
              </div>
            </div>
            <p className="text-[10px] text-gray-500">Slug: {item.slug}</p>
          </div>

          {loading ? (
            <div className="text-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-indigo-600 mx-auto" />
              <p className="text-xs text-gray-500 mt-2">Memuat data rank...</p>
            </div>
          ) : (
            <>
              {/* === RANK SCORE === */}
              <div className={`bg-gradient-to-br ${scoreBg} rounded-xl p-4 text-white text-center`}>
                <div className="text-[10px] font-bold uppercase opacity-90 mb-1">Rank Score (SEO + Traffic)</div>
                <div className="text-5xl font-black">{score}<span className="text-xl opacity-80">/100</span></div>
                <div className="text-xs mt-1 opacity-90">
                  {score >= 70 ? '🟢 Excellent — siap rank Google' : score >= 40 ? '🟡 Good — perlu optimasi' : '🔴 Low — butuh SEO work'}
                </div>
              </div>

              {/* === PRODUCT URL COPY === */}
              <div className="border border-gray-200 rounded-xl p-3">
                <div className="text-xs font-bold text-gray-700 mb-2 flex items-center gap-1">
                  <Globe className="h-3.5 w-3.5" /> Link Produk (Copy & Submit ke Google)
                </div>
                <div className="flex gap-2">
                  <input
                    readOnly
                    value={productUrl}
                    className="flex-1 px-2 py-1.5 rounded-lg border border-gray-300 text-xs bg-gray-50 text-gray-700 font-mono"
                  />
                  <button
                    onClick={() => handleCopy(productUrl, 'url')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${copied === 'url' ? 'bg-green-600 text-white' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
                  >
                    {copied === 'url' ? <><Check className="h-3 w-3" /> Copied!</> : <><Copy className="h-3 w-3" /> Copy</>}
                  </button>
                </div>
                <a href={productUrl} target="_blank" className="text-[10px] text-blue-600 hover:underline mt-1 inline-flex items-center gap-0.5">
                  <ExternalLink className="h-3 w-3" /> Buka link produk
                </a>
              </div>

              {/* === GOOGLE SEARCH CONSOLE TOOLS === */}
              <div className="border border-purple-200 rounded-xl p-3 bg-purple-50">
                <div className="text-xs font-bold text-purple-800 mb-2 flex items-center gap-1">
                  <TrendingUp className="h-3.5 w-3.5" /> Google Search Console Optimization
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <a href={data?.gscLinks?.submitUrl} target="_blank" className="bg-white border border-purple-200 rounded-lg p-2 text-xs hover:border-purple-400 flex items-center gap-1.5">
                    <Zap className="h-3.5 w-3.5 text-purple-600 flex-shrink-0" />
                    <div><div className="font-bold text-gray-900">Submit URL ke Google</div><div className="text-[9px] text-gray-500">GSC URL Inspection</div></div>
                  </a>
                  <a href={data?.gscLinks?.siteSearch} target="_blank" className="bg-white border border-purple-200 rounded-lg p-2 text-xs hover:border-purple-400 flex items-center gap-1.5">
                    <Search className="h-3.5 w-3.5 text-blue-600 flex-shrink-0" />
                    <div><div className="font-bold text-gray-900">Cek Index Google</div><div className="text-[9px] text-gray-500">site: search</div></div>
                  </a>
                  <a href={data?.gscLinks?.productSearch} target="_blank" className="bg-white border border-purple-200 rounded-lg p-2 text-xs hover:border-purple-400 flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5 text-green-600 flex-shrink-0" />
                    <div><div className="font-bold text-gray-900">Cari di Google</div><div className="text-[9px] text-gray-500">Cek ranking keyword</div></div>
                  </a>
                  {/* Tombol "Ping Sitemap" lama → URL google.com/ping sudah dipensiunkan Google (2023).
                      Ganti: buka Search Console (laporan Sitemaps ada di sana). */}
                  <a href={data?.gscLinks?.searchConsole} target="_blank" className="bg-white border border-purple-200 rounded-lg p-2 text-xs hover:border-purple-400 flex items-center gap-1.5">
                    <BarChart3 className="h-3.5 w-3.5 text-orange-600 flex-shrink-0" />
                    <div><div className="font-bold text-gray-900">Search Console</div><div className="text-[9px] text-gray-500">Sitemap &amp; indeks resmi</div></div>
                  </a>
                </div>
                <a href={data?.gscLinks?.bingSubmit} target="_blank" className="text-[10px] text-purple-600 hover:underline mt-2 inline-flex items-center gap-0.5">
                  <ExternalLink className="h-3 w-3" /> Bing Webmaster Tools →
                </a>
              </div>

              {/* === RANK TRACKING STATUS === */}
              <div className="border border-gray-200 rounded-xl p-3">
                <div className="text-xs font-bold text-gray-700 mb-2 flex items-center gap-1">
                  <BarChart3 className="h-3.5 w-3.5" /> Status Rank Tracking
                </div>

                {/* Index status — indikatif: hasil cek "site:" di aplikasi (bisa terblokir/captcha) atau tanda manual
                    admin. BUKAN data resmi Google — bukti resmi = Search Console → URL Inspection. */}
                <div className="flex items-center justify-between py-2 border-b border-gray-100">
                  <div className="text-xs">
                    <div className="font-bold text-gray-900">Status Terindeks (indikatif)</div>
                    <div className="text-[10px] text-gray-500">
                      {data?.googleIndexed ? '✅ Terdeteksi terindeks (cek site: / tanda manual)' : '❌ Belum terdeteksi terindeks'}
                    </div>
                  </div>
                  <button
                    onClick={() => handleAction('mark-indexed', !data?.googleIndexed)}
                    disabled={saving}
                    title="Tanda manual admin — catatan internal, bukan perintah ke Google."
                    className={`text-[10px] font-bold px-2 py-1 rounded ${data?.googleIndexed ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600 hover:bg-green-50'}`}
                  >
                    {data?.googleIndexed ? '✓ Tandai belum' : 'Tandai terindeks'}
                  </button>
                </div>

                {/* Rank position */}
                <div className="flex items-center justify-between py-2 border-b border-gray-100">
                  <div className="text-xs">
                    <div className="font-bold text-gray-900">Posisi Rank Google</div>
                    <div className="text-[10px] text-gray-500">
                      {data?.googleRank ? `Posisi #${data.googleRank}` : 'Belum di-set'}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <input
                      type="number"
                      value={rankInput}
                      onChange={(e) => setRankInput(e.target.value)}
                      placeholder="#"
                      className="w-16 px-2 py-1 rounded border border-gray-300 text-xs"
                    />
                    <button
                      onClick={handleSetRank}
                      disabled={saving}
                      className="text-[10px] bg-indigo-600 text-white font-bold px-2 py-1 rounded hover:bg-indigo-700"
                    >
                      Set
                    </button>
                  </div>
                </div>

                {/* Last checked */}
                <div className="flex items-center justify-between py-2 border-b border-gray-100">
                  <div className="text-xs">
                    <div className="font-bold text-gray-900">Terakhir Dicek</div>
                    <div className="text-[10px] text-gray-500">
                      {data?.lastCheckedAt ? new Date(data.lastCheckedAt).toLocaleString('id-ID') : 'Belum pernah'}
                    </div>
                  </div>
                  <button
                    onClick={() => handleAction('check-index')}
                    disabled={saving}
                    className="text-[10px] bg-blue-100 text-blue-700 font-bold px-2 py-1 rounded hover:bg-blue-200"
                  >
                    {saving ? '⏳ Cek...' : '🔍 Cek Index'}
                  </button>
                </div>

                {/* Submit ke IndexNow (Bing/Yandex) — REAL ping, bukan cuma flag */}
                <div className="flex items-center justify-between py-2">
                  <div className="text-xs">
                    <div className="font-bold text-gray-900">Submit ke IndexNow (Bing/Yandex)</div>
                    <div className="text-[10px] text-gray-500">
                      {data?.gscSubmittedAt ? `Terakhir submit: ${new Date(data.gscSubmittedAt).toLocaleString('id-ID')}` : 'Belum submit'}
                    </div>
                  </div>
                  <button
                    onClick={() => handleAction('mark-submitted')}
                    disabled={saving}
                    className="text-[10px] bg-purple-100 text-purple-700 font-bold px-2 py-1 rounded hover:bg-purple-200"
                  >
                    {saving ? '⏳ Submit...' : '📡 Submit'}
                  </button>
                </div>
              </div>

              {/* === SEO CHECKLIST === */}
              <div className="border border-gray-200 rounded-xl p-3">
                <div className="text-xs font-bold text-gray-700 mb-2">📋 SEO Checklist</div>
                <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                  {data?.seoChecklist && Object.entries(data.seoChecklist).map(([key, val]: any) => (
                    <div key={key} className={`flex items-center gap-1 ${val ? 'text-green-600' : 'text-gray-400'}`}>
                      {val ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />} {key}
                    </div>
                  ))}
                </div>
              </div>

              {/* === INFO: cara indexing tanpa kuota GSC === */}
              <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-[10px] text-amber-900">
                <div className="font-bold mb-1">💡 Cara mempercepat indeks Google:</div>
                <ol className="list-decimal ml-4 space-y-0.5">
                  <li><b>Submit ke IndexNow</b> (tombol di atas) → ping Bing/Yandex/Naver real-time. Bing biasanya crawl 8-24 jam. <u>Google tidak memakai IndexNow.</u></li>
                  <li><b>Google</b> menemukan halaman lewat sitemap (sitemap-iklan.xml) + tautan dari halaman lain. Waktunya tidak pasti (hari sampai minggu), tergantung crawl &amp; kualitas halaman.</li>
                  <li><b>Percepat manual:</b> Search Console → URL Inspection → "Minta pengindeksan" (kuota harian terbatas, pakai untuk iklan penting).</li>
                  <li><b>Cek Index</b> (tombol di atas) → auto-detect via site: search (indikatif, bisa terblokir). Buktinya resmi hanya di Search Console.</li>
                  <li>Sudah terverifikasi? → "Tandai terindeks" + set posisi rank (catatan internal).</li>
                </ol>
                <p className="mt-1 text-amber-700">⚠️ Submit URL ≠ langsung terindeks. Submit sitemap di Search Console <b>sekali saja</b> (Sitemaps), lalu pantau "Pengindeksan Halaman".</p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white border-t p-3">
          <button onClick={onClose} className="w-full px-4 py-2.5 rounded-lg bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-700">
            Tutup
          </button>
        </div>
      </div>
    </div>
  )
}
