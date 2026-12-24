import { db } from '@/lib/db'
import type { Metadata } from 'next'
import { ArticleImage } from './article-image'
import { waArtikelText } from '@/lib/wa-message'
import { bumpViewCountSafe } from '@/lib/view-count'
import { MAX_VISIBLE_KEYWORDS, MAX_TITLE, MAX_DESC, clipWords } from '@/lib/seo-text'

// Suffix template judul di src/app/layout.tsx ("%s | PT. Smart Global Mandiri").
const BRAND_SUFFIX = ' | PT. Smart Global Mandiri'

// force-dynamic: render saat request (hindari query DB saat build — DATABASE_URL belum tentu ada di build env)
export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const article = await db.article.findUnique({ where: { slug } })

  if (!article) {
    return { title: 'Artikel Tidak Ditemukan', robots: { index: false, follow: false } }
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'
  const articleUrl = `${siteUrl}/artikel/${article.slug}`
  // Judul <title> maks 60 char tanpa kata terputus. Suffix merek layout ("| PT. Smart Global
  // Mandiri", 26 char) hanya dipakai bila judul + suffix muat; jika tidak → judul saja (absolute).
  const rawTitle = article.seoTitle || article.title
  const fitsWithBrand = clipWords(rawTitle, MAX_TITLE - BRAND_SUFFIX.length) === rawTitle
  const pageTitle = fitsWithBrand ? rawTitle : { absolute: clipWords(rawTitle, MAX_TITLE) }
  const pageDescription = clipWords(article.seoDescription || article.excerpt || '', MAX_DESC)

  return {
    title: pageTitle,
    description: pageDescription,
    keywords: article.tags?.split(',').map(t => t.trim()) || [],
    alternates: { canonical: articleUrl },
    openGraph: {
      title: article.seoTitle || article.title,
      description: article.seoDescription || article.excerpt || '',
      url: articleUrl,
      siteName: 'PT. Smart Global Mandiri (SGM)',
      images: article.imageUrl ? [{ url: article.imageUrl, alt: article.title }] : [],
      type: 'article',
      locale: 'id_ID',
    },
    twitter: {
      card: 'summary_large_image',
      title: article.seoTitle || article.title,
      description: article.seoDescription || article.excerpt || '',
      images: article.imageUrl ? [article.imageUrl] : [],
    },
    robots: { index: article.isPublished, follow: true },
  }
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const article = await db.article.findUnique({ where: { slug } })

  if (!article) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Artikel Tidak Ditemukan</h1>
          <a href="/" className="text-blue-600 hover:underline">← Kembali ke Beranda</a>
        </div>
      </div>
    )
  }

  // Increment view count — tanpa mengubah updatedAt (lastmod sitemap)
  bumpViewCountSafe('Article', article.id)

  // Related articles — internal linking untuk SEO (topical authority + distribusi PageRank)
  const related = await db.article.findMany({
    where: { category: article.category, isPublished: true, slug: { not: article.slug } },
    take: 4,
    orderBy: { publishedAt: 'desc' },
    select: { slug: true, title: true, excerpt: true, imageUrl: true, publishedAt: true },
  })

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'
  const articleUrl = `${siteUrl}/artikel/${article.slug}`
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.seoTitle || article.title,
    description: article.seoDescription || article.excerpt || '',
    image: article.imageUrl ? [article.imageUrl] : undefined,
    datePublished: article.publishedAt.toISOString(),
    dateModified: article.updatedAt.toISOString(),
    author: { '@type': 'Organization', name: 'PT. Smart Global Mandiri' },
    publisher: { '@type': 'Organization', name: 'PT. Smart Global Mandiri' },
    mainEntityOfPage: { '@type': 'WebPage', '@id': articleUrl },
  }
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Artikel', item: `${siteUrl}/artikel` },
      { '@type': 'ListItem', position: 3, name: article.seoTitle || article.title, item: articleUrl },
    ],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

      <div className="min-h-screen bg-gray-50">
        <header className="bg-gradient-to-r from-cyan-600 via-blue-600 to-purple-600 text-white shadow-md sticky top-0 z-30">
          <div className="container mx-auto px-4 py-3 flex items-center justify-between">
            <a href="/" className="flex items-center gap-2">
              <div className="h-8 w-8 bg-white rounded-lg flex items-center justify-center text-blue-600 font-bold">S</div>
              <div className="hidden sm:block">
                <div className="font-bold text-sm">SGM Store</div>
                <div className="text-[9px] opacity-90">PT. Smart Global Mandiri</div>
              </div>
            </a>
            <a href="/" className="text-xs bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-full transition-colors">← Beranda</a>
          </div>
        </header>

        <div className="container mx-auto px-4 py-6 max-w-3xl">
          <article className="bg-white rounded-xl shadow-lg overflow-hidden">
            {article.imageUrl && (
              <ArticleImage src={article.imageUrl} alt={article.title} />
            )}
            <div className="p-4 sm:p-8">
              <span className="inline-block text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded mb-2">{article.category}</span>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">{article.title}</h1>
              <div className="flex items-center gap-3 text-xs text-gray-500 mb-6 pb-4 border-b">
                <span>{new Date(article.publishedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                <span>·</span>
                <span>{article.viewCount || 0} views</span>
                {article.tags && <><span>·</span><span>{article.tags}</span></>}
              </div>

              <div className="prose prose-sm max-w-none text-gray-700 leading-relaxed">
                {article.content.split('\n').map((line, i) => {
                  if (line.startsWith('### ')) return <h3 key={i} className="text-sm font-bold text-gray-800 mt-3 mb-1">{line.replace('### ', '')}</h3>
                  if (line.startsWith('## ')) return <h2 key={i} className="text-base font-bold text-gray-900 mt-4 mb-2">{line.replace('## ', '')}</h2>
                  if (line.startsWith('- ')) return <p key={i} className="ml-4 text-sm">• {line.replace('- ', '')}</p>
                  if (line.includes('**')) {
                    const parts = line.split('**')
                    return <p key={i} className="text-sm mb-2">{parts.map((part, j) => j % 2 === 1 ? <strong key={j}>{part}</strong> : part)}</p>
                  }
                  if (line.trim() === '') return <div key={i} className="h-2" />
                  return <p key={i} className="text-sm mb-2">{line}</p>
                })}
              </div>

              <div className="mt-8 p-4 bg-green-50 border border-green-200 rounded-lg text-center">
                <p className="text-sm text-gray-700 mb-2">Tertarik dengan produk kami? Chat sekarang!</p>
                <a href={`https://wa.me/6282122154618?text=${encodeURIComponent(waArtikelText(article.title, article.slug))}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white font-bold px-6 py-2.5 rounded-full text-sm transition-colors">
                  💬 Chat WhatsApp 082122154618
                </a>
              </div>
            </div>
            {article.seoKeywordsVisible && article.seoKeywordsList && (
              <div className="border-t p-4 sm:p-6 bg-gray-50">
                <h2 className="font-bold text-base text-gray-900 mb-3">Keywords Terkait</h2>
                <div className="flex flex-wrap gap-1.5">
                  {/* Maks 24 keyword: daftar 5000 keyword = keyword stuffing menurut Google */}
                  {article.seoKeywordsList.split(',').map(k => k.trim()).filter(Boolean).slice(0, MAX_VISIBLE_KEYWORDS).map((kw, i) => (
                    <span key={i} className="text-[11px] text-gray-600 bg-white border border-gray-200 px-2 py-0.5 rounded">{kw}</span>
                  ))}
                </div>
              </div>
            )}
          </article>

          {related.length > 0 && (
            <section className="mt-6">
              <h2 className="text-lg font-bold text-gray-900 mb-3">Artikel Terkait</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {related.map(r => (
                  <a key={r.slug} href={`/artikel/${r.slug}`} className="group flex gap-3 bg-white rounded-lg border border-gray-200 p-3 hover:shadow-md transition-all">
                    {r.imageUrl && <img src={r.imageUrl} alt={r.title} className="h-16 w-16 object-cover rounded flex-shrink-0" loading="lazy" />}
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-gray-900 group-hover:text-blue-600 line-clamp-2">{r.title}</h3>
                      <p className="text-xs text-gray-500 mt-1 line-clamp-2">{r.excerpt || ''}</p>
                    </div>
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </>
  )
}
