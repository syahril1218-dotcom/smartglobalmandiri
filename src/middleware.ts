import { NextRequest, NextResponse } from 'next/server'

export function middleware(req: NextRequest) {
  const url = req.nextUrl
  const view = url.searchParams.get('view')
  const slug = url.searchParams.get('slug')

  // Redirect URL lama ke URL baru (301 permanent)
  if (view === 'product' && slug) {
    return NextResponse.redirect(new URL(`/produk/${slug}`, req.url), 301)
  }
  if (view === 'article' && slug) {
    return NextResponse.redirect(new URL(`/artikel/${slug}`, req.url), 301)
  }

  // Tambah cache header untuk halaman yang bisa di-cache
  const res = NextResponse.next()
  return res
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon|sgm-logo|robots|sitemap).*)'],
}
