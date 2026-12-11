/**
 * SEO Keywords Engine — generate ribuan keyword unik per konten (target 5000, Batch 4).
 *
 * Mendukung 5 segmen: Product, Article, DigitalCard, IklanProduk, ImageAsset.
 *
 * Strategi: kombinasi base phrase (dari atribut konten + judul + isi/deskripsi) × modifier
 * komersial (harga/jual/murah/terbaik/strategis/tercepat/solusi/terenak...) × lokasi
 * (jakarta/bekasi/kecamatan/kota/provinsi...) × intent (review/spesifikasi/...). Keyword
 * PRIORITAS (berkenaan dgn produk + judul + isi) ditaruh di urutan paling depan. Hasil
 * di-dedup + di-filter. Target 5000 keyword unik (Batch 4 — naik dari 1500).
 *
 * Dipakai oleh:
 *  - scripts/backfill-seo-keywords-all.ts (backfill massal semua segmen)
 *  - /api/products/generate-keywords (tombol admin produk)
 *  - /api/{articles,digital-card,ruangiklan}/generate-keywords (tombol admin per segmen)
 *  - /api/seo-keywords/generate (tombol Generate Keywords di admin form)
 */

export interface ProductKeywordAttrs {
  name: string
  brand?: string | null
  tipe?: string | null
  category?: string | null
  location?: string | null
  judul?: string | null
  /** isi iklan / deskripsi produk (Batch 4) — kata penting diekstrak jadi base phrase */
  deskripsi?: string | null
}

export interface ArticleKeywordAttrs {
  title: string
  category?: string | null
  tags?: string | null
}

export interface DigitalCardKeywordAttrs {
  name: string
  companyName?: string | null
  position?: string | null
  tagline?: string | null
}

export interface IklanKeywordAttrs {
  namaProduk: string
  kategori?: string | null
  cpToko?: string | null
  cpLokasi?: string | null
  judul?: string | null
  /** isi iklan / deskripsi (Batch 4) — kata penting diekstrak jadi base phrase */
  deskripsi?: string | null
}

export interface ImageKeywordAttrs {
  altText?: string | null
  caption?: string | null
  source?: string | null
  refId?: string | null
}

/** Modifier komersial — intent beli/jual/harga + strategis/tercepat/solusi/terenak (Batch 4, ~70) */
const MODIFIERS = [
  'harga', 'jual', 'beli', 'murah', 'terbaik', 'terdekat', 'termurah',
  'terpercaya', 'terlengkap', 'berkualitas', 'original', 'resmi', 'garansi',
  'distributor', 'supplier', 'grosir', 'agen', 'dealer', 'toko', 'online',
  'promo', 'diskon', 'baru', 'termurah 2026', 'harga terbaru', 'harga murah',
  'cash', 'kredit', 'gratis ongkir', 'kirim', 'pusat', 'pabrik', 'produsen',
  'rekomendasi', 'terpopuler', 'terlaris', 'best seller', 'bergaransi',
  'spesial', 'eksklusif', 'premium', 'ekonomis', 'hemat', 'terjangkau',
  'strategis', 'tercepat', 'solusi', 'terenak', 'terbaik 2026', 'terbaru',
  'handal', 'profesional', 'resmi terdaftar', 'tempat', 'pusat resmi',
  'grosir termurah', 'agen resmi', 'dealer resmi', 'distributor resmi',
  'supplier resmi', 'vendor', 'layanan', 'jasa', 'sewa', 'rental', 'kontrakan',
  'murah meriah', 'harga grosir', 'harga agen', 'bersaing', 'kompetitif',
  'unggulan', 'pilihan', 'favorit', 'andalan', 'terkemuka', 'ternama',
  'terkenal', 'terbaik di indonesia',
]

/** Lokasi geografis — SEO lokal + kecamatan/kota/kabupaten/provinsi (Batch 4, ~55) */
const LOCATIONS = [
  'jakarta', 'bekasi', 'tangerang', 'depok', 'bogor', 'bandung', 'surabaya',
  'semarang', 'medan', 'yogyakarta', 'indonesia', 'se-indonesia',
  'online', 'terdekat', 'jakarta timur', 'jakarta barat', 'jakarta selatan',
  'jakarta utara', 'jakarta pusat', 'banten', 'jabodetabek', 'karawang',
  'cikarang', 'tangerang selatan', 'bali', 'malang', 'solo',
  'palembang', 'makassar', 'pekanbaru', 'kecamatan', 'kota', 'kabupaten',
  'provinsi', 'jawa barat', 'jawa tengah', 'jawa timur', 'dki jakarta',
  'bekasi timur', 'bekasi barat', 'bekasi selatan', 'bekasi utara',
  'cibitung', 'cibubur', 'cipayung', 'jawa', 'sumatera',
  'kalimantan', 'sulawesi', 'bsd', 'serpong', 'bintaro',
  'cimahi', 'tasikmalaya', 'cirebon', 'tegal', 'pekalongan',
]

