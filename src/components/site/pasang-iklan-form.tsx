'use client'
import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import {
  Megaphone, Send, CheckCircle2, AlertCircle, TrendingUp, Shield, Rocket,
  Eye, MousePointerClick, Share2, Home, Car, Upload, Loader2, ArrowLeft,
  Sparkles, MapPin, Tag,
} from 'lucide-react'
import { SiteLogo3D } from './site-logo-3d'
import type { SubSiteTheme } from '@/lib/sub-sites'

/**
 * Form Pasang Iklan untuk sub-site (CariRuang / OtoHub). CP (calon penjual) isi
 * produk mereka sendiri → submit → masuk antrian approval admin (isActive=false).
 * Admin approve di AdminMultiSite dashboard → produk tayang di /{site}.
 *
 * UX sama dgn Ruang Iklan (/ruangiklan/pasang-iklan): hero + benefits + form modal.
 * Beda: tulis ke tabel Product (siteId scope) — bukan IklanProduk. Themed per-site
 * (gradient + monogram + SiteLogo3D). Field disesuaikan: properti/otomotif tidak
 * pakai link marketplace 6-platform (Shopee dll) — cukup 1 link e-commerce utama.
 */
interface FormCP {
  cpNama: string; cpWhatsapp: string; cpEmail?: string
  cpToko?: string; cpLokasi?: string; cpEcommerce?: string; cpSosmed?: string; cpCatatan?: string
  name: string; categoryId: string; price: string; priceLabel: string
  originalPrice?: string; imageUrl?: string; description: string; keywords?: string
  seoTitle?: string; seoDescription?: string
  website?: string // honeypot (hidden — bot isi = spam)
}

interface Cat { id: number; name: string; slug: string }

