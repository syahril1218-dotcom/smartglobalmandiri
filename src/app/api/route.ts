import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET() {
  const [productCount, categoryCount] = await Promise.all([
    db.product.count(),
    db.category.count(),
  ])
  return NextResponse.json({
    status: 'ok',
    service: 'PT. Smart Global Mandiri (SGM) API',
    productCount,
    categoryCount,
    timestamp: new Date().toISOString(),
  })
}
