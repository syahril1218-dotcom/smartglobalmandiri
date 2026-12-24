'use client'
import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import {
  Megaphone, Send, CheckCircle2, AlertCircle, TrendingUp,
  Home, Car, Upload, Loader2, ArrowLeft,
  Eye, MousePointerClick, Share2, Crown, Shield, Rocket,
  Star, Check, X, Sparkles, MapPin, Tag,
} from 'lucide-react'
import { SiteLogo3D } from './site-logo-3d'
import { PageShareBar } from '@/components/share-links'
import { compressImageFile, readUploadResponse, uploadErrorMessage } from '@/lib/image-client'
import type { SubSiteTheme } from '@/lib/sub-sites'

/**
 * Form Pasang Iklan untuk sub-site (CariRuang / OtoHub). Struktur PERSIS sama
 * dgn Ruang Iklan (/ruangiklan/pasang-iklan): hero + benefits + 3 paket tier
 * (Gratis / Features 50K / Premium 100K) + form modal dgn paket selector,
 * 6 marketplace links, SEO basic/full editor, dan premium features (video,
 * scheduled publish, floating WA text). Perbedaan: tulis ke tabel Product
 * (siteId scope, isActive=false = pending admin) via /api/products/submit.
 * Field premium (linkShopee/videoUrl/dll) disisipkan ke cpCatatan utk admin.
 */
interface FormCP {
  cpNama: string; cpWhatsapp: string; cpEmail?: string
  cpToko?: string; cpLokasi?: string; cpEcommerce?: string; cpSosmed?: string; cpCatatan?: string
  name: string; categoryId: string; price: string; priceLabel: string
  originalPrice?: string; imageUrl?: string; description: string; keywords?: string
  seoTitle?: string; seoDescription?: string
  // Field premium (disisipkan ke cpCatatan saat submit — admin proses manual)
  linkShopee?: string; linkTokopedia?: string; linkTiktok?: string
  linkLazada?: string; linkBukalapak?: string; linkBlibli?: string
  videoUrl?: string; scheduledPublishAt?: string; floatingWaText?: string
  seoH1?: string; seoH2?: string; seoH3?: string
  paket?: 'gratis' | 'featured' | 'premium'
  website?: string // honeypot (hidden — bot isi = spam)
}

interface Cat { id: number; name: string; slug: string }

