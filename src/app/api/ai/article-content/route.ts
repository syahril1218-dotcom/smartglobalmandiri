import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import ZAI from 'z-ai-web-dev-sdk'
import { extractJsonObject } from '@/lib/json-safe'
import * as fs from 'fs'
import * as path from 'path'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

async function ensureZaiConfig() {
  const configPaths = [path.join(process.cwd(), '.z-ai-config'), '/tmp/.z-ai-config']
  for (const p of configPaths) {
    try { if (fs.existsSync(p)) return true } catch {}
  }
  const zaiConfig = process.env.ZAI_CONFIG
  if (zaiConfig) {
    try {
      fs.writeFileSync('/tmp/.z-ai-config', zaiConfig)
      try { fs.writeFileSync(path.join(process.cwd(), '.z-ai-config'), zaiConfig) } catch {}
      return true
    } catch (e) { console.error('Failed to write z-ai-config:', e) }
  }
  return false
}

const WHATSAPP_NUMBER = '082122154618'

/**
 * POST /api/ai/article-content
 * Auto-generate article content using AI.
 *
 * Body: { topic, category, keywords }
 * Returns: { title, content, excerpt, tags, seoTitle, seoDescription, imageUrl }
 */
export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const { topic, category, keywords } = body

    if (!topic || !topic.trim()) {
      return NextResponse.json({ error: 'Topik artikel wajib diisi' }, { status: 400 })
    }

    await ensureZaiConfig()
    const zai = await ZAI.create()

    // Pick random SEO locations
    const locations = ['Jakarta', 'Bekasi', 'Bandung', 'Surabaya', 'Medan', 'Semarang', 'Tangerang', 'Depok', 'Bogor', 'Yogyakarta']
    const seoLocations = locations.sort(() => Math.random() - 0.5).slice(0, 4)

    const systemPrompt = `Anda adalah content writer profesional dan SEO specialist untuk PT. Smart Global Mandiri (SGM) Indonesia.

Tugas: Buat artikel blog yang MENARIK, INFORMATIF, dan SEO-FRIENDLY.

Aturan konten:
1. TITLE: Judul menarik yang mengandung keyword utama, maksimal 70 karakter. Buat yang bikin orang penasaran klik.
2. EXCERPT: Ringkasan 1-2 kalimat yang bikin penasaran, maksimal 200 karakter.
3. CONTENT: Artikel lengkap 400-600 kata dengan struktur:
   - Paragraf pembuka yang HOOK (2-3 kalimat emosional/penasaran)
   - Sub-heading H2: "## [Sub-judul 1]"
   - 2-3 paragraf konten per sub-heading
   - Sub-heading H2: "## [Sub-judul 2]"
   - 2-3 paragraf konten
   - Sub-heading H2: "## Tips & Rekomendasi"
   - 3-4 bullet points tips
   - Sub-heading H2: "## Cara Pemesanan"
   - 3 langkah cara pesan di SGM
   - Paragraf penutup dengan CTA ke WhatsApp ${WHATSAPP_NUMBER}
   - Format: Markdown (## untuk heading, ** untuk bold, - untuk bullet)
4. TAGS: 5-8 tag dipisah koma (keyword terkait artikel)
5. SEOTITLE: Title tag untuk Google, maksimal 60 karakter
6. SEODESCRIPTION: Meta description 150-160 karakter, mengandung keyword + CTA

SEO natural:
- Sertakan keyword utama di judul, paragraf pertama, dan beberapa sub-heading
- Sertakan 2-3 nama kota secara natural di konten: ${seoLocations.join(', ')}
- Jangan keyword stuffing — gunakan sinonim dan variasi
- Buat konten yang BENAR-BENAR berguna untuk pembaca

Bahasa: Indonesia yang sopan, informatif, dan engaging.

PENTING:
- Nomor WhatsApp: ${WHATSAPP_NUMBER}
- Website: https://smartglobalmandiri.com
- Output HARUS JSON valid dengan keys: title, excerpt, content, tags, seoTitle, seoDescription`

    const userPrompt = `Buatkan artikel untuk:

Topik: ${topic}
Kategori: ${category || 'News'}
Keywords tambahan: ${keywords || 'inferensi dari topik'}

Tulis artikel yang MENARIK, INFORMATIF, dan SEO-FRIENDRY. Buat pembaca penasaran dan mau beli produk SGM. Sertakan CTA ke WhatsApp ${WHATSAPP_NUMBER} di penutup.`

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
            max_tokens: 2000,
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
      // Fallback: artikel template tanpa AI — juga dipakai bila output AI tidak bisa di-parse sebagai JSON
      const fallbackLocations = seoLocations.slice(0, 3)
      return {
        ok: true,
        title: `${topic} - Panduan Lengkap & Tips Terbaik | SGM`,
        excerpt: `${topic} - Pelajari seluk-beluk, tips, dan rekomendasi terbaik dari PT. Smart Global Mandiri. Baca selengkapnya!`,
        content: `## Apa Itu ${topic}?

${topic} adalah topik penting yang perlu Anda ketahui. Di artikel ini, kita akan bahas tuntas mulai dari pengertian, manfaat, hingga tips memilih yang terbaik.

## Mengapa ${topic} Penting?

${topic} memainkan peran krusial dalam kebutuhan sehari-hari. Baik untuk rumah, kantor, maupun bisnis, pemahaman yang baik tentang ${topic} akan membantu Anda mengambil keputusan yang tepat.

Di kota-kota besar seperti ${fallbackLocations[0]} dan ${fallbackLocations[1]}, kebutuhan akan ${topic} terus meningkat seiring perkembangan teknologi dan gaya hidup masyarakat.

## Tips & Rekomendasi

- Pilih produk/jasa yang sesuai dengan kebutuhan dan budget Anda
- Perhatikan kualitas dan garansi yang ditawarkan
- Bandingkan beberapa pilihan sebelum memutuskan
- Pastikan after-sales service tersedia

## Cara Pemesanan

1. Kunjungi website kami di https://smartglobalmandiri.com untuk melihat katalog lengkap
2. Pilih produk yang Anda butuhkan, lalu klik untuk melihat detail
3. Chat WhatsApp ${WHATSAPP_NUMBER} untuk konsultasi gratis dan pemesanan

## Penutup

Demikian panduan lengkap tentang ${topic}. Semoga artikel ini bermanfaat! Untuk konsultasi lebih lanjut atau pemesanan produk, jangan ragu hubungi kami via WhatsApp ${WHATSAPP_NUMBER}. Tim SGM siap membantu Anda 24/7!

PT. Smart Global Mandiri - Solusi Lengkap Kebutuhan Anda di ${fallbackLocations[2]} dan se-Indonesia.`,
        tags: `${topic}, tips, panduan, sgm, smart global mandiri, ${fallbackLocations[0]}, ${category || 'news'}`,
        seoTitle: `${topic} - Panduan Lengkap & Tips | SGM`,
        seoDescription: `${topic} - Pelajari tips, rekomendasi, dan cara pemesanan di SGM. Hubungi WhatsApp ${WHATSAPP_NUMBER} untuk konsultasi gratis. Kirim se-Indonesia!`,
        _fallback: true,
        _error: lastError?.message,
      }
    }
    if (!completion) return NextResponse.json(buildFallback())

    const rawContent = completion.choices[0]?.message?.content || ''

    // Model kadang menjawab di luar JSON (mis. daftar bertanda "-") → ekstrak {...};
    // bila tetap gagal, pakai artikel template supaya tombol AI tidak pernah gagal keras.
    let parsed: Record<string, any> | null = null
    try { parsed = JSON.parse(rawContent) } catch { parsed = extractJsonObject(rawContent) }
    if (!parsed || typeof parsed !== 'object') {
      console.error('AI article parse error (raw):', rawContent.slice(0, 200))
      const fb = buildFallback()
      fb._error = 'Output AI bukan JSON valid — dipakai artikel template'
      return NextResponse.json(fb)
    }

    const result = {
      title: parsed.title || `${topic} - Panduan Lengkap | SGM`,
      excerpt: parsed.excerpt || '',
      content: parsed.content || '',
      tags: parsed.tags || '',
      seoTitle: parsed.seoTitle || parsed.title || '',
      seoDescription: parsed.seoDescription || parsed.excerpt || '',
    }

    return NextResponse.json({ ok: true, ...result })
  } catch (e: any) {
    console.error('AI article content error:', e)
    return NextResponse.json({
      error: 'Gagal generate artikel AI: ' + e.message,
    }, { status: 500 })
  }
}