/** Intent informasi — long-tail SEO (Batch 4, ~55) */
const INTENTS = [
  'review', 'spesifikasi', 'spesifikasi lengkap', 'harga terbaru',
  'tempat beli', 'cara pakai', 'kelebihan', 'kekurangan', 'testimoni',
  'harga grosir', 'harga distributor', 'jenis', 'rekomendasi', 'ulasan',
  'jenis jenis', 'macam macam', 'fungsi', 'kegunaan', 'manfaat',
  'vs', 'alternatif', 'perbandingan', 'terbaru 2026', 'second', 'bekas',
  'baru', 'original vs kw', 'cara kerja', 'tips memilih', 'panduan beli',
  'harga pasaran', 'kisaran harga', 'estimasi harga', 'keunggulan',
  'spesifikasi teknis', 'dimensi', 'warna', 'tempat jual', 'alamat jual',
  'cara pesan', 'cara order', 'cod', 'bayar di tempat', 'kirim rumah',
  'gratis kirim', 'kirim se-indonesia', 'kirim luar kota', 'garansi resmi',
  'servis', 'after sales', 'toko terpercaya', 'tempat terpercaya',
  'harga kompetitif', 'harga bersaing', 'diskon besar', 'promo terbatas',
]

/** Subset utama untuk kombinasi silang (Batch 4 — diperluas utk capai 5000 keyword) */
const TOP_MODIFIERS = ['jual', 'harga', 'beli', 'murah', 'terbaik', 'terdekat', 'resmi', 'original', 'grosir', 'garansi', 'promo', 'termurah', 'strategis', 'tercepat', 'solusi', 'terenak', 'terpercaya', 'terlaris']
const TOP_LOCATIONS = ['jakarta', 'bekasi', 'tangerang', 'depok', 'bogor', 'bandung', 'surabaya', 'jabodetabek', 'online', 'terdekat', 'indonesia', 'se-indonesia', 'kecamatan', 'kota', 'kabupaten', 'provinsi', 'jawa barat', 'banten']
const TOP_INTENTS = ['review', 'spesifikasi', 'harga terbaru', 'tempat beli', 'testimoni', 'rekomendasi', 'kelebihan', 'kekurangan', 'ulasan', 'harga grosir', 'cara pakai', 'tips memilih', 'terbaru 2026', 'panduan beli', 'kisaran harga', 'cara pesan', 'garansi resmi', 'promo terbatas']

function clean(s: string): string {
  return s.toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
}

