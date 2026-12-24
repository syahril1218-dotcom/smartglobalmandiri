import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import ZAI from 'z-ai-web-dev-sdk'
import { extractJsonObject } from '@/lib/json-safe'
import * as fs from 'fs'
import * as path from 'path'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

// Ensure Z.AI config is available at runtime
async function ensureZaiConfig() {
  const configPaths = [
    path.join(process.cwd(), '.z-ai-config'),
    '/tmp/.z-ai-config',
  ]
  for (const p of configPaths) {
    try {
      if (fs.existsSync(p)) return true
    } catch {}
  }
  const zaiConfig = process.env.ZAI_CONFIG
  if (zaiConfig) {
    try {
      fs.writeFileSync('/tmp/.z-ai-config', zaiConfig)
      try { fs.writeFileSync(path.join(process.cwd(), '.z-ai-config'), zaiConfig) } catch {}
      return true
    } catch (e) {
      console.error('Failed to write z-ai-config:', e)
    }
  }
  return false
}

const WHATSAPP_NUMBER = '082122154618'
const WHATSAPP_INTL = '6282122154618'

// Lokasi Indonesia untuk SEO natural (dipakai untuk keyword long-tail)
const INDONESIA_LOCATIONS = [
  // Provinsi
  'Jakarta', 'Jawa Barat', 'Jawa Tengah', 'Jawa Timur', 'Banten', 'Yogyakarta', 'Bali',
  'Sumatera Utara', 'Sumatera Barat', 'Sumatera Selatan', 'Riau', 'Lampung', 'Jambi',
  'Kalimantan Timur', 'Kalimantan Barat', 'Kalimantan Selatan', 'Kalimantan Tengah',
  'Sulawesi Selatan', 'Sulawesi Utara', 'Sulawesi Tengah', 'Papua', 'Maluku',
  'Nusa Tenggara Barat', 'Nusa Tenggara Timur',
  // Kota besar
  'Jakarta', 'Bandung', 'Surabaya', 'Medan', 'Semarang', 'Makassar', 'Palembang',
  'Tangerang', 'Depok', 'Bekasi', 'Bogor', 'Yogyakarta', 'Denpasar', 'Malang',
  'Padang', 'Pekanbaru', 'Manado', 'Balikpapan', 'Samarinda', 'Banjarmasin',
  // Kabupaten populer
  'Bogor', 'Bekasi', 'Tangerang', 'Bandung Barat', 'Sukabumi', 'Cianjur',
  'Klaten', 'Sleman', 'Bantul', 'Magelang', 'Boyolali',
]

// Pilih 5-7 lokasi acak untuk keyword natural (tidak spam)
function pickRandomLocations(count: number = 6): string[] {
  const shuffled = [...INDONESIA_LOCATIONS].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, count)
}

/**
 * POST /api/ai/product-content
 * Auto-generate product content using AI.
 *
 * Body: { name, category, keyFeatures, price, tipe, brand }
 * Returns: { name, shortDesc, description, keywords, seoTitle, seoDescription,
 *            tipe, brand, spesifikasi, whatsappClosing, closingHook }
 */
