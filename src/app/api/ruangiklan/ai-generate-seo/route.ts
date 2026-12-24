import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { clipWords, productBodyFallback, seoFallbackText, SEO_FIELD_LIMIT, SEO_TEXT_FIELDS, type SeoTextField } from '@/lib/seo-text'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

/**
 * POST /api/ruangiklan/ai-generate-seo
 * Body: { field, namaProduk, kategori, harga, deskripsi, cpToko, cpLokasi,
 *         existingValue?, variation?, similarProducts? }
 * field: seoJudul | seoDeskripsi | seoKeywords | seoH1 | seoH2 | seoH3 |
 *        iklanHooked | floatingWaText | closingIklan | shareWaText | deskripsi
 *        ('deskripsi' = isi halaman Deskripsi Produk, bukan meta tag — anti-duplikat antar produk)
 * Returns: { content: string }
 *
 * Konten dibuat SANGAT HUMANIS — bahasa Indonesia natural, ramah, persuasif,
 * seolah penjual asli ngobrol sama calon buyer. Disesuaikan dgn input produk
 * (nama, kategori, deskripsi, harga, toko, lokasi). Dipermanis kata + emoji/stiker.
 * Tidak kaku/janggal/robotik. Dipakai untuk SGM & seller (form identik).
 *
 * VARIATION (re-generate): saat user klik tombol AI lagi pada field yang sudah
 * terisi, kirim existingValue + variation (incremental counter) + similarProducts
 * (daftar nilai field dari produk sejenis). AI diinstruksikan menghasilkan versi
 * BARU yang berbeda dari existingValue & tidak boleh sama persis dengan salah satu
 * similarProducts. Temperature dinaikkan ke 1.1 + seed random utk diversitas.
 */