/** Keyword PRIORITAS — berkenaan dgn produk + judul. Ditaruh paling depan. */
function buildPriorityKeywords(ctx: {
  name: string
  judul?: string | null
  brand?: string | null
  kategori?: string | null
  toko?: string | null
  lokasi?: string | null
}): string[] {
  const out: string[] = []
  const name = clean(ctx.name)
  const judul = clean(ctx.judul || '')
  const brand = clean(ctx.brand || '')
  const kategori = clean(ctx.kategori || '')
  const toko = clean(ctx.toko || '')
  const lokasi = clean(ctx.lokasi || '')
  const nameWords = name.split(' ').filter(Boolean)

  // 1. Exact name + judul (paling prioritas)
  if (name) out.push(name)
  if (judul && judul !== name) out.push(judul)

  // 2. name × modifier komersial inti
  const coreMods = ['jual', 'harga', 'beli', 'murah', 'terbaik', 'terdekat', 'termurah', 'resmi', 'original', 'garansi', 'grosir', 'distributor', 'toko', 'online', 'promo', 'diskon', '2026', 'terbaru']
  coreMods.forEach(m => {
    if (m === 'jual' || m === 'beli' || m === 'grosir' || m === 'distributor') out.push(`${m} ${name}`)
    else out.push(`${name} ${m}`)
  })

  // 3. Frasa beli populer
  out.push(`beli ${name} murah`, `jual ${name} murah`, `${name} harga terbaik`, `${name} original garansi`)

  // 4. name × lokasi utama
  TOP_LOCATIONS.slice(0, 8).forEach(l => out.push(`${name} ${l}`, `jual ${name} ${l}`))

  // 5. brand + name
  if (brand && brand !== name) {
    out.push(brand, `${brand} ${name}`, `jual ${brand} ${nameWords.slice(0, 2).join(' ')}`, `${brand} ${nameWords.slice(0, 2).join(' ')}`)
  }

  // 6. kategori + name
  if (kategori && kategori !== name) {
    out.push(kategori, `${name} ${kategori}`, `jual ${kategori}`, `${kategori} terbaik`)
  }

  // 7. toko + name
  if (toko && toko !== name) {
    out.push(`${toko} ${nameWords.slice(0, 2).join(' ')}`, `toko ${toko}`, `beli ${name} di ${toko}`)
  }

  // 8. lokasi spesifik (jika ada)
  if (lokasi) {
    out.push(`${name} ${lokasi}`, `jual ${name} ${lokasi}`, `${name} murah ${lokasi}`)
  }

  // 9. kata dari judul (selain name) × modifier inti — skip stopwords/modifier generik
  const STOPWORDS = new Set(['jual','harga','beli','murah','di','yang','dan','untuk','pada','dari','ke','atau','dengan','ini','itu','terbaik','termurah','terdekat','original','resmi','garansi','promo','diskon','baru','2026','terbaru','amp'])
  if (judul && judul !== name) {
    const judulWords = judul.split(' ').filter(w => w && !name.includes(w) && w.length > 3 && !STOPWORDS.has(w)).slice(0, 4)
    judulWords.forEach(w => {
      out.push(w)
      out.push(`jual ${w}`)
      out.push(`harga ${w}`)
    })
  }

  // 10. short phrase dari name
  const short2 = nameWords.slice(0, 2).join(' ')
  const short3 = nameWords.slice(0, 3).join(' ')
  if (short2 && short2 !== name) out.push(short2, `jual ${short2}`, `${short2} murah`)
  if (short3 && short3 !== name && short3 !== short2) out.push(short3, `jual ${short3}`)

  // Dedup + filter dasar
  const seen = new Set<string>()
  return out.filter(k => {
    const kk = k.trim()
    if (!kk || kk.length < 3 || kk.length > 60) return false
    if (seen.has(kk)) return false
    seen.add(kk)
    return true
  })
}

/**
 * Core: prioritas dulu, lalu kombinasi base × modifier × lokasi × intent → ribuan keyword.
 * Di-dedup + di-filter (panjang 3-60 char, max 6 kata, tidak ada kata berulang). Slice 1500.
 */
function combineBases(bases: string[], priorityCtx?: Parameters<typeof buildPriorityKeywords>[0]): string[] {
  const priority = priorityCtx ? buildPriorityKeywords(priorityCtx) : []
  const kw = new Set<string>(priority)

  // Kombinasi 2-faktor (volume besar, relevan)
  bases.forEach(b => {
    MODIFIERS.forEach(m => kw.add(`${m} ${b}`))
    LOCATIONS.forEach(l => kw.add(`${b} ${l}`))
    INTENTS.forEach(i => kw.add(`${b} ${i}`))
  })

  // Kombinasi 3-faktor (top subset — kontrol volume + tetap relevan)
  bases.forEach(b => {
    TOP_MODIFIERS.forEach(m => TOP_LOCATIONS.forEach(l => kw.add(`${m} ${b} ${l}`)))
    TOP_MODIFIERS.forEach(m => TOP_INTENTS.forEach(i => kw.add(`${m} ${b} ${i}`)))
    TOP_INTENTS.forEach(i => TOP_LOCATIONS.forEach(l => kw.add(`${b} ${i} ${l}`)))
  })

  // Kombinasi 4-faktor (Batch 4 — top subset utk capai 5000 keyword unik)
  bases.forEach(b => {
    TOP_MODIFIERS.slice(0, 8).forEach(m =>
      TOP_LOCATIONS.slice(0, 8).forEach(l =>
        TOP_INTENTS.slice(0, 6).forEach(i => kw.add(`${m} ${b} ${l} ${i}`))
      )
    )
  })

  // Base itself + short phrase
  bases.forEach(b => kw.add(b))

  const filtered = Array.from(kw)
    .filter(k => k.length >= 3 && k.length <= 60)
    .filter(k => k.split(' ').length <= 8)
    .filter(k => !/^\d+$/.test(k.trim()))
    .filter(k => {
      const words = k.split(' ')
      return words.length === new Set(words).size
    })

  // Prioritas sudah di-depup saat dibuat; pastikan tetap di depan setelah filter global.
  const priorityFiltered = priority.filter(p => filtered.includes(p))
  const rest = filtered.filter(k => !priorityFiltered.includes(k))
  return [...priorityFiltered, ...rest].slice(0, 5000)
}