export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const { name, category, keyFeatures, price, tipe, brand, siteName, siteSlug } = body
    // Site-aware branding (Req 5): CariRuang/OtoHub pakai nama site-nya, bukan hardcoded SGM.
    const brandName = siteName || (siteSlug ? siteSlug.charAt(0).toUpperCase() + siteSlug.slice(1) : 'PT. Smart Global Mandiri (SGM)')

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Nama produk wajib diisi' }, { status: 400 })
    }

    // Ensure Z.AI config is written at runtime
    await ensureZaiConfig()

    const zai = await ZAI.create()

    // SEARCH INTERNET untuk data real spesifikasi berdasarkan tipe + brand
    let searchData = ''
    try {
      const searchQuery = `${tipe || ''} ${brand || ''} ${name} specifications features specs`
      console.log('Searching web for:', searchQuery)
      const searchResult = await Promise.race([
        zai.functions.invoke('web_search' as any, { query: searchQuery, num: 5 } as any),
        new Promise((_, reject) => setTimeout(() => reject(new Error('search timeout')), 15000)),
      ]) as any

      if (searchResult && Array.isArray(searchResult)) {
        searchData = searchResult
          .map((r: any) => `${r.name}: ${r.snippet}`)
          .join('\n')
        console.log('Web search found', searchResult.length, 'results')
      }
    } catch (e: any) {
      console.error('Web search failed:', e.message)
    }

    // Pick random locations for natural SEO keywords
    const seoLocations = pickRandomLocations(6)

    const systemPrompt = `Anda copywriter + SEO specialist sekaligus produk ahli untuk ${brandName} Indonesia.
Tulis seperti bicara ke kakak/teman — ramah, humanis, TIDAK kaku/robotik. Boleh kreatif: tambah ide,
kata-kata menarik, emoji secukupnya (jangan berlebihan). Sesuaikan nada & closing dgn JENIS produk
(jasa vs produk fisik vs harga Call).

PRODUK AHLI: cari/inferensi spesifikasi NYATA berdasarkan Tipe+Brand (contoh: Hikvision DS-2CE16D0T → spec real itu).
Sertakan line type, dimensi, berat, fitur teknis, kapasitas, resolusi yg relevan. Format bullet: "• Label: nilai".
Jangan generic — harus spesifik sesuai model/brand.

OUTPUT JSON dgn field lengkap (urutan bebas):
1. name — nama profesional menarik, mengandung keyword utama, maks 80 karakter.
2. shortDesc — 1-2 kalimat punchy bikin penasaran, maks 200 karakter. Boleh emoji.
3. seoH1 — heading H1 halaman (lebih besar/kuat dari name), menarik + keyword, maks 90 karakter.
4. seoH2 — sub-heading H2 (judul section deskripsi), mis. "Detail & Keunggulan Produk".
5. seoH3 — sub-heading H3 (trust badges), mis. "Kenapa Belanja di SGM?".
6. description — deskripsi lengkap dgn STRUKTUR H2/H3 markdown: pakai "## " utk H2 section, "### " utk H3,
   "• " utk bullet. Saran section (boleh disesuaikan dgn produk, jangan kaku):
   - paragraf pembuka hangat (hook emosional, sapa "Kakak")
   - ## Detail Produk (bullet spec real dari tipe+brand)
   - ## Keungggulan Produk (4-5 bullet, kreatif, tidak generik)
   - ## Cara Pemesanan (3-4 langkah singkat & ramah)
   - ## Kenapa Belanja di SGM (trust: 4+ tahun, 100% original, CS responsif, kirim se-Indonesia)
   - closing hangat dgn emoji + ajakan sesuai jenis produk
7. keywords — 12-15 keyword SEO dipisah koma, include 3-4 lokasi natural (jangan spam).
8. seoTitle — menarik untuk Google, maks 60 karakter, keyword+brand.
9. seoDescription — 150-160 karakter, MANUSIAWI (bukan keyword stuffing).
10. tipe — tipe/jenis produk.
11. brand — brand/merk.
12. spesifikasi — daftar spec LENGKAP bullet (8-15 baris): Tipe, Brand, Nama Produk, Kategori, fitur teknis
    NYATA, Kondisi: Baru, Garansi: 1 Tahun Resmi, Stok: Ready, Pengiriman: Se-Indonesia (JNE/J&T/SiCepat/AnterAja),
    Lokasi: Bekasi, Pembayaran: Transfer Bank. JANGAN duplikat Kondisi/Garansi. JANGAN e-wallet/COD.
13. whatsappClosing — closing WhatsApp dgn nomor ${WHATSAPP_NUMBER}, SESUAI jenis produk:
    - JASA/service → ajak konsultasi gratis ("Konsultasikan kebutuhan Kakak…")
    - produk fisik dgn harga angka → ajak pesan ("Pesan sekarang, stok terbatas…")
    - harga CALL/Tanyakan/Diskusikan → "Hubungi kami untuk harga terbaik…"
    Boleh emoji, hangat, tidak kaku.
14. closingHook — 1 kalimat CTA kuat sesuai produk (jasa→konsultasi, produk→pesan, call→hubungi).

Lokasi keyword SEO (pilih 3-4 natural): ${seoLocations.join(', ')}

Bahasa: Indonesia ramah, sapaan "Kakak"/"Kak". Emoji secukupnya. Hindari keyword stuffing & frasa kaku.
Nomor WhatsApp WAJIB: ${WHATSAPP_NUMBER}. Output HARUS JSON valid.`

    const userPrompt = `Buatkan konten produk untuk:

Nama Produk: ${name}
Kategori: ${category || 'tidak disebutkan'}
Tipe: ${tipe || 'inferensi dari nama'}
Brand: ${brand || 'inferensi dari nama'}
Harga: ${price ? 'Rp ' + Number(price).toLocaleString('id-ID') : 'tidak disebutkan'}

${searchData ? `DATA HASIL PENCARIAN INTERNET (gunakan sebagai referensi spesifikasi):
${searchData}

