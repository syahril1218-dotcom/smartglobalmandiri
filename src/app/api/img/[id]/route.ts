import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'
export const maxDuration = 10

/**
 * GET /api/img/[id]
 * Sajikan gambar dari ImageAsset sebagai HTTP URL stabil dengan content-type benar
 * dan cache immutable (1 tahun). Googlebot bisa fetch URL ini → masuk Google Images & GSC.
 * (Berbeda dari data:base64 yang TIDAK bisa di-crawl Google.)
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const asset = await db.imageAsset.findUnique({
    where: { id },
    select: { data: true, mime: true },
  })
  if (!asset || !asset.data) {
    return new NextResponse('Not found', { status: 404 })
  }
  return new NextResponse(asset.data as unknown as BodyInit, {
    status: 200,
    headers: {
      'Content-Type': asset.mime || 'image/jpeg',
      'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