export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  try {
    const { field, namaProduk, kategori, harga, deskripsi, cpToko, cpLokasi,
            existingValue, variation, similarProducts } = body

    if (!field || !namaProduk) {
      return NextResponse.json({ error: 'field & namaProduk wajib' }, { status: 400 })
    }
    const isBodyDesc = field === 'deskripsi'
    if (!isBodyDesc && !(SEO_TEXT_FIELDS as readonly string[]).includes(field)) {
      return NextResponse.json({ error: `Field "${String(field).slice(0, 40)}" tidak dikenal` }, { status: 400 })
    }
    const seoField = field as SeoTextField

    const hargaStr = harga ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(Number(harga)) : ''
    const toko = cpToko || 'Ruang Iklan'
    const lokasi = cpLokasi || ''
    const descShort = (deskripsi || '').slice(0, 280).replace(/\s+/g, ' ').trim()
    const fallback = isBodyDesc
      ? productBodyFallback({ namaProduk, kategori, harga: hargaStr, cpToko: toko, cpLokasi: lokasi, deskripsi })
      : seoFallbackText(seoField, { namaProduk, kategori, harga: hargaStr, cpToko: toko, cpLokasi: lokasi, deskripsi })

    // Dynamic import z-ai — endpoint internal-api.z.ai hanya reachable dari sandbox z.ai.
    // Jika gagal (Vercel prod), graceful degrade ke template fallback yang sudah humanis.
    const ZAIModule = await import('z-ai-web-dev-sdk').catch(() => null)
    if (!ZAIModule) {
      return NextResponse.json({ ok: true, content: fallback, source: 'template' })
    }

    const ZAI = ZAIModule.default || ZAIModule
    let zai: any
    try {
      zai = await ZAI.create()
    } catch {
      return NextResponse.json({ ok: true, content: fallback, source: 'template' })
    }

    // System prompt — tekankan humanis, natural, tidak kaku, emoji secukupnya, adaptif ke produk.
    // VARIATION block (req 1): saat re-generate, AI WAJIB hasilkan versi baru yang berbeda dari
    // existingValue & tidak boleh identik dengan salah satu similarProducts (produk sejenis).
    const isRegen = !!existingValue && typeof existingValue === 'string' && existingValue.trim().length > 0
    const varN = (typeof variation === 'number' && variation > 0) ? variation : 0
    const simList = Array.isArray(similarProducts) ? similarProducts.filter((s: any) => s && String(s).trim()).slice(0, 5) : []
    const variationRule = isRegen ? `

8. VARIASI WAJIB (RE-GENERATE ke-${varN + 1}): Ini adalah permintaan ke-${varN + 1} untuk field yang SUDAH terisi. Anda WAJIB menghasilkan versi BARU yang BERBEDA dari nilai sebelumnya. Aturan variasi:
   - NILAI SEBELUMNYA (yang harus dilampaui/diubah total): "${existingValue.slice(0, 300)}"
   - Ganti struktur kalimat, ganti sinonim, ganti urutan manfaat, ganti emoji, ganti hook pembuka, ganti sudut pandang (mis. dari "promo harga" jadi "kualitas" atau "stok terbatas" atau "garansi" atau "kirim cepat").
   - JANGAN ulang frasa yang sama persis. Jangan hasilkan teks yang 80%+ mirip dengan nilai sebelumnya.
   - ${simList.length > 0 ? `JUGA HINDARI teks yang sama persis dengan salah satu contoh produk sejenis berikut (boleh mirip tema, tapi bukan copy-paste):\n${simList.map((s: string, i: number) => `     ${i + 1}. "${String(s).slice(0, 200)}"`).join('\n')}` : 'Tidak ada contoh produk sejenis yang perlu dihindari.'}
   - Setiap permintaan ulang harus menghasilkan copy yang segar & berbeda — bayangkan Anda menulis ulang dari awal dengan sudut pandang marketing yang berbeda.` : `

8. KONTEKS PRODUK SEJENIS (opsional): ${simList.length > 0 ? `Berikut adalah contoh nilai field dari produk sejenis di toko ini — gunakan sebagai inspirasi tema tapi JANGAN copy-paste, hasilkan versi orisinal:\n${simList.map((s: string, i: number) => `   ${i + 1}. "${String(s).slice(0, 200)}"`).join('\n')}` : 'Tidak ada konteks produk sejenis.'}`

    const systemPrompt = `Anda copywriter + seller Indonesia yang ASLI dan berpengalaman. Anda nulis konten produk untuk marketplace & ruang iklan gaya bicara sehari-hari — ramah, hangat, persuasif, dan ENGGA KAKU/robotik/janggal.

PRINSIP WAJIB:
1. BAHASA INDONESIA NATURAL — kayak penjual ramah ngobrol sama calon pembeli. Hindari kata kaku/formal berlebihan ("kami menyediakan", "produk kami merupakan"). Pakai gaya yang bikin nyaman dibaca.
2. HUMANIS — pakai sapaan hangat, kata sifat yang hidup ("mantap", "kece badai", "solusi tepat", "jualan kopian"), variasi kalimat, jangan repetitif.
3. ADAPTIF KE PRODUK — baca nama produk, kategori, deskripsi, harga, toko, lokasi yang dikasih. Tarik fitur/manfaat nyata dari deskripsi. Jangan generik. Kalau produk spesifik (mis. "DNAKE Water Leak Sensor"), sebut fungsi aslinya (deteksi bocor, smart home), bukan puitis kosong.
4. EMOJI/STIKER secukupnya & RELEVAN — 🛒🔥✅🚚💬🎁💰⚡🛡️👀 dll. Jangan berlebihan (max 2-3 per kalimat). Emoji harus mendukung pesan, bukan asal tempel.
5. DIPERMANIS KATA — pilih kata yang menjual: "promo spesial", "stok terbatas", "kualitas oke punya", "harga ramah", "siap kirim", "garansi", "original". Tapi tetap natural, engga clickbait murahan.
6. TIDAK JANGGAL — baca ulang hasilnya. Kalau kedengar aneh/dipaksakan/terlalu puitis, ubah. Konten harus enak dibaca customer awam.
7. SEO-FRIENDLY — selipkan kata kunci alami (nama produk, kategori, varian) tanpa keyword stuffing.${variationRule}

Output HANYA teks hasilnya untuk field yang diminta. Tanpa prefix "Judul:", tanpa quote pembungkus, tanpa penjelasan.`

    // Konteks produk dirangkai sekali — dipakai semua field prompt supaya adaptif.
    const ctx = `PRODUK: ${namaProduk}
KATEGORI: ${kategori || 'Umum'}
HARGA: ${hargaStr || '(belum diset)'}
TOKO: ${toko}${lokasi ? ` · ${lokasi}` : ''}
DESKRIPSI/DETAIL: ${descShort || '(belum ada deskripsi — ambil dari nama & kategori)'}`

    const fieldPrompts: Record<string, string> = {
      seoJudul: `${ctx}

Buat META TITLE (max 60 karakter). Natural, menggoda diklik, mengandung nama produk + daya tarik (harga/promo/kualitas). Boleh 1 emoji di akhir. Contoh gaya: "Jual DNAKE Water Leak Sensor Murah 🛡️". HANYA judulnya, tanpa quote.`,
      seoDeskripsi: `${ctx}

Buat META DESCRIPTION (max 160 karakter). Kalimat natural 1-2 kalimat yang bikin pengen klik: sebut produk + manfaat utama + ajakan + 1-2 emoji. Jangan kaku. Contoh gaya: "Butuh deteksi bocor andal? DNAKE Water Leak Sensor ini solusinya 🔥 Stok ready, harga ramah, kirim cepat. Pesan sekarang!". HANYA deskripsinya, tanpa quote.`,
      seoKeywords: `${ctx}

Buat 10-12 keywords SEO natural (dipisah koma, lowercase). Kombinasi: nama produk, kategori, varian/brand, intent beli ("beli", "jual", "harga", "murah", "terbaru", "original"), lokasi (kalo ada). Pisahkan koma. Tanpa numbering, tanpa quote.`,
      seoH1: `${ctx}

Buat H1 heading utama (max 70 karakter) untuk halaman produk. Natural, hangat, menggoda, mengandung nama produk. Boleh 1 emoji relevan. Contoh gaya: "DNAKE Water Leak Sensor — Jaga Rumah dari Kebocoran 🛡️". HANYA teks heading, tanpa tag <h1>, tanpa quote.`,
      seoH2: `${ctx}

Buat H2 sub-heading (max 50 karakter) untuk bagian deskripsi produk. Natural & bikin penasaran, bukan "Deskripsi Produk" generik. Contoh gaya: "Kenapa Produk Ini Wajib Punya?" atau "Spesifikasi & Keunggulan Lengkap ✅". HANYA teks, tanpa tag <h2>.`,
      seoH3: `${ctx}

Buat H3 heading (max 45 karakter) untuk section trust badges / keunggulan. Natural & meyakinkan. Contoh gaya: "Keunggulan Beli di ${toko} 🛡️" atau "Garansi & Pengiriman Cepat 🚚". HANYA teks, tanpa tag <h3>.`,
      iklanHooked: `${ctx}

Buat IKLAN HOOKED — text promo di tengah halaman yang bikin orang langsung pengen order. 2-4 baris, natural kayak penjual ramah: sapa hangat → sebut manfaat/produk → urgensi (stok terbatas/promo/harga spesial) → ajakan. Pakai emoji relevan 🔥🎁⚡💰. Jangan kaku/formal. Contoh gaya: "🔥 PROMO HARI INI!\n${namaProduk} — solusi tepat buat kamu, harga ramah di kantong 💰\nStok terbatas, jangan sampe kehabisan ya! Pesan sekarang 🚚". Tanpa disclaimer, tanpa quote.`,
      floatingWaText: `Buat text WhatsApp yang natural dikirim calon buyer saat klik tombol WA. Produk: ${namaProduk}. Toko: ${toko}.

Format: sapaan ramah + sebut produk + tanya ketersediaan/harga dengan gaya sopan natural. Contoh: "Halo ${toko}, saya mau tanya ${namaProduk} masih ready gak ya? Harganya berapa? Terima kasih 🙏". Jangan tulis link (auto ditambah saat render). HANYA text WA, tanpa quote.`,
      closingIklan: `${ctx}

Buat CLOSING — text penutup di bawah halaman + CTA WhatsApp. 2-3 baris, natural & hangat: kalimat pertama judul closing (tanpa emoji), baris berikutnya body dgn urgensi + ajakan + emoji. Jangan kaku. Contoh gaya: "Jangan Sampe Kehabisan!\nStok terbatas, harga mulai ${hargaStr || 'ramah'} — pesan sekarang lewat WhatsApp 🚀💬". Tanpa quote.`,
      shareWaText: `${ctx}

Buat text SHARE WhatsApp — yang dikirim user saat share produk ke teman/grup. Natural, ringkas, bikin penasaran: produk + harga + daya tarik + ajakan lihat. Pakai emoji 🔥💰👉. Jangan tulis link actual (auto ditambah). Contoh gaya: "🔥 ${namaProduk}\n💰 Harga ${hargaStr || 'spesial!'}\nLihat & pesan sekarang ya 👉". Tanpa quote.`,
      deskripsi: `${ctx}

Buat DESKRIPSI PRODUK untuk isi halaman iklan (bukan meta tag): paragraf mengalir 4-6 kalimat (±350-600 karakter), TANPA bullet/heading/label. Isi: apa produknya + buat siapa + 2-3 manfaat/fitur nyata dari detail yang diberikan + kondisi/garansi/pengiriman + ajakan tanya-chat WhatsApp. Bahasa Indonesia natural & ramah kayak penjual asli, emoji 2-4 buah yang relevan (🛒🔥✅🚚💬). Sebut nama produk & kategori secara alami. PENTING: hasil HARUS berbeda dari deskripsi produk-produk lain di toko yang sama — jangan pakai template kalimat pembuka yang sama. Tanpa quote, tanpa kata "Deskripsi:" di awal.`,
    }

    const userPrompt = fieldPrompts[field] || fieldPrompts.seoJudul

    // Temperature dinamis: re-generate (existingValue ada) → 1.1 (lebih kreatif/divers),
    // generate pertama → 0.85 (stabil). Plus seed random per request utk diversitas.
    const temperature = isRegen ? 1.1 : 0.85
    const seed = Math.floor(Math.random() * 1_000_000)

    const response = await zai.chat.completions.create({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature,
      max_tokens: 600,
      // @ts-ignore — seed didukung oleh beberapa backend LLM utk reproducibility/diversitas.
      seed,
    } as any)

    const content = response.choices?.[0]?.message?.content?.trim() || ''

    if (!content) {
      return NextResponse.json({ ok: true, content: fallback, source: 'template' })
    }

    // Bersihkan: hapus quote pembungkus + prefix label ("Judul:", "H1:") kalau ada.
    let cleaned = content.trim()
    const first = cleaned.charAt(0)
    const last = cleaned.charAt(cleaned.length - 1)
    if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
      cleaned = cleaned.slice(1, -1).trim()
    }
    cleaned = cleaned.replace(/^(seo\s*(judul|deskripsi|keywords|h1|h2|h3)|judul|h1|h2|h3|title|description)\s*[:\-]\s*/i, '')
    // Batas panjang per field: potong di batas kata (bukan mentah) bila AI melebihi batas.
    if (isBodyDesc) {
      // Deskripsi produk = isi halaman: lebih panjang dari meta (bukan batas SEO_FIELD_LIMIT).
      cleaned = clipWords(cleaned, 900)
    } else {
      const limit = SEO_FIELD_LIMIT[seoField]
      if (limit) cleaned = clipWords(cleaned, limit)
    }

    return NextResponse.json({ ok: true, content: cleaned, source: 'ai' })
  } catch (e: any) {
    console.error('AI generate SEO error:', e)
    const field: string = typeof body?.field === 'string' ? body.field : ''
    const fallback = field === 'deskripsi'
      ? productBodyFallback({ namaProduk: body?.namaProduk, kategori: body?.kategori, harga: '', cpToko: body?.cpToko, cpLokasi: body?.cpLokasi, deskripsi: body?.deskripsi })
      : (SEO_TEXT_FIELDS as readonly string[]).includes(field)
        ? seoFallbackText(field as SeoTextField, { namaProduk: body?.namaProduk, kategori: body?.kategori, harga: '', cpToko: body?.cpToko, cpLokasi: body?.cpLokasi, deskripsi: body?.deskripsi })
        : ''
    return NextResponse.json({ ok: true, content: fallback, source: 'template' })
  }
}