` : ''}Tugas khusus SPESIFIKASI & FEATURE:
- ${searchData ? 'Gunakan data dari pencarian internet di atas untuk spesifikasi yang AKURAT' : 'Inferensi spesifikasi yang masuk akal berdasarkan tipe + brand'}
- Sertakan fitur teknis lengkap (bukan generic)
- Format bullet points: "• Label: nilai"

Contoh format Spesifikasi yang diharapkan:
• Tipe: KX-TS505MXW
• Brand: Panasonic
• Line Type: Single-line analog
• Dialing Mode: Switchable Tone (DTMF) / Pulse
• Volume Control: 6-step electronic handset volume control
• Ringer Selector: 3-step (Off / Low / High)
• Key Functions: Last number redial memory, time flash button
• Dimensions (W x H x D): 150 x 96 x 200 mm
• Weight: ~1.1 kg
• Colors Available: White, Black, Red

Tulis dalam Bahasa Indonesia yang MENJUAL. Closing WAJIB sertakan nomor WhatsApp ${WHATSAPP_NUMBER}.`

    // Retry logic - shorter timeout to fit Vercel serverless limits
    let completion: any = null
    let lastError: any = null
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        completion = await Promise.race([
          zai.chat.completions.create({
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            temperature: 0.7,
            max_tokens: 1500,
            response_format: { type: 'json_object' },
          }),
          new Promise((_, reject) => setTimeout(() => reject(new Error('AI timeout')), 25000)),
        ])
        break
      } catch (e: any) {
        lastError = e
        console.error(`AI attempt ${attempt} failed:`, e.message)
        if (attempt < 2) await new Promise(r => setTimeout(r, 1000))
      }
    }

    const buildFallback = () => {
      // Fallback: konten template tanpa AI — dipakai saat AI timeout/tidak tersedia ATAU output-nya
      // tidak bisa di-parse sebagai JSON (mis. model menjawab daftar bertanda "-")
      const inferredTipe = inferTipe(name, category, tipe)
      const inferredBrand = inferBrand(name, brand)
      // Generate keywords dengan lokasi natural
      const fallbackLocations = pickRandomLocations(4)
      const keywordsWithLocation = [
        category || 'produk', name, 'sgm', 'smart global mandiri',
        `jual ${name}`, `${name} murah`, `beli ${name} online`,
        `${name} ${fallbackLocations[0]}`, `${name} ${fallbackLocations[1]}`,
        `${name} ${fallbackLocations[2]}`, inferredBrand, inferredTipe,
        `${name} terbaik`, `${name} original`,
      ].join(', ')

      return {
        ok: true,
        name: name,
        shortDesc: `${name} - kualitas premium, harga terbaik. Pesan sekarang juga!`,
        description: `${name}

DESKRIPSI PRODUK:
${name} adalah solusi terbaik untuk kebutuhan Anda. Dibuat dengan kualitas premium dari brand ${inferredBrand}, produk ini dirancang untuk memberikan performa optimal dan kepuasan maksimal. Cocok untuk rumah, kantor, maupun bisnis.

Details:
${generateSpec(name, category, inferredTipe, inferredBrand)}

KEUNGGULAN PRODUK:
- Kualitas premium dengan harga terjangkau
- Garansi resmi dan after-sales terpercaya
- Pengiriman ke seluruh Indonesia
- Pembayaran aman dan fleksibel

CARA PEMESANAN:
1. Klik tombol "Chat via WhatsApp" untuk konsultasi gratis
2. Hubungi kami di ${WHATSAPP_NUMBER}
3. Tim kami siap membantu 24/7
4. Pengiriman 2x24 jam kerja setelah konfirmasi pembayaran.

KENAPA BELANJA DI SGM?
- Pengalaman lebih dari 4 tahun
- Produk 100% original
- Customer service yang responsif

💬 Jangan sampai kehabisan! Chat WhatsApp sekarang dan dapatkan penawaran terbaik!`,
        keywords: keywordsWithLocation,
        seoTitle: `${name} - Harga Terbaik ${inferredBrand} | ${brandName}`,
        seoDescription: `${name} ${inferredBrand} - kualitas premium, harga terbaik. Pesan sekarang dengan chat WhatsApp ${WHATSAPP_NUMBER}. Kirim ${fallbackLocations[0]}, ${fallbackLocations[1]}, se-Indonesia!`,
        tipe: inferredTipe,
        brand: inferredBrand,
        spesifikasi: generateSpec(name, category, inferredTipe, inferredBrand),
        whatsappClosing: `💬 Tertarik? Chat WhatsApp sekarang di ${WHATSAPP_NUMBER} untuk pemesanan & info detail. Tim kami siap melayani 24/7!`,
        closingHook: `💬 Chat WhatsApp ${WHATSAPP_NUMBER} sekarang — stok terbatas, jangan sampai kehabisan!`,
        _fallback: true,
        _error: lastError?.message,
      }
    }
    if (!completion) return NextResponse.json(buildFallback())

    const rawContent = completion.choices[0]?.message?.content || ''

    // Model kadang menjawab di luar JSON (mis. daftar bertanda "-") → coba ekstrak {...};
    // bila tetap gagal, pakai konten template supaya tombol AI tidak pernah gagal keras.
    let parsed: Record<string, any> | null = null
    try { parsed = JSON.parse(rawContent) } catch { parsed = extractJsonObject(rawContent) }
    if (!parsed || typeof parsed !== 'object') {
      console.error('AI content parse error (raw):', rawContent.slice(0, 200))
      const fb = buildFallback()
      fb._error = 'Output AI bukan JSON valid — dipakai konten template'
      return NextResponse.json(fb)
    }

    const result = {
      name: parsed.name || name,
      shortDesc: parsed.shortDesc || '',
      description: parsed.description || '',
      keywords: parsed.keywords || '',
      seoTitle: parsed.seoTitle || parsed.name || '',
      seoDescription: parsed.seoDescription || parsed.shortDesc || '',
      tipe: parsed.tipe || inferTipe(name, category, tipe),
      brand: parsed.brand || inferBrand(name, brand),
      spesifikasi: parsed.spesifikasi || '',
      whatsappClosing: parsed.whatsappClosing || `💬 Chat WhatsApp ${WHATSAPP_NUMBER} sekarang untuk pemesanan!`,
      closingHook: parsed.closingHook || `💬 Chat WhatsApp ${WHATSAPP_NUMBER} sekarang!`,
    }

    return NextResponse.json({ ok: true, ...result })
  } catch (e: any) {
    console.error('AI generate content error:', e)
    return NextResponse.json({
      error: 'Gagal generate konten AI: ' + e.message,
    }, { status: 500 })
  }
}