/** Bangun base phrases produk-spesifik dari name/brand/tipe/category/judul */
function buildProductBases(p: ProductKeywordAttrs): string[] {
  const bases = new Set<string>()
  const name = clean(p.name)
  const brand = clean(p.brand || '')
  const tipe = clean(p.tipe || '')
  const category = clean(p.category || '')
  const judul = clean(p.judul || '')
  const nameWords = name.split(' ').filter(Boolean)

  if (name) bases.add(name)
  if (judul && judul !== name) bases.add(judul)
  if (brand) {
    bases.add(brand)
    if (tipe) {
      bases.add(tipe)
      bases.add(`${brand} ${tipe}`)
      bases.add(`${tipe} ${brand}`)
    }
    bases.add(`${brand} ${nameWords.slice(0, 2).join(' ')}`)
  }
  if (tipe) bases.add(tipe)
  if (category) {
    bases.add(category)
    bases.add(`${nameWords.slice(0, 2).join(' ')} ${category}`)
    if (brand) bases.add(`${brand} ${category}`)
  }
  const short2 = nameWords.slice(0, 2).join(' ')
  const short3 = nameWords.slice(0, 3).join(' ')
  if (short2 && short2 !== name) bases.add(short2)
  if (short3 && short3 !== name && short3 !== short2) bases.add(short3)
  // Kata individual penting dari name + judul
  nameWords.filter(w => w.length > 2).slice(0, 4).forEach(w => bases.add(w))

  // Kata penting dari isi iklan / deskripsi (Batch 4) — skip stopwords/modifier generik
  const deskripsi = clean(p.deskripsi || '')
  if (deskripsi) {
    const STOP = new Set(['dan','yang','di','untuk','pada','dari','ke','atau','dengan','ini','itu','adalah','akan','juga','lebih','sangat','sebuah','produk','dll','dsb','harga','jual','beli','murah','terbaik','termurah','terdekat','original','resmi','garansi','promo','diskon','baru','terbaru','amp','kami','anda','saya'])
    deskripsi.split(/\s+/)
      .filter(w => w.length > 3 && !STOP.has(w) && !/^\d+$/.test(w))
      .slice(0, 8)
      .forEach(w => bases.add(w))
    // Frasa 2-kata penting dari deskripsi (windowing)
    const dWords = deskripsi.split(/\s+/).filter(w => w.length > 3 && !STOP.has(w) && !/^\d+$/.test(w))
    for (let i = 0; i < Math.min(dWords.length - 1, 6); i++) {
      bases.add(`${dWords[i]} ${dWords[i + 1]}`)
    }
  }

  return Array.from(bases).filter(Boolean)
}

export function generateProductKeywords(p: ProductKeywordAttrs): string[] {
  return combineBases(buildProductBases(p), {
    name: p.name,
    judul: p.judul,
    brand: p.brand,
    kategori: p.category,
    toko: p.brand,
    lokasi: p.location,
  })
}

/** Bangun base phrases artikel dari title/category/tags */
function buildArticleBases(a: ArticleKeywordAttrs): string[] {
  const bases = new Set<string>()
  const title = clean(a.title)
  const category = clean(a.category || '')
  const titleWords = title.split(' ').filter(Boolean)

  if (title) bases.add(title)
  const short2 = titleWords.slice(0, 2).join(' ')
  const short3 = titleWords.slice(0, 3).join(' ')
  if (short2 && short2 !== title) bases.add(short2)
  if (short3 && short3 !== title && short3 !== short2) bases.add(short3)
  if (category) {
    bases.add(category)
    bases.add(`${short2} ${category}`)
    bases.add(`artikel ${category}`)
  }
  if (a.tags) {
    a.tags.split(',').forEach(t => {
      const tc = clean(t)
      if (tc) bases.add(tc)
    })
  }
  return Array.from(bases).filter(Boolean)
}

export function generateArticleKeywords(a: ArticleKeywordAttrs): string[] {
  return combineBases(buildArticleBases(a), { name: a.title, judul: a.title, kategori: a.category })
}

/** Bangun base phrases kartu nama digital dari name/companyName/position */
function buildDigitalCardBases(c: DigitalCardKeywordAttrs): string[] {
  const bases = new Set<string>()
  const name = clean(c.name)
  const company = clean(c.companyName || '')
  const position = clean(c.position || '')
  const tagline = clean(c.tagline || '')

  if (name) bases.add(name)
  if (company) {
    bases.add(company)
    bases.add(`kartu nama ${company}`)
    bases.add(`kartu nama digital ${company}`)
    if (name) bases.add(`${name} ${company}`)
    if (position) bases.add(`${company} ${position}`)
  }
  if (position) {
    bases.add(position)
    bases.add(`kontak ${position}`)
  }
  if (tagline) bases.add(tagline)
  bases.add('kartu nama digital')
  bases.add('kartu nama online')
  return Array.from(bases).filter(Boolean)
}

