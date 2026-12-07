import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

// GET /api/manifest/[slug] — return PWA manifest per card
// Chrome Android butuh manifest via HTTP URL (bukan blob URL) untuk tampilkan "Install app"
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const card = await db.digitalCard.findUnique({
    where: { slug },
    select: { name: true, position: true },
  })

  if (!card) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const manifest = {
    name: `${card.name} - Kartu Nama Digital`,
    short_name: card.name.split(' ')[0],
    description: `Kartu Nama Digital ${card.name} - ${card.position}`,
    start_url: `/${slug}`,
    scope: `/${slug}`,
    display: 'standalone',
    background_color: '#0f172a',
    theme_color: '#06b6d4',
    orientation: 'portrait',
    icons: [
      { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
      { src: '/favicon.svg', sizes: '192x192', type: 'image/svg+xml', purpose: 'maskable' },
      { src: '/favicon.svg', sizes: '512x512', type: 'image/svg+xml', purpose: 'maskable' },
    ],
  }

  return NextResponse.json(manifest, {
    headers: {
      'Content-Type': 'application/manifest+json',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
