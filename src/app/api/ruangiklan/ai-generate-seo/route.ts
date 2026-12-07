import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

/**
 * POST /api/ruangiklan/ai-generate-seo
 * Body: { field, namaProduk, kategori, harga, deskripsi, cpToko, cpLokasi }
 * field: seoJudul | seoDeskripsi | seoKeywords | seoH1 | seoH2 | seoH3 |
 *        iklanHooked | floatingWaText | closingIklan | shareWaText
 * Returns: { content: string }
 *
 * Konten dibuat SANGAT HUMANIS — bahasa Indonesia natural, ramah, persuasif,
 * seolah penjual asli ngobrol sama calon buyer. Disesuaikan dgn input produk
 * (nama, kategori, deskripsi, harga, toko, lokasi). Dipermanis kata + emoji/stiker.
 * Tidak kaku/janggal/robotik. Dipakai untuk SGM & seller (form identik).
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
    const { field, namaProduk, kategori, harga, deskripsi, cpToko, cpLokasi } = body

    if (!field || !namaProduk) {
      return NextResponse.json({ error: 'field & namaProduk wajib' }, { status: 400 })
    }

    const hargaStr = harga ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(Number(harga)) : ''
    const toko = cpToko || 'Ruang Iklan'
    const lokasi = cpLokasi || ''
    const descShort = (deskripsi || '').slice(0, 280).replace(/\s+/g, ' ').trim()
    const fallback = getFallback(field, namaProduk, kategori, hargaStr, toko, lokasi, descShort)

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
    const systemPrompt = `Anda copywriter + seller Indonesia yang ASLI dan berpengalaman. Anda nulis konten produk untuk marketplace & ruang iklan gaya bicara sehari-hari — ramah, hangat, persuasif, dan ENGGA KAKU/robotik/janggal.

PRINSIP WAJIB:
1. BAHASA INDONESIA NATURAL — kayak penjual ramah ngobrol sama calon pembeli. Hindari kata kaku/formal berlebihan ("kami menyediakan", "produk kami merupakan"). Pakai gaya yang bikin nyaman dibaca.
2. HUMANIS — pakai sapaan hangat, kata sifat yang hidup ("mantap", "kece badai", "solusi tepat", "jualan kopian"), variasi kalimat, jangan repetitif.
3. ADAPTIF KE PRODUK — baca nama produk, kategori, deskripsi, harga, toko, lokasi yang dikasih. Tarik fitur/manfaat nyata dari deskripsi. Jangan generik. Kalau produk spesifik (mis. "DNAKE Water Leak Sensor"), sebut fungsi aslinya (deteksi bocor, smart home), bukan puitis kosong.
4. EMOJI/STIKER secukupnya & RELEVAN — 🛒🔥✅🚚💬🎁💰⚡🛡️👀 dll. Jangan berlebihan (max 2-3 per kalimat). Emoji harus mendukung pesan, bukan asal tempel.
5. DIPERMANIS KATA — pilih kata yang menjual: "promo spesial", "stok terbatas", "kualitas oke punya", "harga ramah", "siap kirim", "garansi", "original". Tapi tetap natural, engga clickbait murahan.
6. TIDAK JANGGAL — baca ulang hasilnya. Kalau kedengar aneh/dipaksakan/terlalu puitis, ubah. Konten harus enak dibaca customer awam.
7. SEO-FRIENDLY — selipkan kata kunci alami (nama produk, kategori, varian) tanpa keyword stuffing.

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
    }

    const userPrompt = fieldPrompts[field] || fieldPrompts.seoJudul

    const response = await zai.chat.completions.create({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.85,
      max_tokens: 600,
    })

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

    return NextResponse.json({ ok: true, content: cleaned, source: 'ai' })
  } catch (e: any) {
    console.error('AI generate SEO error:', e)
    const fallback = getFallback(body?.field, body?.namaProduk, body?.kategori, '', body?.cpToko, body?.cpLokasi, body?.deskripsi)
    return NextResponse.json({ ok: true, content: fallback, source: 'template' })
  }
}

/** Fallback humanis (dipakai saat AI endpoint unreachable dari Vercel prod). */
function getFallback(field: string, namaProduk: string, kategori: string, harga: string, cpToko?: string, cpLokasi?: string, deskripsi?: string) {
  const toko = cpToko || 'SGM Store'
  const lokasi = cpLokasi ? ` ${cpLokasi}` : ''
  const kat = kategori || 'produk'
  const descShort = (deskripsi || '').slice(0, 100).replace(/\n/g, ' ').trim()
  switch (field) {
    case 'seoJudul':
      return `Jual ${namaProduk} Murah & Original — ${toko} 🛒`.slice(0, 60)
    case 'seoDeskripsi':
      return `${namaProduk} solusi tepat buat kamu ${descShort ? '— ' + descShort + '. ' : ''}${harga ? `Harga ramah mulai ${harga}, ` : ''}stok ready & kirim cepat. Pesan sekarang 🚚💬`.slice(0, 160)
    case 'seoKeywords':
      return `${namaProduk.toLowerCase()}, ${kat.toLowerCase()}, beli ${namaProduk.toLowerCase()}, jual ${namaProduk.toLowerCase()}, ${namaProduk.toLowerCase()} murah, ${namaProduk.toLowerCase()} original, harga ${namaProduk.toLowerCase()}, ${namaProduk.toLowerCase()} ${toko.toLowerCase()}${lokasi ? ', ' + cpLokasi!.toLowerCase() : ''}, ${namaProduk.toLowerCase()} terbaru, ${kat.toLowerCase()} terlengkap`.slice(0, 220)
    case 'seoH1':
      return `${namaProduk} — Solusi Tepat Buat Kamu 🛡️`.slice(0, 70)
    case 'seoH2':
      return 'Kenapa Produk Ini Wajib Punya? ✅'
    case 'seoH3':
      return `Keunggulan Beli di ${toko} 🚚`.slice(0, 45)
    case 'iklanHooked':
      return `🔥 PROMO SPESIAL HARI INI!\n${namaProduk} — kualitas oke punya${harga ? `, harga ramah mulai ${harga}` : ''} 💰\nStok terbatas, jangan sampe kehabisan ya! Pesan sekarang 🚚💬`
    case 'floatingWaText':
      return `Halo ${toko}, saya mau tanya ${namaProduk} masih ready gak ya? Harganya berapa? Terima kasih 🙏`
    case 'closingIklan':
      return `Jangan Sampe Kehabisan!\nStok terbatas${harga ? `, harga mulai ${harga}` : ''} — pesan sekarang lewat WhatsApp 🚀💬`
    case 'shareWaText':
      return `🔥 ${namaProduk}\n${harga ? `💰 Harga ${harga}\n` : ''}Lihat & pesan sekarang ya 👉`
    default:
      return ''
  }
}
