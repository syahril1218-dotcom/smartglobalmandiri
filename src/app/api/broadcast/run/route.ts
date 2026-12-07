import { NextRequest, NextResponse } from 'next/server'
import { processPendingBroadcasts } from '@/lib/broadcast'

export const dynamic = 'force-dynamic'

/**
 * POST /api/broadcast/run
 * Process all pending broadcasts whose scheduledAt <= now.
 *
 * Called by:
 * 1. Vercel Cron (vercel.json) — sends Authorization: Bearer $CRON_SECRET
 * 2. External cron service (cron-job.org, EasyCron) — same auth
 * 3. Manual trigger from admin dashboard — same-origin allowed
 */
export async function POST(req: NextRequest) {
  // Auth check: Bearer token OR same-origin
  const authHeader = req.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    // Allow same-origin (admin manual trigger)
    const origin = req.headers.get('origin') || req.headers.get('referer') || ''
    const host = req.headers.get('host') || ''
    if (!origin.includes(host) && !origin.includes('localhost') && !origin.includes('space-z.ai')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }

  try {
    const result = await processPendingBroadcasts()
    return NextResponse.json(result)
  } catch (e: any) {
    console.error('Broadcast run error:', e)
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 })
  }
}

/**
 * GET - Health check endpoint (for cron monitoring services)
 */
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  return NextResponse.json({ ok: true, message: 'Broadcast runner endpoint', timestamp: new Date().toISOString() })
}
