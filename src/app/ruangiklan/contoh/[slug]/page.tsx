import { permanentRedirect } from 'next/navigation'

// Contoh (dummy) produk sudah dimigrasi ke IklanProduk (editable seperti Iklan Seller
// — form lengkap Data/SEO/Marketplace/Premium/Status di tab Iklan Seller + inline
// di Galeri Showcase). /ruangiklan/contoh/[slug] → permanent redirect (308) ke
// /ruangiklan/[slug] supaya SEO terjaga (Google re-index ke URL baru).
export const revalidate = 3600

export default async function ContohRedirectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  permanentRedirect(`/ruangiklan/${slug}`)
}
