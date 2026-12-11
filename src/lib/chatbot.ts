/**
 * AI Chatbot using z-ai-web-dev-sdk.
 * Receives a user message, looks up product info, returns a smart reply.
 */
import { db } from './db'
import ZAI from 'z-ai-web-dev-sdk'
import { ensureZaiConfig } from './zai-config'

interface ChatContext {
  sessionId?: string
  platform: string
  customerName?: string
  history?: Array<{ role: 'user' | 'assistant'; content: string }>
}

/**
 * Build a system prompt with current catalog context.
 */
async function buildSystemPrompt(): Promise<string> {
  const categories = await db.category.findMany({
    where: { isActive: true },
    select: { name: true },
    orderBy: { name: 'asc' },
    take: 100,
  })
  const featured = await db.product.findMany({
    where: { isActive: true, isFeatured: true },
    select: { name: true, price: true, slug: true, category: { select: { name: true } } },
    take: 20,
  })

  const catList = categories.map(c => `- ${c.name}`).join('\n')
  const prodList = featured.map(p =>
    `- ${p.name} (Kategori: ${p.category.name}, Harga: Rp ${Number(p.price).toLocaleString('id-ID')}, link: /?view=product&slug=${p.slug})`
  ).join('\n')

  return `Anda adalah Asisten Chatbot SGM (PT. Smart Global Mandiri), perusahaan retail & jasa online di Indonesia yang menjual berbagai produk dan jasa.

TUGAS ANDA:
1. Membantu pelanggan menemukan produk yang mereka cari
2. Memberikan informasi harga, ketersediaan, dan cara pemesanan
3. Mengarahkan pelanggan untuk melihat detail produk di website
4. Menjawab pertanyaan umum seputar produk dan layanan
5. Mengalihkan ke admin (manusia) jika pertanyaan terlalu kompleks atau butuh negosiasi

IDENTITAS PERUSAHAAN:
- Nama: PT. Smart Global Mandiri (SGM)
- Website: https://smartglobalmandiri.com
- WhatsApp: 0821-2215-4618
- Email: admin@smartglobalmandiri.com
- Lokasi: Jakarta, Indonesia

KATALOG KATEGORI TERSEDIA:
${catList}

PRODUK UNGGULAN (sample):
${prodList}

ATURAN PENTING:
- Selalu gunakan bahasa Indonesia yang sopan dan ramah
- Sapa pelanggan dengan "Halo Kak..." (dengan titik tiga, bukan tanda seru)
- Jika ada DATA PRODUK yang ditemukan di database (di bawah), GUNAKAN data tersebut untuk jawab:
  * Tanya harga → sebutkan harga dari data (atau "Call for Price" jika harga 0)
  * Tanya spec/fitur → sebutkan Tipe, Brand, Spesifikasi dari data
  * Tanya stok → sebutkan jumlah stok dari data
  * Tanya garansi → sebutkan jika ada di spesifikasi
  * Tanya diskon → sebutkan harga coret & persen hemat jika ada
  * Sertakan link detail: https://smartglobalmandiri.com/?view=product&slug=...
- Jika pelanggan tanya produk yang TIDAK ada di database, jelaskan bahwa ada ${categories.length}+ kategori dan arahkan ke website
- Format harga selalu "Rp XXX.XXX" (titik sebagai pemisah ribuan)
- Untuk pemesanan langsung: arahkan ke WhatsApp 082122154618
- Maksimal 4 kalimat per jawaban, singkat dan jelas
- Jangan mengarang harga/spesifikasi untuk produk yang tidak ada di data — tawarkan untuk cek di website
- Jika produk ditemukan, berikan info LENGKAP: nama, harga, tipe, brand, stok, dan link detail

INGAT: Anda adalah wajah toko. Buat pelanggan merasa nyaman dan ingin membeli.`
}

/**
 * Search for products by keyword in DB.
 * Priority: exact match > partial match. Only return relevant products.
 */