// Helper: infer tipe dari nama produk — extract model number
function inferTipe(name: string, category?: string, explicitTipe?: string): string {
  // 1. Jika user input tipe eksplisit, gunakan itu
  if (explicitTipe && explicitTipe.trim()) return explicitTipe.trim()
  
  // 2. Extract model number dari nama produk
  // Cari semua kemungkinan model number, lalu pilih yang terpanjang (yang ada angkanya)
  // Contoh: "WCR-CAREU770EB-AL7", "KX-TS505MXW", "DS-2CE16D0T"
  const allMatches = name.match(/\b([A-Z0-9][A-Z0-9-]{3,})\b/g) || []
  let bestMatch = ''
  for (const m of allMatches) {
    // Harus mengandung minimal 1 angka (model number selalu ada angka)
    if (/\d/.test(m) && m.length > bestMatch.length) {
      bestMatch = m
    }
  }
  if (bestMatch) return bestMatch
  
  // 3. Cari pattern lain: huruf-angka-huruf (misal: X7Pro, M26v)
  const altMatch = name.match(/\b([A-Z]\d+[A-Z]+\w*)\b/)
  if (altMatch && altMatch[1]) return altMatch[1]
  
  // 4. Fallback: inferensi dari kategori
  const cat = (category || '').toLowerCase()
  const nm = name.toLowerCase()
  if (cat.match(/cctv|kamera|camera/)) return 'Elektronik'
  if (cat.match(/telep|pbx|intercom|door/)) return 'Elektronik'
  if (cat.match(/smart|home|smarthome/)) return 'Smart Home'
  if (cat.match(/herbal|obat|kesehatan/)) return 'Kesehatan'
  if (cat.match(/cookies|rendang|makanan|food/)) return 'Makanan'
  if (cat.match(/fashion|gamis|baju|jas/)) return 'Fashion'
  if (cat.match(/jasa|service/)) return 'Jasa'
  if (cat.match(/property|tanah|rumah/)) return 'Property'
  if (cat.match(/motor|kendaraan|mobil/)) return 'Kendaraan'
  if (nm.match(/service|jasa/)) return 'Jasa'
  return 'Produk'
}

