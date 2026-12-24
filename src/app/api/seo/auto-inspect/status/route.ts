import { NextResponse } from 'next/server'
import { getJobStatus } from '@/lib/seo-auto-inspect'

export const dynamic = 'force-dynamic'

/**
 * GET /api/seo/auto-inspect/status — ringkasan jadwal + riwayat eksekusi job auto-inspeksi
 * (dibaca dashboard admin "Auto-Inspeksi Search Engine"). Read-only, tanpa rahasia:
 * hanya waktu eksekusi, sumber (cron/manual), jumlah URL per website, dan hasil per mesin.
 */
export async function GET() {
  try {
    return NextResponse.json({ ok: true, ...(await getJobStatus()) }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || 'Gagal membaca status' }, { status: 500 })
  }
}
