import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { runAutoInspect, type JobTrigger } from '@/lib/seo-auto-inspect'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

/**
 * /api/seo/auto-inspect — job auto-inspeksi HARIAN semua website (lihat lib/seo-auto-inspect.ts).
 *
 * Dipanggil oleh:
 * 1. Vercel Cron (vercel.json: "0 20 * * *" UTC = 03.00–03.59 WIB) → GET, user-agent
 *    "vercel-cron/1.0" + header x-vercel-cron-schedule. Tiap malam: landing semua website + URL
 *    yg berubah; sesuai interval: submit ulang SEMUA URL. Selalu jalan (tidak ada "skip interval").
 * 2. Tombol "Inspeksi Sekarang" (admin, cookie session) → POST { interval? }: submit PENUH.
 *
 * Riwayat eksekusi: GET /api/seo/auto-inspect/status (dibaca dashboard admin).
 *
 * Auth — HARUS tetap melayani cron bila CRON_SECRET belum diset:
 * domain produksi dilayani project Vercel lain yg tidak memasang CRON_SECRET → kalau bearer
 * wajib, cron ditolak 401 tiap malam (bug lama: inspeksi otomatis tidak pernah jalan).
 * Urutan: (a) bearer benar bila secret diset — dgn UA/header cron Vercel → tercatat sbg "cron";
 * (b) UA/header cron Vercel HANYA diterima bila secret TIDAK diset (Vercel Cron otomatis
 * memakai CRON_SECRET utk header Authorization; kalau secret diset, request cron tanpa bearer
 * pasti bukan cron → jangan bisa dipalsukan lewat User-Agent); (c) session admin;
 * (d) same-origin manual bila secret diset; (e) secret TIDAK diset → jalankan tapi ditandai
 * "open" + warning di dashboard.
 */

function classify(req: NextRequest): { trigger: JobTrigger | 'rejected' } {
  const secret = process.env.CRON_SECRET
  const auth = req.headers.get('authorization')
  const ua = (req.headers.get('user-agent') || '').toLowerCase()
  const cronSchedule = req.headers.get('x-vercel-cron-schedule')
  const looksLikeCron = ua.includes('vercel-cron') || !!cronSchedule
  if (secret && auth === `Bearer ${secret}`) return { trigger: looksLikeCron ? 'cron' : 'bearer' }
  if (!secret && looksLikeCron) return { trigger: 'cron' }
  if (getSession(req.headers.get('cookie'))) return { trigger: 'manual' }
  if (secret) {
    const origin = req.headers.get('origin') || req.headers.get('referer') || ''
    const host = req.headers.get('host') || ''
    const sameOrigin = origin.includes(host) || origin.includes('localhost')
    return { trigger: sameOrigin ? 'manual' : 'rejected' }
  }
  console.warn('CRON_SECRET not set — auto-inspect dijalankan tanpa auth (set CRON_SECRET di Vercel)')
  return { trigger: 'open' }
}

async function handle(req: NextRequest) {
  const { trigger } = classify(req)
  if (trigger === 'rejected') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  let interval: string | undefined
  if (trigger === 'manual') {
    const body: { interval?: unknown } = await req.json().catch(() => ({}))
    if (typeof body?.interval === 'string') interval = body.interval
  }
  const res = await runAutoInspect({
    trigger,
    ua: req.headers.get('user-agent'),
    schedule: req.headers.get('x-vercel-cron-schedule'),
    interval,
  })
  return NextResponse.json(res.body, { status: res.status })
}

export async function GET(req: NextRequest) {
  return handle(req)
}

export async function POST(req: NextRequest) {
  return handle(req)
}