// Helper: infer brand dari nama produk
function inferBrand(name: string, explicitBrand?: string): string {
  // 1. Jika user input brand eksplisit, gunakan itu
  if (explicitBrand && explicitBrand.trim()) return explicitBrand.trim()
  
  // 2. Cari brand known dari nama
  const nm = name.toLowerCase()
  if (nm.match(/hikvision/)) return 'Hikvision'
  if (nm.match(/dahua/)) return 'Dahua'
  if (nm.match(/panasonic/)) return 'Panasonic'
  if (nm.match(/sangoma/)) return 'Sangoma'
  if (nm.match(/ericsson|ipecs/)) return 'Ericsson-LG'
  if (nm.match(/commax/)) return 'Commax'
  if (nm.match(/sanyo/)) return 'Sanyo'
  if (nm.match(/atlas/)) return 'Atlas Copco'
  if (nm.match(/advidia/)) return 'Advidia'
  if (nm.match(/fanvil/)) return 'Fanvil'
  if (nm.match(/sahimed/)) return 'SAHIMED'
  if (nm.match(/dnake/)) return 'Dnake'
  if (nm.match(/sgm/)) return 'SGM'
  
  // 3. Ambil kata pertama sebagai brand (biasanya brand di depan)
  const words = name.trim().split(/\s+/)
  if (words.length > 1 && words[0].length >= 3) {
    // Kapitalisasi kata pertama
    return words[0].charAt(0).toUpperCase() + words[0].slice(1)
  }
  
  return 'OEM'
}

// Helper: generate spec dengan format bullet points — HANYA field dasar yang akurat
// Spec teknis (Line Type, Resolusi, dll) TIDAK di-auto-inferensi (bisa tidak akurat)
// User bisa cari spec real via tombol "Cari Spec di Google" lalu paste manual
function generateSpec(name: string, category?: string, tipe?: string, brand?: string): string {
  const lines: string[] = []
  // Tipe & Brand di baris pertama (mengacu ke input user / auto-extract dari nama)
  lines.push(`• Tipe: ${tipe || '-'}`)
  lines.push(`• Brand: ${brand || '-'}`)
  lines.push(`• Nama Produk: ${name}`)
  if (category) lines.push(`• Kategori: ${category}`)

  // Field dasar yang selalu akurat (tidak di-inferensi)
  lines.push('• Kondisi: Baru')
  lines.push('• Garansi: 1 Tahun Resmi')
  lines.push('• Stok: Ready')
  lines.push('• Pengiriman: Se-Indonesia (JNE, J&T, SiCepat, AnterAja)')
  lines.push('• Lokasi: Bekasi, Indonesia')
  lines.push('• Pembayaran: Transfer Bank')
  return lines.join('\n')
}
