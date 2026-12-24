import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { ensureZaiConfig } from '@/lib/zai-config'
import ZAI from 'z-ai-web-dev-sdk'
import { extractJsonObject } from '@/lib/json-safe'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

/**
 * POST /api/ai/generate-content
 * Generate product marketing content using AI (GLM-4).
 *
 * Input: { name, category?, features?, price?, target? }
 * Output: { shortDesc, description, keywords, seoTitle, seoDescription }
 */
export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const { name, category, features, price, target } = await req.json()

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Nama produk wajib diisi' }, { status: 400 })
    }

    ensureZaiConfig()
    const zai = await ZAI.create()

    const systemPrompt = `Anda adalah copywriter profesional Indonesia spesialis copywriting marketing & SEO untuk toko online. Anda membuat deskripsi produk yang:
1. MEYAKINKAN & HOOK — pembaca langsung tertarik di kalimat pertama
2. SEO-FRIENDLY — mengandung kata kunci yang dicari customer di Google
3. STRUCTURED — ada hook, manfaat, spesifikasi, dan call-to-action
4. BAHASA INDONESIA natural, ramah, professional (tidak kaku)
5. EMOTIONAL — sentuh pain point customer, lalu kasih solusi

Anda WAJIB mengembalikan HANYA JSON valid tanpa markdown tanpa penjelasan tambahan.`

    const userPrompt = `Buatkan konten marketing untuk produk berikut:

NAMA PRODUK: ${name}
KATEGORI: ${category || 'Umum'}
FITUR/KEUNGGULAN: ${features || 'Tidak disebutkan - silakan inventaris fitur umum yang relevan'}
HARGA: ${price ? 'Rp ' + Number(price).toLocaleString('id-ID') : 'Tidak disebutkan'}
TARGET CUSTOMER: ${target || 'Umum - pembeli online Indonesia'}

Kembalikan JSON dengan struktur PERSIS seperti ini:
{
  "shortDesc": "1-2 kalimat singkat yang hook & jualan (max 150 karakter)",
  "description": "Deskripsi lengkap produk format markdown dengan: \\n\\n1. HOOK pembuka yang emosional (1 paragraf)\\n2. 'KEUNGGULAN PRODUK:' dengan 4-5 bullet points\\n3. 'FUNGSI & MANFAAT:' dengan 3-4 bullet points\\n4. 'CARA PEMESANAN:' dengan 3-4 langkah\\n5. CLOSING HOOK yang buat customer langsung chat WhatsApp (1 paragraf, ada urgency)",
  "keywords": "produk, ${name.toLowerCase()}, ${category ? category.toLowerCase() + ',' : ''} jual ${name.toLowerCase()}, beli ${name.toLowerCase()} online, ${name.toLowerCase()} murah, ${name.toLowerCase()} berkualitas, ${name.toLowerCase()} jakarta, ${name.toLowerCase()} original",
  "seoTitle": "${name} - Harga Terbaik, Kualitas Terjamin | SGM Store",
  "seoDescription": "Meta description 150-160 karakter yang SEO friendly dan mengandung kata kunci utama"
}

WAJIB:
- Gunakan EMOJI yang relevan di deskripsi (🛍️✅🚚💬 dll) untuk membuatnya menarik
- Closing HOOK harus ada urgency (contoh: 'Stok terbatas!', 'Promo hari ini!', 'Jangan sampai kehabisan!')
- Keywords dipisahkan koma, lowercase, 8-12 frasa
- Output HARUS JSON valid tanpa \`\`\`json\`\`\` wrapper`

    const completion = await zai.chat.completions.create({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.8,
      max_tokens: 1200,
    })

    let content = completion.choices[0]?.message?.content || ''

    // Clean up — remove markdown code fences if present
    content = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()

    // Extract JSON object — tahan model yang menjawab dengan prose/daftar bertanda "-"
    const generated = extractJsonObject(content)
    if (!generated) {
      return NextResponse.json({ error: 'AI return format tidak valid (bukan JSON). Coba lagi sebentar.', rawPreview: content.slice(0, 200) }, { status: 500 })
    }

    return NextResponse.json({
      ok: true,
      ...generated,
    })
  } catch (e: any) {
    console.error('AI generate content error:', e)
    return NextResponse.json({ error: 'Gagal generate: ' + e.message }, { status: 500 })
  }
}