export function PasangIklanForm({ site }: { site: SubSiteTheme }) {
  const [submitState, setSubmitState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [showForm, setShowForm] = useState(false)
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

  const handleImageUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) { alert('File harus gambar'); return }
    if (file.size > 3 * 1024 * 1024) { alert('Max 3MB'); return }
    setImgUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/ruangiklan/upload', { method: 'POST', body: formData })
      const data = await res.json()
      if (!res.ok || !data.url) throw new Error(data.error || 'Upload gagal')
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
      const payload = {
        ...data,
        siteId: site.slug,
        priceLabel: callPrice ? 'Call for Price' : '',
        price: callPrice ? 0 : data.price,
        categoryId: data.categoryId ? Number(data.categoryId) : 0,
      }
      const res = await fetch('/api/products/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const result = await res.json()
      if (!res.ok) throw new Error(result.error || 'Gagal submit')
      setSubmitState('success')
      reset(); setUploadedUrl(null); setCallPrice(false)
      setTimeout(() => { setSubmitState('idle'); setShowForm(false) }, 6000)
    } catch (e: any) {
      setSubmitState('error'); setErrorMsg(e.message)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      {/* === HERO (themed per-site) === */}
      <section className="relative overflow-hidden text-white" style={{ backgroundImage: gradient }}>
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-10 left-10 w-72 h-72 bg-white rounded-full blur-3xl"></div>
          <div className="absolute bottom-10 right-10 w-96 h-96 bg-white/50 rounded-full blur-3xl"></div>
        </div>
        <div className="relative max-w-6xl mx-auto px-4 py-10 sm:py-16">
          <a href={site.path} className="inline-flex items-center gap-2 text-sm text-white/90 hover:text-white mb-6 bg-white/10 px-3 py-1.5 rounded-full">
            <ArrowLeft className="h-4 w-4" /> Kembali ke {site.name}
          </a>
          <div className="text-center">
            {/* Logo 3D berputar (CariRuang: C / OtoHub: O) */}
            <div className="flex justify-center mb-6">
              <SiteLogo3D site={site} size={88} />
            </div>
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur border border-white/20 rounded-full px-4 py-1.5 mb-5 text-xs sm:text-sm font-medium">
              <Sparkles className="h-4 w-4 text-yellow-300" />
              Pasang {isProperti ? 'Properti' : isOtomotif ? 'Kendaraan' : 'Produk'} GRATIS di {site.name}
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight mb-3">
              Pasang Iklan <span className="bg-gradient-to-r from-yellow-300 to-orange-400 bg-clip-text text-transparent">GRATIS</span> di {site.name}
            </h1>
            <p className="text-base sm:text-lg text-white/85 mb-7 max-w-2xl mx-auto">
              {site.tagline}. Isi form 5 menit → iklan tayang setelah admin approve (biasanya &lt; 24 jam). WA langsung ke penjual, SEO optimal.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                onClick={() => setShowForm(true)}
                className="inline-flex items-center gap-2 bg-white font-bold px-6 py-3 rounded-full hover:scale-105 transition-transform shadow-xl text-sm sm:text-base"
                style={{ color: site.gradient[0] }}
              >
                <Megaphone className="h-5 w-5" /> Mulai Pasang Iklan GRATIS
              </button>
              <a
                href={site.path}
                className="inline-flex items-center gap-2 bg-white/10 backdrop-blur border border-white/30 text-white font-bold px-6 py-3 rounded-full hover:bg-white/20 transition-colors text-sm sm:text-base"
              >
                Lihat Iklan Aktif <Eye className="h-5 w-5" />
              </a>
            </div>

            <div className="grid grid-cols-3 gap-4 mt-10 max-w-2xl mx-auto">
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
          <p className="text-gray-600">Marketplace {site.category} Smart Global Mandiri — kami bantu {isProperti ? 'properti' : isOtomotif ? 'kendaraan' : 'produk'} Anda ditemukan pembeli</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Benefit icon={Rocket} title="Submit Cepat & Mudah" desc="Isi form 5 menit → iklan tayang setelah approved. Tanpa biaya, tanpa komisi penjualan." color="from-blue-500 to-cyan-500" />
          <Benefit icon={TrendingUp} title="SEO Optimized" desc="Iklan dioptimasi SEO agar muncul di Google. Halaman produk {site.name} terindex otomatis." color="from-purple-500 to-pink-500" />
          <Benefit icon={Share2} title="Auto Share WA" desc="Tombol share WhatsApp + floating WA button di setiap halaman iklan. Konversi lebih tinggi." color="from-green-500 to-emerald-500" />
          <Benefit icon={MousePointerClick} title="WA Langsung ke Penjual" desc="Pembeli klik WA → langsung ke nomor Anda. Tidak ada perantara, deal lebih cepat." color="from-orange-500 to-red-500" />
          <Benefit icon={MapPin} title="Lokasi & Area" desc={`Tampil berdasarkan lokasi${isProperti ? ' (kota/kabupaten)' : ''}. Pembeli lokal lebih mudah temukan Anda.`} color="from-indigo-500 to-purple-500" />
          <Benefit icon={Shield} title="Tampil di SGM Store" desc={`${site.name} bagian dari Smart Global Mandiri — reputasi marketplace terpercaya. Backlink SGM otomatis.`} color="from-yellow-500 to-orange-500" />
        </div>
      </section>

      {/* === CTA FINAL === */}
      <section className="py-12" style={{ backgroundImage: gradient }}>
        <div className="max-w-4xl mx-auto px-4 text-center text-white">
          <h2 className="text-2xl sm:text-3xl font-black mb-3">
            Siap Pasang {isProperti ? 'Properti' : isOtomotif ? 'Kendaraan' : 'Produk'} Anda?
          </h2>
          <p className="text-white/85 mb-6">
            GRATIS tanpa biaya. Iklan tayang setelah admin approve (biasanya &lt; 24 jam).
          </p>
          <button
            onClick={() => setShowForm(true)}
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
            {/* Header modal (themed) */}
            <div className="sticky top-0 text-white px-5 py-4 flex items-center justify-between rounded-t-2xl z-10" style={{ backgroundImage: gradient }}>
              <div>
                <h2 className="font-black text-lg flex items-center gap-2">
                  <Megaphone className="h-5 w-5" /> Form Pasang Iklan {site.name}
                </h2>
                <p className="text-xs text-white/80">GRATIS · Isi data {isProperti ? 'properti' : isOtomotif ? 'kendaraan' : 'produk'} Anda</p>
              </div>
              <button onClick={() => setShowForm(false)} className="text-white/80 hover:text-white text-2xl leading-none">×</button>
            </div>

            {submitState === 'success' ? (
              <div className="p-8 text-center">
                <CheckCircle2 className="h-16 w-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-xl font-black text-gray-900 mb-2">Iklan Terkirim!</h3>
                <p className="text-gray-600 mb-4">
                  {isProperti ? 'Properti' : isOtomotif ? 'Kendaraan' : 'Produk'} Anda akan direview admin {site.name} dalam &lt; 24 jam. Anda akan dihubungi via WhatsApp jika approved.
                </p>
                <p className="text-xs text-gray-500 bg-gray-50 p-3 rounded-lg">
                  💡 Tip: Pastikan nomor WhatsApp aktif & gambar jelas untuk approval lebih cepat.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
                {/* Honeypot (hidden — bot isi = spam) */}
                <input type="text" {...register('website')} style={{ display: 'none' }} tabIndex={-1} autoComplete="off" />

                {/* Section 1: Data Penjual */}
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
                    <Input label="Link E-commerce/Website" name="cpEcommerce" register={register} placeholder="https://..." />
                    <Input label="Link Sosmed (IG/FB/TikTok)" name="cpSosmed" register={register} />
                  </div>
                </div>

                {/* Section 2: Data Produk/Properti/Kendaraan */}
                <div>
                  <h3 className="text-sm font-bold text-gray-900 mb-2 flex items-center gap-2">
                    <span className="bg-gray-100 text-gray-700 w-5 h-5 rounded-full flex items-center justify-center text-xs">2</span>
                    Data {isProperti ? 'Properti' : isOtomotif ? 'Kendaraan' : 'Produk'}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label={`Nama ${isProperti ? 'Properti' : isOtomotif ? 'Kendaraan' : 'Produk'} *`} name="name" register={register} required error={errors.name} placeholder={isProperti ? 'Rumah di Bogor 3KT' : isOtomotif ? 'Honda Brio 2020' : 'Nama produk'} />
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
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Gambar {isProperti ? 'Properti' : isOtomotif ? 'Kendaraan' : 'Produk'}</label>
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
                      <p className="text-[10px] text-gray-500 mt-1">Max 3MB · JPG/PNG/WebP{isProperti ? ' · foto depan rumah/tanah disarankan' : ''}</p>
                    </div>
                  </div>

                  {/* Deskripsi */}
                  <div className="mt-3">
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Deskripsi * (min 30 karakter)</label>
                    <textarea
                      {...register('description', { required: true, minLength: 30 })}
                      rows={5}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder={isProperti ? 'Jelaskan: tipe properti, luas, KT/KM, sertifikat, akses jalan, fasilitas, dll' : isOtomotif ? 'Jelaskan: merek, tipe, tahun, warna, km, kondisi, kelengkapan, dll' : 'Jelaskan produk Anda: fitur, keunggulan, kondisi, dll'}
                    />
                    {errors.description && <span className="text-xs text-red-500">Deskripsi minimal 30 karakter</span>}
                  </div>
                </div>

                {/* Section 3: SEO (opsional) */}
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 space-y-3">
                  <h3 className="text-sm font-bold text-blue-800 flex items-center gap-2">
                    <Sparkles className="h-4 w-4" /> SEO (opsional — bantu muncul di Google)
                  </h3>
                  <Input label="SEO Judul (meta title)" name="seoTitle" register={register} placeholder="Judul untuk Google (max 60 char)" />
                  <Input label="SEO Deskripsi (meta description)" name="seoDescription" register={register} placeholder="Deskripsi untuk Google search (max 160 char)" />
                  <Input label="Keywords (pisah koma)" name="keywords" register={register} placeholder={isProperti ? 'rumah bogor, jual rumah, properti' : isOtomotif ? 'mobil bekas, honda brio, jual mobil' : 'keyword1, keyword2'} />
                  <p className="text-[10px] text-blue-600">Admin akan optimasi SEO lebih lanjut setelah approve.</p>
                </div>

                {/* Catatan */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Catatan untuk Admin (opsional)</label>
                  <textarea
                    {...register('cpCatatan')}
                    rows={2}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Misal: minta highlight, info tambahan, dll"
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