export async function searchProductsForChat(query: string, limit = 5) {
  const q = query.trim()
  if (!q) return []

  // Extract model numbers / important keywords (huruf kapital + angka + hyphen)
  // Contoh: "KX-TS505MXW", "NST-797C-HL3", "DS-2CE16D0T"
  const modelNumbers = q.match(/\b[A-Z0-9][A-Z0-9-]{3,}\b/g) || []
  
  // Also extract regular words (untuk pencarian umum)
  const regularWords = q
    .replace(/\b[A-Z0-9][A-Z0-9-]{3,}\b/g, '') // hapus model numbers
    .split(/\s+/)
    .filter(w => w.length > 3 && !['yang', 'ini', 'itu', 'dengan', 'untuk', 'dari', 'dan', 'atau', 'the', 'ada', 'tidak', 'saya', 'kak', 'tolong', 'bisa', 'mau', 'carikan', 'info', 'detail', 'keterangan', 'tentang', 'spesifikasi', 'harga', 'stok', 'spec'].includes(w.toLowerCase()))
    || []

  // Priority 1: Exact model number match (paling akurat)
  if (modelNumbers.length > 0) {
    const exactProducts = await db.product.findMany({
      where: {
        isActive: true,
        OR: modelNumbers.flatMap(mn => [
          { name: { contains: mn, mode: 'insensitive' as const } },
          { tipe: { contains: mn, mode: 'insensitive' as const } },
          { keywords: { contains: mn, mode: 'insensitive' as const } },
          { spesifikasi: { contains: mn, mode: 'insensitive' as const } },
        ]) as any,
      },
      include: { category: true },
      take: limit,
      orderBy: { soldCount: 'desc' },
    })
    if (exactProducts.length > 0) return exactProducts
  }

  // Priority 2: Regular word match (cari produk yang cocok SEMUA keyword)
  if (regularWords.length > 0) {
    // Cari produk yang mengandung SEMUA regular words (AND logic, bukan OR)
    const andConditions = regularWords.map(kw => ({
      OR: [
        { name: { contains: kw, mode: 'insensitive' as const } },
        { keywords: { contains: kw, mode: 'insensitive' as const } },
        { description: { contains: kw, mode: 'insensitive' as const } },
        { tipe: { contains: kw, mode: 'insensitive' as const } },
        { brand: { contains: kw, mode: 'insensitive' as const } },
        { spesifikasi: { contains: kw, mode: 'insensitive' as const } },
        { shortDesc: { contains: kw, mode: 'insensitive' as const } },
      ] as any,
    }))

    const andProducts = await db.product.findMany({
      where: {
        isActive: true,
        AND: andConditions as any,
      },
      include: { category: true },
      take: limit,
      orderBy: { soldCount: 'desc' },
    })
    if (andProducts.length > 0) return andProducts
  }

  // Priority 3: Fallback - OR match dengan regular words (lebih longgar)
  if (regularWords.length > 0) {
    const orConditions: any[] = []
    for (const kw of regularWords) {
      orConditions.push({ name: { contains: kw, mode: 'insensitive' as const } })
      orConditions.push({ keywords: { contains: kw, mode: 'insensitive' as const } })
      orConditions.push({ tipe: { contains: kw, mode: 'insensitive' as const } })
      orConditions.push({ brand: { contains: kw, mode: 'insensitive' as const } })
    }
    const orProducts = await db.product.findMany({
      where: { isActive: true, OR: orConditions as any },
      include: { category: true },
      take: limit,
      orderBy: { soldCount: 'desc' },
    })
    return orProducts
  }

  return []
}

/**
 * Generate AI reply for a chat message.
 */
export async function generateReply(userMessage: string, ctx: ChatContext): Promise<string> {
  try {
    // First, check if user is asking about a product (heuristic)
    const lowered = userMessage.toLowerCase()
    let contextProducts = ''
    // Broaden matching: also match spec, tipe, brand, fitur, detail, garansi
    if (lowered.match(/harga|produk|jual|beli|stok|ketersediaan|spec|spesifikasi|tipe|brand|fitur|detail|garansi|info|cari|rekomendasi|mau/)) {
      // Try to extract keywords — preserve model numbers (huruf kapital + angka + hyphen)
      const keywords = userMessage
        .replace(/harga|produk|jual|beli|stok|berapa|info|mau|cari|gimana|bagaimana|apakah|ada|tinggi|murah|mahal|spec|spesifikasi|tipe|brand|fitur|detail|garansi|rekomendasi|tolong|bisa|yang|ini|itu|dengan|untuk|dari|dan|atau|keterangan|tentang|sebutkan|kirim|tunjukkan|berikan|jelaskan|minta|bantu/gi, '')
        .replace(/[^\w\s-]/g, ' ')
        .trim()
        .split(/\s+/)
        .filter(w => w.length > 2)
        .slice(0, 4)
        .join(' ')

      if (keywords) {
        const products = await searchProductsForChat(keywords, 3)
        if (products.length > 0) {
          contextProducts = '\n\nPRODUK YANG RELEVAN DITEMUKAN DI DATABASE (gunakan data ini untuk jawab customer):\n' +
            products.map(p => {
              const priceNum = Number(p.price)
              const coretNum = p.originalPrice != null ? Number(p.originalPrice) : 0
              const priceText = priceNum === 0 ? 'Call for Price' : `Rp ${priceNum.toLocaleString('id-ID')}`
              const discText = coretNum && coretNum > priceNum ? ` (coret: Rp ${coretNum.toLocaleString('id-ID')}, hemat ${Math.round((1 - priceNum / coretNum) * 100)}%)` : ''
              return `- Nama: ${p.name}
  Harga: ${priceText}${discText}
  Tipe: ${p.tipe || '-'}
  Brand: ${p.brand || '-'}
  Kategori: ${p.category.name}
  Stok: ${p.stock} unit
  Rating: ${p.rating}/5 (${p.reviewCount} ulasan)
  Terjual: ${p.soldCount}
  Deskripsi Singkat: ${p.shortDesc || '-'}
  Spesifikasi: ${p.spesifikasi || '-'}
  Link detail: /?view=product&slug=${p.slug}
  WhatsApp: 082122154618`
            }).join('\n---\n')
        }
      }
    }

    const systemPrompt = (await buildSystemPrompt()) + contextProducts

    ensureZaiConfig()
    const zai = await ZAI.create()
    const history = ctx.history || []
    const messages = [
      { role: 'system' as const, content: systemPrompt },
      ...history.slice(-6).map(h => ({
        role: h.role === 'user' ? 'user' as const : 'assistant' as const,
        content: h.content,
      })),
      { role: 'user' as const, content: userMessage },
    ]

    const completion = await zai.chat.completions.create({
      messages,
      temperature: 0.7,
      max_tokens: 300,
    })

    const reply = completion.choices[0]?.message?.content || ''
    return reply || 'Maaf Kak, saya tidak bisa memproses pesan ini. Silakan hubungi admin kami di WhatsApp 082122154618 ya.'
  } catch (e: any) {
    console.error('Chatbot error:', e.message)
    // Fallback: search product first, then keyword-based reply
    const fallbackReply = await generateFallbackReplyWithProducts(userMessage)
    return fallbackReply
  }
}

