import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { submitToIndexNow, googleSitemapResult } from '@/lib/seo-indexnow'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

// Interval (harian / mingguan / bulanan) → jumlah hari. Dipakai cron untuk menentukan
// apakah saatnya inspeksi lagi (skip bila terakhir masih terlalu baru).
const INTERVAL_DAYS: Record<string, number> = {
  '1day': 1,
  '1week': 7,
  '2weeks': 14,
  '1month': 30,
  '3months': 90,
}

/**
 * POST /api/seo/auto-inspect
 * Submit sitemap + homepage ke IndexNow (Bing/Yandex/Naver) untuk minta crawl ulang.
 *
 * Dipanggil oleh:
 * 1. Vercel Cron (vercel.json, harian 03:00) — Authorization: Bearer $CRON_SECRET.
 *    Cron MEMERIKSA interval tersimpan (harian/mingguan/bulanan) + tanggal inspeksi
 *    terakhir: jika belum waktunya → skip (return skipped:true). Cron jalan tiap hari,
 *    tapi eksekusi nyata hanya saat interval terpenuhi.
 * 2. Tombol "Inspeksi Sekarang" (admin) — session cookie. Selalu jalan; menyimpan
 *    interval pilihan admin + update tanggal inspeksi terakhir.
 *
 * Body (manual): { interval?: '1day'|'1week'|'2weeks'|'1month'|'3months' }
 */
export async function POST(req: NextRequest) {
  return runInspect(req)
}

/**
 * GET — dipanggil oleh Vercel Cron (vercel.json, 03:00 harian).
 * FIX BUG: Vercel Cron mengirim request GET, tapi route ini sebelumnya hanya
 * export POST → cron kena 405 Method Not Allowed setiap malam → inspeksi
 * otomatis tidak pernah berjalan (harus manual). GET sekarang menjalankan
 * logika yang sama (auth bearer CRON_SECRET tetap dicek di dalam runInspect).
 */
export async function GET(req: NextRequest) {
  return runInspect(req)
}

/**
 * Core: auth → gate interval → submit IndexNow → simpan tanggal inspeksi.
 * Dipakai bersama oleh POST (admin, bisa bawa body interval) dan GET (cron,
 * tanpa body). Request GET dari cron tidak punya body — req.json() fallback
 * ke {} via .catch.
 */
async function runInspect(req: NextRequest) {
  // Auth: cron bearer, session admin, atau same-origin (manual tanpa cookie edge case)
  const authHeader = req.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET
  const session = getSession(req.headers.get('cookie'))
  const isCron = !!(cronSecret && authHeader === `Bearer ${cronSecret}`)
  const isManual = !!session

  // FAIL-OPEN utk cron bila CRON_SECRET tidak diset (sama seperti /api/broadcast/run):
  // domain produksi dilayani project Vercel lain yang TIDAK memasang CRON_SECRET →
  // cron-nya mengirim request TANPA Authorization → lama ditolak 401 tiap malam →
  // inspeksi otomatis tidak pernah berjalan. Jika secret TIDAK diset, cron lolos
  // (cron hanya bisa dipicu platform; biaya abuse = 1x ping IndexNow per hari —
  // self-rate-limited oleh interval-gate DB). Jika secret DISet, wajib bearer.
  if (!isCron && !isManual) {
    if (!cronSecret) {
      // CRON_SECRET tidak dikonfigurasi → mode fail-open (cron tetap jalan).
      console.warn('CRON_SECRET not set — allowing unauthenticated auto-inspect (cron mode)')
    } else {
      const origin = req.headers.get('origin') || req.headers.get('referer') || ''
      const host = req.headers.get('host') || ''
      const sameOrigin = origin.includes(host) || origin.includes('localhost')
      if (!sameOrigin) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
    }
  }

  try {
    const body = await req.json().catch(() => ({}))
    const manualInterval = typeof body.interval === 'string' ? body.interval : undefined

    // Baca interval tersimpan (DB)
    const savedRow = await db.setting.findUnique({ where: { key: 'seo_inspection_interval' } })
    const savedInterval = savedRow?.value || '1week'
    const interval =
      manualInterval && INTERVAL_DAYS[manualInterval]
        ? manualInterval
        : savedInterval && INTERVAL_DAYS[savedInterval]
          ? savedInterval
          : '1week'

    // Manual: simpan interval pilihan admin
    if (isManual && manualInterval) {
      await db.setting.upsert({
        where: { key: 'seo_inspection_interval' },
        update: { value: interval },
        create: { key: 'seo_inspection_interval', value: interval },
      })
    }

    // Cron: gate by interval + tanggal inspeksi terakhir (skip bila belum waktunya)
    if (!isManual) {
      const lastRow = await db.setting.findUnique({ where: { key: 'seo_last_inspection' } })
      const lastTs = lastRow?.value ? new Date(lastRow.value).getTime() : 0
      const days = INTERVAL_DAYS[interval]
      const elapsedDays = (Date.now() - lastTs) / 86_400_000
      if (lastTs > 0 && elapsedDays < days - 0.01) {
        return NextResponse.json({
          ok: true,
          skipped: true,
          interval,
          message: `Skip — interval ${interval} belum terpenuhi. Terakhir: ${new Date(lastTs).toISOString().split('T')[0]} (${elapsedDays.toFixed(1)} hari lalu).`,
          nextInspection: getNextInspectionDate(interval, lastTs),
        })
      }
    }

    // Submit ke IndexNow (Bing/Yandex/Naver) — endpoint agregator + per-engine
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'
    const sitemapUrl = `${siteUrl}/sitemap.xml`
    const results = await submitToIndexNow([siteUrl, sitemapUrl], siteUrl)

    // Google: tidak ada ping langsung sejak 2023 — discovery via robots.txt Sitemap
    results.push(googleSitemapResult())

    const successCount = results.filter((r) => r.ok).length

    // Simpan tanggal inspeksi terakhir
    await db.setting
      .upsert({
        where: { key: 'seo_last_inspection' },
        update: { value: new Date().toISOString() },
        create: { key: 'seo_last_inspection', value: new Date().toISOString() },
      })
      .catch(() => null)

    return NextResponse.json({
      ok: successCount > 0,
      pinged: successCount,
      total: results.length,
      results,
      sitemapUrl,
      interval,
      manual: isManual,
      message:
        successCount > 0
          ? `✅ ${successCount} search engine berhasil di-submit. Bing/Yandex crawl ulang dalam 8-24 jam. Google via sitemap (1-7 hari).`
          : '❌ Gagal submit. Pastikan file /sgm-seo-key.txt dapat diakses publik.',
      nextInspection: getNextInspectionDate(interval, Date.now()),
    })
  } catch (e: any) {
    console.error('SEO inspect error:', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

function getNextInspectionDate(interval: string, fromTs: number): string {
  const days = INTERVAL_DAYS[interval] || 7
  const d = new Date(fromTs)
  d.setDate(d.getDate() + days)
  return d.toISOString().split('T')[0]
}