export function PasangIklanForm({ site }: { site: SubSiteTheme }) {
  const [submitState, setSubmitState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [selectedPaket, setSelectedPaket] = useState<'gratis' | 'featured' | 'premium'>('gratis')
  const [imgUploading, setImgUploading] = useState(false)
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null)
  const [categories, setCategories] = useState<Cat[]>([])
  const [callPrice, setCallPrice] = useState(false)
  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<FormCP>()

  // === Fetch kategori per-site ===
  useEffect(() => {
    fetch(`/api/categories?siteId=${site.slug}`)
      .then(r => r.json())
      .then(d => setCategories(d.categories || d.items || []))
      .catch(() => setCategories([]))
  }, [site.slug])

  const gradient = `linear-gradient(135deg, ${site.gradient[0]}, ${site.gradient[1]})`
  const isProperti = site.category === 'properti'
  const isOtomotif = site.category === 'otomotif'
  const CategoryIcon = isProperti ? Home : isOtomotif ? Car : Tag
  const itemLabel = isProperti ? 'Properti' : isOtomotif ? 'Kendaraan' : 'Produk'

  const openForm = (paket: 'gratis' | 'featured' | 'premium') => {
    setSelectedPaket(paket)
    setValue('paket', paket)
    setShowForm(true)
  }

  const handleImageUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) { alert('File harus gambar'); return }
    if (file.size > 15 * 1024 * 1024) { alert('Gambar terlalu besar (max 15MB). Foto HP biasanya 3-8MB — otomatis dikecilkan dulu.'); return }
    setImgUploading(true)
    try {
      // Kompres di browser: foto HP 8-12MB menjadi ±200-400KB → upload cepat & aman.
      const small = await compressImageFile(file)
      const formData = new FormData()
      formData.append('file', small)
      const res = await fetch('/api/ruangiklan/upload', { method: 'POST', body: formData })
      const data = await readUploadResponse(res)
      if (!res.ok || !data?.url) throw new Error(uploadErrorMessage(res, data))
      setValue('imageUrl', data.url)
      setUploadedUrl(data.url)
    } catch (e: any) {
      alert('Upload error: ' + e.message)
    } finally {
      setImgUploading(false)
    }
  }

  const onSubmit = async (data: FormCP) => {
    setSubmitState('loading'); setErrorMsg('')
    try {
      // Susun catatan premium (field yg tidak ada kolom DB tersendiri → disisipkan
      // ke cpCatatan utk admin proses manual: paket, marketplace links, video, dll).
      const premiumNotes: string[] = [`PAKET: ${selectedPaket.toUpperCase()}`]
      const links: string[] = []
      if (data.linkShopee) links.push(`Shopee: ${data.linkShopee}`)
      if (data.linkTokopedia) links.push(`Tokopedia: ${data.linkTokopedia}`)
      if (data.linkTiktok) links.push(`TikTok: ${data.linkTiktok}`)
      if (selectedPaket !== 'gratis') {
        if (data.linkLazada) links.push(`Lazada: ${data.linkLazada}`)
        if (data.linkBukalapak) links.push(`Bukalapak: ${data.linkBukalapak}`)
        if (data.linkBlibli) links.push(`Blibli: ${data.linkBlibli}`)
      }
      if (links.length) premiumNotes.push(`Marketplace: ${links.join(' | ')}`)
      if (data.videoUrl) premiumNotes.push(`Video: ${data.videoUrl}`)
      if (data.scheduledPublishAt) premiumNotes.push(`Scheduled: ${data.scheduledPublishAt}`)
      if (data.floatingWaText) premiumNotes.push(`FloatingWA: ${data.floatingWaText}`)
      if (data.seoH1) premiumNotes.push(`H1: ${data.seoH1}`)
      if (data.seoH2) premiumNotes.push(`H2: ${data.seoH2}`)
      if (data.seoH3) premiumNotes.push(`H3: ${data.seoH3}`)
      if (data.cpCatatan) premiumNotes.push(`Catatan: ${data.cpCatatan}`)

      const payload = {
        ...data,
        siteId: site.slug,
        priceLabel: callPrice ? 'Call for Price' : '',
        price: callPrice ? 0 : data.price,
        categoryId: data.categoryId ? Number(data.categoryId) : 0,
        cpCatatan: premiumNotes.join('\n'),
      }
      const res = await fetch('/api/products/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const result = await res.json()
      if (!res.ok) throw new Error(result.error || 'Gagal submit')
      setSubmitState('success')
      reset(); setUploadedUrl(null); setCallPrice(false); setSelectedPaket('gratis')
      setTimeout(() => { setSubmitState('idle'); setShowForm(false) }, 6000)
    } catch (e: any) {
      setSubmitState('error'); setErrorMsg(e.message)
    }
  }

  const shareUrl = `https://smartglobalmandiri.com${site.path}/pasang-iklan`
  const shareText = `Promo Gratis Pasang Iklan di ${site.name} — ${site.tagline}`

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      {/* === HERO (themed per-site) === */}
      <section className="relative overflow-hidden text-white" style={{ backgroundImage: gradient }}>
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-10 left-10 w-72 h-72 bg-white rounded-full blur-3xl"></div>
          <div className="absolute bottom-10 right-10 w-96 h-96 bg-white/50 rounded-full blur-3xl"></div>
        </div>
        <div className="relative max-w-6xl mx-auto px-4 py-12 sm:py-20">
          <a href={site.path} className="inline-flex items-center gap-2 text-sm text-white/90 hover:text-white mb-6 bg-white/10 px-3 py-1.5 rounded-full">
            <ArrowLeft className="h-4 w-4" /> Kembali ke {site.name}
          </a>
          <div className="text-center">
            <div className="flex justify-center mb-6">
              <SiteLogo3D site={site} size={88} />
            </div>
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur border border-white/20 rounded-full px-4 py-1.5 mb-6 text-xs sm:text-sm font-medium">
              <Sparkles className="h-4 w-4 text-yellow-300" />
              Pasang {itemLabel} GRATIS di {site.name}
            </div>
            <h1 className="text-4xl sm:text-6xl font-black tracking-tight mb-4">
              Promo <span className="bg-gradient-to-r from-yellow-300 to-orange-400 bg-clip-text text-transparent">Gratis</span> Pasang {itemLabel}
            </h1>
            <p className="text-lg sm:text-xl text-white/85 mb-8 max-w-2xl mx-auto">
              Pasang iklan {itemLabel.toLowerCase()} Anda <strong className="text-yellow-300">GRATIS</strong> di {site.name}. Tampil di marketplace
              SGM Store, terhubung Shopee, Tokopedia, TikTok Shop & medsos.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                onClick={() => openForm('gratis')}
                className="inline-flex items-center gap-2 bg-white font-bold px-6 py-3 rounded-full hover:scale-105 transition-transform shadow-xl text-sm sm:text-base"
                style={{ color: site.gradient[0] }}
              >
                <Megaphone className="h-5 w-5" /> Pasang Iklan Sekarang
              </button>
              <a
                href={site.path}
                className="inline-flex items-center gap-2 bg-white/10 backdrop-blur border border-white/30 text-white font-bold px-6 py-3 rounded-full hover:bg-white/20 transition-colors text-sm sm:text-base"
              >
                Lihat Iklan Aktif <Eye className="h-5 w-5" />
              </a>
            </div>

            {/* Share halaman ke medsos */}
            <div className="mt-6">
              <PageShareBar url={shareUrl} text={shareText} light />
            </div>

            <div className="grid grid-cols-3 gap-4 mt-12 max-w-2xl mx-auto">
              <Stat icon={Eye} value="GRATIS" label="Pasang Iklan" />
              <Stat icon={TrendingUp} value="SEO" label="Optimized" />
              <Stat icon={Shield} value="100%" label="Aman" />
            </div>
          </div>
        </div>
      </section>

      {/* === BENEFITS === */}
      <section className="max-w-6xl mx-auto px-4 py-12">
        <div className="text-center mb-8">
          <h2 className="text-2xl sm:text-3xl font-black text-gray-900 mb-2">
            Kenapa Pasang Iklan di {site.name}?
          </h2>
          <p className="text-gray-600">Lebih dari sekedar marketplace — kami bantu {itemLabel.toLowerCase()} Anda ditemukan pembeli</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Benefit icon={Rocket} title="Submit Cepat & Mudah" desc="Isi form 5 menit → iklan tayang setelah approved. Tanpa biaya (1 Bulan pertama), tanpa komisi penjualan." color="from-blue-500 to-cyan-500" />
          <Benefit icon={TrendingUp} title="SEO Optimized" desc={`Iklan dioptimasi SEO (PAKET PREMIUM) agar muncul di Halaman Google. Halaman ${site.name} terindex otomatis.`} color="from-purple-500 to-pink-500" />
          <Benefit icon={Share2} title="Auto Share WA" desc="Tombol share WhatsApp + floating WA button di setiap halaman iklan. Konversi lebih tinggi." color="from-green-500 to-emerald-500" />
          <Benefit icon={MousePointerClick} title="Tracking Real-time" desc="Pantau views, klik WA, klik produk, dan share count. Tahu iklan mana yang paling efektif." color="from-orange-500 to-red-500" />
          <Benefit icon={MapPin} title="Hubungkan Multi-platform" desc="Shopee, Tokopedia, TikTok Shop, Lazada, Blibli, Bukalapak, Instagram, FB — semua dalam 1 halaman." color="from-indigo-500 to-purple-500" />
          <Benefit icon={Crown} title="Premium Highlight" desc={`Mau iklan tampil di atas & tanda "PREMIUM"? Upgrade paket premium untuk highlight maksimal di ${site.name}.`} color="from-yellow-500 to-orange-500" />
        </div>
      </section>

      {/* === PILIH PAKET IKLAN === */}
      <section className="max-w-5xl mx-auto px-4 py-12">
        <div className="text-center mb-8">
          <h2 className="text-2xl sm:text-3xl font-black text-gray-900 mb-2">
            Pilih Paket Iklan Anda
          </h2>
          <p className="text-gray-600">3 pilihan paket — dari gratis promo 1 bulan sampai premium lengkap</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* PAKET 1: PROMO GRATIS 1 BULAN */}
          <div className="bg-white rounded-2xl border-2 border-gray-200 p-5 flex flex-col">
            <div className="text-center mb-4">
              <div className="inline-block bg-gray-100 text-gray-700 text-xs font-bold px-3 py-1 rounded-full uppercase mb-2">Promo</div>
              <div className="text-3xl font-black text-gray-900">GRATIS</div>
              <div className="text-xs text-gray-500">1 Bulan pertama · tanpa biaya</div>
            </div>
            <ul className="text-xs text-gray-700 space-y-2 flex-1 mb-4">
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" /> 1 gambar {itemLabel.toLowerCase()}</li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" /> Tampil di gallery {site.name}</li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" /> Floating WhatsApp</li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" /> Share WA button</li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" /> <strong>Muncul produk SGM</strong></li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" /> Marketplace link dasar (Shopee/Tokopedia/TikTok)</li>
              <li className="flex items-start gap-2 text-gray-400"><X className="h-4 w-4 flex-shrink-0 mt-0.5" /> Tidak ada SEO custom</li>
              <li className="flex items-start gap-2 text-gray-400"><X className="h-4 w-4 flex-shrink-0 mt-0.5" /> Tidak ada gambar interaktif</li>
              <li className="flex items-start gap-2 text-gray-400"><X className="h-4 w-4 flex-shrink-0 mt-0.5" /> Tidak ada video {itemLabel.toLowerCase()}</li>
            </ul>
            <button onClick={() => openForm('gratis')} className="w-full bg-gray-800 text-white font-bold py-2.5 rounded-lg text-sm hover:bg-gray-900">
              Pilih Paket Gratis
            </button>
          </div>

          {/* PAKET 2: FEATURES 50K */}
          <div className="bg-white rounded-2xl border-2 border-pink-300 p-5 flex flex-col relative shadow-lg">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-pink-500 to-rose-500 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase">
              ⭐ POPULER
            </div>
            <div className="text-center mb-4">
              <div className="inline-block bg-pink-100 text-pink-700 text-xs font-bold px-3 py-1 rounded-full uppercase mb-2 flex items-center gap-1"><Star className="h-3 w-3" /> Features</div>
              <div className="text-3xl font-black text-gray-900">Rp 50K<span className="text-base font-normal text-gray-500">/bln</span></div>
              <div className="text-xs text-gray-500">Highlight + SEO basic</div>
            </div>
            <ul className="text-xs text-gray-700 space-y-2 flex-1 mb-4">
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-pink-500 flex-shrink-0 mt-0.5" /> Badge &quot;FEATURED&quot; di gallery {site.name}</li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-pink-500 flex-shrink-0 mt-0.5" /> Tampil di urutan atas gallery</li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-pink-500 flex-shrink-0 mt-0.5" /> 1 gambar {itemLabel.toLowerCase()}</li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-pink-500 flex-shrink-0 mt-0.5" /> SEO basic (Judul + Deskripsi)</li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-pink-500 flex-shrink-0 mt-0.5" /> Floating WA + Share WA</li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-pink-500 flex-shrink-0 mt-0.5" /> <strong>Muncul produk SGM</strong></li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-pink-500 flex-shrink-0 mt-0.5" /> Semua marketplace link (6 platform)</li>
              <li className="flex items-start gap-2 text-gray-400"><X className="h-4 w-4 flex-shrink-0 mt-0.5" /> Tidak ada gambar interaktif</li>
              <li className="flex items-start gap-2 text-gray-400"><X className="h-4 w-4 flex-shrink-0 mt-0.5" /> Tidak ada video {itemLabel.toLowerCase()}</li>
            </ul>
            <button onClick={() => openForm('featured')} className="w-full bg-gradient-to-r from-pink-500 to-rose-500 text-white font-bold py-2.5 rounded-lg text-sm hover:opacity-90">
              Pilih Paket Features 50K
            </button>
          </div>

          {/* PAKET 3: PREMIUM 100K */}
          <div className="bg-gradient-to-br from-yellow-50 to-orange-50 rounded-2xl border-2 border-orange-400 p-5 flex flex-col relative shadow-xl">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-yellow-500 to-orange-500 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase flex items-center gap-1">
              <Crown className="h-3 w-3" /> PREMIUM
            </div>
            <div className="text-center mb-4">
              <div className="inline-block bg-orange-100 text-orange-700 text-xs font-bold px-3 py-1 rounded-full uppercase mb-2 flex items-center gap-1"><Crown className="h-3 w-3" /> Premium</div>
              <div className="text-3xl font-black text-orange-600">Rp 100K<span className="text-base font-normal text-gray-500">/bln</span></div>
              <div className="text-xs text-gray-500">Fitur eksklusif lengkap</div>
            </div>
            <ul className="text-xs text-gray-700 space-y-2 flex-1 mb-4">
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-orange-500 flex-shrink-0 mt-0.5" /> Badge &quot;PREMIUM&quot; + tampil paling atas</li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-orange-500 flex-shrink-0 mt-0.5" /> <strong>Gambar interaktif</strong> (multi-image + rotasi 360° + aspect ratio)</li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-orange-500 flex-shrink-0 mt-0.5" /> <strong>Video {itemLabel.toLowerCase()} embed</strong> (YouTube/Vimeo)</li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-orange-500 flex-shrink-0 mt-0.5" /> <strong>Scheduled publish</strong> (atur waktu tayang)</li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-orange-500 flex-shrink-0 mt-0.5" /> Full SEO editor (Judul, Deskripsi, Keywords, H1-H3)</li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-orange-500 flex-shrink-0 mt-0.5" /> Priority placement di search</li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-orange-500 flex-shrink-0 mt-0.5" /> Custom closing & floating WA text</li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-orange-500 flex-shrink-0 mt-0.5" /> <strong>Muncul produk SGM</strong></li>
              <li className="flex items-start gap-2"><Check className="h-4 w-4 text-orange-500 flex-shrink-0 mt-0.5" /> Semua marketplace link (6 platform)</li>
            </ul>
            <button onClick={() => openForm('premium')} className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-bold py-2.5 rounded-lg text-sm hover:opacity-90">
              Pilih Paket Premium 100K
            </button>
          </div>
        </div>

        <div className="mt-6 bg-white rounded-xl border border-gray-200 p-4 text-center text-xs text-gray-600">
          <strong className="text-gray-900">Ringkasan perbedaan:</strong> Premium 100K = Gambar Interaktif + Video {itemLabel} + Scheduled Publish + Full SEO Editor + Priority Placement (fitur eksklusif yang Features 50K tidak punya)
        </div>
      </section>

      {/* === CTA FINAL === */}
      <section className="py-12" style={{ backgroundImage: gradient }}>
        <div className="max-w-4xl mx-auto px-4 text-center text-white">
          <h2 className="text-2xl sm:text-3xl font-black mb-3">
            Siap Pasang {itemLabel} Anda?
          </h2>
          <p className="text-white/85 mb-6">
            GRATIS tanpa biaya. Iklan tayang setelah admin approve (biasanya &lt; 24 jam).
          </p>
          <button
            onClick={() => openForm('gratis')}
            className="inline-flex items-center gap-2 bg-white font-bold px-8 py-3 rounded-full hover:scale-105 transition-transform shadow-xl text-sm sm:text-base"
            style={{ color: site.gradient[0] }}
          >
            <Megaphone className="h-5 w-5" /> Mulai Pasang Iklan GRATIS
          </button>
        </div>
      </section>

      {/* === FORM MODAL === */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl my-4 max-h-[95vh] overflow-y-auto">
            <div className="sticky top-0 text-white px-5 py-4 flex items-center justify-between rounded-t-2xl z-10" style={{ backgroundImage: gradient }}>
              <div>
                <h2 className="font-black text-lg flex items-center gap-2">
                  <Megaphone className="h-5 w-5" /> Form Pasang Iklan {site.name}
                </h2>
                <p className="text-xs text-white/80">GRATIS · Isi data {itemLabel.toLowerCase()} Anda</p>
              </div>
              <button onClick={() => setShowForm(false)} className="text-white/80 hover:text-white text-2xl leading-none">×</button>
            </div>

            {submitState === 'success' ? (
              <div className="p-8 text-center">
                <CheckCircle2 className="h-16 w-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-xl font-black text-gray-900 mb-2">Iklan Terkirim!</h3>
                <p className="text-gray-600 mb-4">
                  {itemLabel} Anda akan direview admin {site.name} dalam &lt; 24 jam. Anda akan dihubungi via WhatsApp jika approved.
                </p>
                <p className="text-xs text-gray-500 bg-gray-50 p-3 rounded-lg">
                  💡 Tip: Pastikan nomor WhatsApp aktif & gambar {itemLabel.toLowerCase()} jelas untuk approval lebih cepat.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
                {/* Honeypot (hidden — bot isi = spam) */}
                <input type="text" {...register('website')} style={{ display: 'none' }} tabIndex={-1} autoComplete="off" />

                {/* === PAKET SELECTOR === */}
                <div>
                  <input type="hidden" {...register('paket')} />
                  <label className="block text-xs font-bold text-gray-700 mb-2">Pilih Paket Iklan *</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'gratis', label: 'Promo Gratis', sub: '1 bulan', price: 'GRATIS', color: 'gray' },
                      { id: 'featured', label: 'Features', sub: '50K/bln', price: 'Rp 50K', color: 'pink' },
                      { id: 'premium', label: 'Premium', sub: '100K/bln', price: 'Rp 100K', color: 'orange' },
                    ].map(p => {
                      const active = selectedPaket === p.id
                      const borderCls = active ? (p.color === 'orange' ? 'border-orange-500 bg-orange-50' : p.color === 'pink' ? 'border-pink-500 bg-pink-50' : 'border-gray-700 bg-gray-50') : 'border-gray-200'
                      return (
                        <button
                          type="button"
                          key={p.id}
                          onClick={() => { setSelectedPaket(p.id as any); setValue('paket', p.id as any) }}
                          className={`rounded-lg border-2 p-2 text-center transition ${borderCls} ${active ? 'ring-2 ring-offset-1 ring-' + p.color + '-400' : ''}`}
                        >
                          <div className="text-[10px] font-bold text-gray-700">{p.label}</div>
                          <div className="text-[9px] text-gray-500">{p.sub}</div>
                          <div className={`text-xs font-black ${p.color === 'orange' ? 'text-orange-600' : p.color === 'pink' ? 'text-pink-600' : 'text-gray-900'}`}>{p.price}</div>
                        </button>
                      )
                    })}
                  </div>
                  <p className="text-[10px] text-gray-500 mt-1">
                    {selectedPaket === 'gratis' && '✓ Muncul produk SGM · 1 gambar · marketplace dasar'}
                    {selectedPaket === 'featured' && '✓ Muncul produk SGM · SEO basic · badge FEATURED · semua marketplace'}
                    {selectedPaket === 'premium' && '✓ Muncul produk SGM · Gambar interaktif · Video · Full SEO · Scheduled publish'}
                  </p>
                </div>

                {/* Section: Data Penjual */}
                <div>
                  <h3 className="text-sm font-bold text-gray-900 mb-2 flex items-center gap-2">
                    <span className="bg-gray-100 text-gray-700 w-5 h-5 rounded-full flex items-center justify-center text-xs">1</span>
                    Data Penjual (CP)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label="Nama Lengkap *" name="cpNama" register={register} required error={errors.cpNama} />
                    <Input label="WhatsApp *" name="cpWhatsapp" register={register} required error={errors.cpWhatsapp} placeholder="62812345678" />
                    <Input label="Email" name="cpEmail" register={register} />
                    <Input label="Nama Toko/Brand/Agen" name="cpToko" register={register} />
                    <Input label="Lokasi (Kota/Kab)" name="cpLokasi" register={register} placeholder="Bogor, Jawa Barat" />
                    <Input label="Link E-commerce Utama" name="cpEcommerce" register={register} placeholder="https://shopee.co.id/..." />
                    <Input label="Link Sosmed (IG/FB/TikTok)" name="cpSosmed" register={register} />
                  </div>
                </div>

                {/* Section: Data Produk/Properti/Kendaraan */}
                <div>
                  <h3 className="text-sm font-bold text-gray-900 mb-2 flex items-center gap-2">
                    <span className="bg-gray-100 text-gray-700 w-5 h-5 rounded-full flex items-center justify-center text-xs">2</span>
                    Data {itemLabel}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label={`Nama ${itemLabel} *`} name="name" register={register} required error={errors.name} placeholder={isProperti ? 'Rumah di Bogor 3KT' : isOtomotif ? 'Honda Brio 2020' : 'Nama produk'} />
                    {/* Kategori (dari DB per-site) */}
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Kategori *</label>
                      <select
                        {...register('categoryId', { required: true })}
                        className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        defaultValue=""
                      >
                        <option value="" disabled>Pilih kategori…</option>
                        {categories.length === 0 && <option value="" disabled>(belum ada kategori — admin akan set)</option>}
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                      {errors.categoryId && <span className="text-xs text-red-500">Kategori wajib dipilih</span>}
                    </div>

                    {/* Harga: tetap atau Call for Price */}
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Harga</label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="number"
                          {...register('price')}
                          placeholder="Harga (Rp) — kosongkan jika Call"
                          disabled={callPrice}
                          className="flex-1 px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-gray-100 disabled:text-gray-400"
                        />
                        <label className="flex items-center gap-2 text-xs text-gray-700 px-3 py-2 rounded-lg border border-gray-300 cursor-pointer whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={callPrice}
                            onChange={(e) => { setCallPrice(e.target.checked); if (e.target.checked) setValue('price', '') }}
                            className="rounded"
                          />
                          Call for Price
                        </label>
                      </div>
                      <p className="text-[10px] text-gray-500 mt-1">{callPrice ? '✓ Harga tidak ditampilkan — pembeli hubungi WA' : 'Isi harga (Rp). 0 / kosong + centang Call = sembunyikan harga.'}</p>
                    </div>

                    <Input label="Harga Coret (opsional)" name="originalPrice" type="number" register={register} />

                    {/* Gambar */}
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Gambar {itemLabel}</label>
                      <div className="flex flex-col sm:flex-row gap-2 items-start">
                        <div className="w-20 h-20 bg-gray-100 rounded-lg overflow-hidden border border-gray-300 flex-shrink-0">
                          {uploadedUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={uploadedUrl} alt="" className="w-full h-full object-contain" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-400">
                              {isProperti ? <Home className="h-8 w-8" /> : isOtomotif ? <Car className="h-8 w-8" /> : <CategoryIcon className="h-8 w-8" />}
                            </div>
                          )}
                        </div>
                        <div className="flex-1 space-y-2 w-full">
                          <label className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2 rounded-lg cursor-pointer">
                            {imgUploading ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Uploading...</> : <><Upload className="h-3.5 w-3.5" /> Ambil Gambar dari PC</>}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImageUpload(f); e.target.value = '' }}
                            />
                          </label>
                          <input
                            type="text"
                            {...register('imageUrl')}
                            placeholder="atau paste URL gambar: https://..."
                            className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                      </div>
                      <p className="text-[10px] text-gray-500 mt-1">Max 15MB · JPG/PNG/WebP · foto otomatis dioptimalkan di browser{isProperti ? ' · foto depan rumah/tanah disarankan' : ''}</p>
                    </div>
                  </div>

                  {/* Deskripsi */}
                  <div className="mt-3">
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Deskripsi * (min 30 karakter)</label>
                    <textarea
                      {...register('description', { required: true, minLength: 30 })}
                      rows={4}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder={isProperti ? 'Jelaskan: tipe properti, luas, KT/KM, sertifikat, akses jalan, fasilitas, dll' : isOtomotif ? 'Jelaskan: merek, tipe, tahun, warna, km, kondisi, kelengkapan, dll' : 'Jelaskan produk Anda secara detail: fitur, keunggulan, kondisi, dll'}
                    />
                    {errors.description && <span className="text-xs text-red-500">Deskripsi minimal 30 karakter</span>}
                  </div>
                </div>

                {/* Section: Link Marketplace */}
                <div>
                  <h3 className="text-sm font-bold text-gray-900 mb-2 flex items-center gap-2">
                    <span className="bg-gray-100 text-gray-700 w-5 h-5 rounded-full flex items-center justify-center text-xs">3</span>
                    Link Marketplace (opsional)
                    {selectedPaket === 'gratis' && <span className="text-[10px] text-gray-500 font-normal">· 3 platform dasar</span>}
                    {selectedPaket !== 'gratis' && <span className="text-[10px] text-gray-500 font-normal">· semua 6 platform</span>}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label="Shopee" name="linkShopee" register={register} />
                    <Input label="Tokopedia" name="linkTokopedia" register={register} />
                    <Input label="TikTok Shop" name="linkTiktok" register={register} />
                    {selectedPaket !== 'gratis' && (
                      <>
                        <Input label="Lazada" name="linkLazada" register={register} />
                        <Input label="Bukalapak" name="linkBukalapak" register={register} />
                        <Input label="Blibli" name="linkBlibli" register={register} />
                      </>
                    )}
                  </div>
                  {selectedPaket === 'gratis' && (
                    <p className="text-[10px] text-gray-400 mt-1">💡 Upgrade ke Features/Premium untuk buka semua 6 marketplace link</p>
                  )}
                </div>

                {/* === SEO BASIC (Featured+) === */}
                {selectedPaket !== 'gratis' && (
                  <div className="bg-pink-50 border border-pink-200 rounded-xl p-3 space-y-3">
                    <h3 className="text-sm font-bold text-pink-800 flex items-center gap-2">
                      <Star className="h-4 w-4" /> SEO Basic {selectedPaket === 'premium' && '(+ Full SEO Editor)'}
                    </h3>
                    <Input label="SEO Judul (meta title)" name="seoTitle" register={register} placeholder={selectedPaket === 'premium' ? 'Judul untuk Google (max 60 char)' : 'Judul untuk Google'} />
                    <Input label="SEO Deskripsi (meta description)" name="seoDescription" register={register} placeholder="Deskripsi untuk Google search (max 160 char)" />
                    {selectedPaket === 'premium' && (
                      <div className="space-y-3 border-t border-pink-200 pt-3">
                        <p className="text-[10px] font-bold text-pink-700 uppercase">Full SEO Editor (Premium)</p>
                        <Input label="SEO Keywords (pisah koma)" name="keywords" register={register} placeholder={isProperti ? 'rumah bogor, jual rumah, properti' : isOtomotif ? 'mobil bekas, honda brio, jual mobil' : 'keyword1, keyword2'} />
                        <Input label="SEO H1" name="seoH1" register={register} placeholder="Heading H1 custom" />
                        <Input label="SEO H2" name="seoH2" register={register} placeholder="Heading H2 custom" />
                        <Input label="SEO H3" name="seoH3" register={register} placeholder="Heading H3 custom" />
                      </div>
                    )}
                  </div>
                )}

                {/* === PREMIUM FEATURES === */}
                {selectedPaket === 'premium' && (
                  <div className="bg-orange-50 border border-orange-300 rounded-xl p-3 space-y-3">
                    <h3 className="text-sm font-bold text-orange-800 flex items-center gap-2">
                      <Crown className="h-4 w-4" /> Fitur Premium 100K
                    </h3>
                    <div className="border-t border-orange-200 pt-3">
                      <p className="text-[10px] font-bold text-orange-700 uppercase mb-1">🖼️ Gambar Interaktif</p>
                      <p className="text-[10px] text-gray-600 mb-2">Upload gambar utama di atas. Admin akan aktifkan rotasi 360°, aspect ratio, dan multi-image setelah approval.</p>
                    </div>
                    <div className="border-t border-orange-200 pt-3">
                      <Input label={`Video ${itemLabel} (URL YouTube/Vimeo)`} name="videoUrl" register={register} placeholder="https://youtube.com/watch?v=..." />
                    </div>
                    <div className="border-t border-orange-200 pt-3">
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Scheduled Publish (opsional)</label>
                      <input
                        type="datetime-local"
                        {...register('scheduledPublishAt')}
                        className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                      <p className="text-[10px] text-gray-500 mt-0.5">Kosongkan jika ingin langsung tayang setelah approval</p>
                    </div>
                    <div className="border-t border-orange-200 pt-3">
                      <Input label="Custom Floating WA Text" name="floatingWaText" register={register} placeholder="Halo, saya mau pesan properti/kendaraan ini" />
                    </div>
                    <p className="text-[10px] text-orange-600 bg-orange-100 rounded p-2">
                      💡 Admin akan verifikasi pembayaran & aktifkan semua fitur Premium setelah approve. &quot;Muncul produk SGM&quot; tetap aktif.
                    </p>
                  </div>
                )}

                {/* Catatan */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Catatan untuk Admin (opsional)</label>
                  <textarea
                    {...register('cpCatatan')}
                    rows={2}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Misal: minta highlight premium, promo khusus, dll"
                  />
                </div>

                {submitState === 'error' && (
                  <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4" /> {errorMsg}
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="flex-1 px-4 py-3 rounded-lg border border-gray-300 text-gray-700 font-bold text-sm hover:bg-gray-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitState === 'loading'}
                    className="flex-1 px-4 py-3 rounded-lg text-white font-bold text-sm hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
                    style={{ backgroundImage: gradient }}
                  >
                    {submitState === 'loading' ? (
                      <>⏳ Mengirim...</>
                    ) : (
                      <><Send className="h-4 w-4" /> Kirim Iklan GRATIS</>
                    )}
                  </button>
                </div>

                <p className="text-[10px] text-gray-500 text-center">
                  Dengan submit, Anda setuju iklan tampil di {site.path} ({site.name}). Admin berhak approve/reject.
                </p>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// === Sub-components ===
function Stat({ icon: Icon, value, label }: { icon: any; value: string; label: string }) {
  return (
    <div className="text-center">
      <Icon className="h-6 w-6 mx-auto mb-1 text-yellow-300" />
      <div className="text-xl sm:text-2xl font-black">{value}</div>
      <div className="text-xs text-white/60">{label}</div>
    </div>
  )
}

function Benefit({ icon: Icon, title, desc, color }: { icon: any; title: string; desc: string; color: string }) {
  return (
    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center mb-3`}>
        <Icon className="h-5 w-5 text-white" />
      </div>
      <h3 className="font-bold text-gray-900 mb-1">{title}</h3>
      <p className="text-sm text-gray-600">{desc}</p>
    </div>
  )
}

function Input({ label, name, register, required, error, type = 'text', placeholder }: {
  label: string; name: keyof FormCP; register: any; required?: boolean; error?: any;
  type?: string; placeholder?: string
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-700 mb-1">
        {label}{required && ' *'}
      </label>
      <input
        type={type}
        {...register(name, required ? { required: true } : undefined)}
        placeholder={placeholder}
        className={`w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
          error ? 'border-red-300' : 'border-gray-300'
        }`}
      />
      {error && <span className="text-xs text-red-500">Wajib diisi</span>}
    </div>
  )
}
