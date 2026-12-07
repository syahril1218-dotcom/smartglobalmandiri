import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

/**
 * Redirect URL lama (?view=product&slug=xxx) ke URL baru (/produk/xxx)
 * Ini penting untuk SEO — hilangkan duplicate content
 */
export async function GET(req: NextRequest) {
  const url = new URL(req.url)
  const slug = url.searchParams.get('slug')
  const view = url.searchParams.get('view')

  if (view === 'product' && slug) {
    return NextResponse.redirect(new URL(`/produk/${slug}`, req.url), 301)
  }

  if (view === 'article' && slug) {
    return NextResponse.redirect(new URL(`/artikel/${slug}`, req.url), 301)
  }

  return NextResponse.redirect(new URL('/', req.url), 301)
}