export function generateDigitalCardKeywords(c: DigitalCardKeywordAttrs): string[] {
  return combineBases(buildDigitalCardBases(c), { name: c.name, judul: c.tagline, toko: c.companyName })
}

/** Bangun base phrases iklan dari namaProduk/kategori/cpToko/cpLokasi/judul/deskripsi */
function buildIklanBases(i: IklanKeywordAttrs): string[] {
  const bases = new Set<string>()
  const nama = clean(i.namaProduk)
  const kategori = clean(i.kategori || '')
  const toko = clean(i.cpToko || '')
  const judul = clean(i.judul || '')
  const namaWords = nama.split(' ').filter(Boolean)

  if (nama) bases.add(nama)
  if (judul && judul !== nama) bases.add(judul)
  const short2 = namaWords.slice(0, 2).join(' ')
  const short3 = namaWords.slice(0, 3).join(' ')
  if (short2 && short2 !== nama) bases.add(short2)
  if (short3 && short3 !== nama && short3 !== short2) bases.add(short3)
  if (kategori) {
    bases.add(kategori)
    bases.add(`${short2} ${kategori}`)
    bases.add(`iklan ${kategori}`)
  }
  if (toko) {
    bases.add(toko)
    bases.add(`${toko} ${short2}`)
    bases.add(`toko ${toko}`)
  }
  // Kata individual penting dari nama
  namaWords.filter(w => w.length > 2).slice(0, 4).forEach(w => bases.add(w))
  // Kata penting dari isi iklan / deskripsi (Batch 4)
  const deskripsi = clean(i.deskripsi || '')
  if (deskripsi) {
    const STOP = new Set(['dan','yang','di','untuk','pada','dari','ke','atau','dengan','ini','itu','adalah','akan','juga','lebih','sangat','sebuah','produk','dll','dsb','harga','jual','beli','murah','terbaik','termurah','terdekat','original','resmi','garansi','promo','diskon','baru','terbaru','amp','kami','anda','saya'])
    const dWords = deskripsi.split(/\s+/).filter(w => w.length > 3 && !STOP.has(w) && !/^\d+$/.test(w))
    dWords.slice(0, 8).forEach(w => bases.add(w))
    for (let idx = 0; idx < Math.min(dWords.length - 1, 6); idx++) {
      bases.add(`${dWords[idx]} ${dWords[idx + 1]}`)
    }
  }
  return Array.from(bases).filter(Boolean)
}

export function generateIklanKeywords(i: IklanKeywordAttrs): string[] {
  return combineBases(buildIklanBases(i), {
    name: i.namaProduk,
    judul: i.judul,
    kategori: i.kategori,
    toko: i.cpToko,
    lokasi: i.cpLokasi,
  })
}

/** Bangun base phrases gambar dari altText/caption/source (generic image SEO) */
function buildImageBases(img: ImageKeywordAttrs): string[] {
  const bases = new Set<string>()
  const alt = clean(img.altText || '')
  const caption = clean(img.caption || '')

  if (alt) bases.add(alt)
  if (caption && caption !== alt) bases.add(caption)
  bases.add('gambar produk')
  bases.add('foto produk')
  bases.add('gambar iklan')
  bases.add('foto iklan')
  bases.add('gambar katalog')
  bases.add('gambar Ruang Iklan')
  const src = img.source || ''
  if (src === 'ruangiklan-upload') bases.add('gambar iklan ruang iklan')
  if (src === 'ai-enhance') bases.add('gambar AI enhanced')
  if (src === 'upload-image') bases.add('gambar upload')
  if (alt) {
    bases.add(`${alt} gambar`)
    bases.add(`foto ${alt}`)
  }
  return Array.from(bases).filter(Boolean)
}

export function generateImageKeywords(img: ImageKeywordAttrs): string[] {
  return combineBases(buildImageBases(img), { name: img.altText || img.caption || 'gambar produk', judul: img.caption })
}

/** Gabung array keyword jadi string comma-separated untuk disimpan di DB. */
export function keywordsToString(keywords: string[]): string {
  return keywords.join(', ')
}

/** Parse string comma-separated kembali ke array. */
export function parseKeywords(s?: string | null): string[] {
  if (!s) return []
  return s.split(',').map(k => k.trim()).filter(Boolean)
}