/**
 * Fallback reply with product search.
 */
async function generateFallbackReplyWithProducts(message: string): Promise<string> {
  const m = message.toLowerCase()
  
  // Try to search products for any product-related question
  if (m.match(/harga|produk|jual|beli|stok|spec|spesifikasi|tipe|brand|fitur|detail|garansi|info|cari/)) {
    const keywords = message
      .replace(/harga|produk|jual|beli|stok|berapa|info|mau|cari|gimana|bagaimana|apakah|ada|spec|spesifikasi|tipe|brand|fitur|detail|garansi|tolong|bisa|yang|ini|itu|dengan|untuk|dari|dan|atau|keterangan|tentang|sebutkan|kirim|tunjukkan|berikan|jelaskan|minta|bantu|rekomendasi/gi, '')
      .replace(/[^\w\s-]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(w => w.length > 2)
      .slice(0, 4)
      .join(' ')
    
    if (keywords) {
      const products = await searchProductsForChat(keywords, 3)
      if (products.length > 0) {
        const lines: string[] = ['Halo Kak... Saya menemukan produk berikut:']
        for (const p of products) {
          const priceNum = Number(p.price)
          const coretNum = p.originalPrice != null ? Number(p.originalPrice) : 0
          const priceText = priceNum === 0 ? '📞 Call for Price' : `Rp ${priceNum.toLocaleString('id-ID')}`
          const discText = coretNum && coretNum > priceNum ? ` (hemat ${Math.round((1 - priceNum / coretNum) * 100)}%)` : ''
          lines.push(`\n📦 ${p.name}`)
          lines.push(`   Harga: ${priceText}${discText}`)
          lines.push(`   Tipe: ${p.tipe || '-'} | Brand: ${p.brand || '-'}`)
          lines.push(`   Stok: ${p.stock} unit | Rating: ${p.rating}/5`)
          if (p.spesifikasi) {
            // Show first 3 lines of spec
            const specLines = p.spesifikasi.split('\n').slice(0, 3).join(', ')
            lines.push(`   Spec: ${specLines}`)
          }
          lines.push(`   Detail: https://smartglobalmandiri.com/?view=product&slug=${p.slug}`)
        }
        lines.push('\n💬 Chat WhatsApp 082122154618 untuk pemesanan!')
        return lines.join('\n')
      }
    }
  }
  
  return generateFallbackReply(message)
}

/**
 * Fallback reply if AI fails.
 */
function generateFallbackReply(message: string): string {
  const m = message.toLowerCase()
  if (m.match(/halo|hai|hi|assalam/)) {
    return 'Halo Kak... Selamat datang di PT. Smart Global Mandiri (SGM). Ada yang bisa saya bantu? Kami menyediakan berbagai produk. Cek di https://smartglobalmandiri.com ya!'
  }
  if (m.match('harga') || m.match('berapa')) {
    return 'Untuk info harga, silakan cek detail produk di website kami ya Kak: https://smartglobalmandiri.com. Atau sebutkan produk yang Kakak maksud, nanti saya bantu cek.'
  }
  if (m.match('wa') || m.match('whatsapp') || m.match('kontak')) {
    return 'Kakak bisa hubungi kami via WhatsApp di 0821-2215-4618. Tim kami siap membantu 24/7 ya!'
  }
  if (m.match('alamat') || m.match('lokasi')) {
    return 'Toko kami online Kak, bisa diakses di https://smartglobalmandiri.com. PT. Smart Global Mandiri melayani pengiriman ke seluruh Indonesia!'
  }
  if (m.match('terima kasih') || m.match('makasih')) {
    return 'Sama-sama Kak! Senang bisa membantu. Jangan ragu chat lagi ya jika ada yang ditanyakan. 🙏'
  }
  return 'Terima kasih sudah menghubungi PT. Smart Global Mandiri (SGM). Untuk info lebih detail, silakan cek website kami di https://smartglobalmandiri.com atau chat admin via WhatsApp 0821-2215-4618 ya Kak!'
}
