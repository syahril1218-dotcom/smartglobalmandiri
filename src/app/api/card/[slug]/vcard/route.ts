import { db } from '@/lib/db'
import { NextRequest } from 'next/server'

export const dynamic = 'force-dynamic'

/** Escape karakter yang bisa break vCard (koma, titik koma, backslash, newline). */
function escape(s: string): string {
  return (s || '').replace(/[,;\\]/g, '\\$&').replace(/\n/g, '\\n')
}

/**
 * GET /api/card/[slug]/vcard
 *
 * Menyajikan file vCard (.vcf) untuk kartu nama digital.
 *
 * Header penting:
 *   Content-Type: text/vcard; charset=utf-8   -> OS mengenali sebagai kontak
 *   Content-Disposition: inline               -> BUKAN attachment, jadi OS
 *      langsung membuka aplikasi Kontak (iOS "Add to Contacts" sheet,
 *      Android Contacts app) alih-alih menyimpan ke folder Downloads.
 *
 * Dipakai oleh:
 *   - tombol "Simpan Kontak" (fallback navigasi) di /card/[slug]
 *   - link "Buka file .vcf (aplikasi Kontak)" di save modal
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const card = await db.digitalCard.findUnique({ where: { slug } })

  if (!card || !card.isActive) {
    return new Response('Kartu tidak ditemukan', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'
  const cardUrl = `${siteUrl}/card/${card.slug}`

  // vCard 3.0, line ending CRLF (\r\n) sesuai RFC 6350 supaya stabil
  // dikenali aplikasi Kontak Android & iOS maupun scanner QR kamera HP.
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${escape(card.name)};;;;`,
    `FN:${escape(card.name)}`,
    `ORG:${escape(card.companyName || 'PT. Smart Global Mandiri')}`,
    `TITLE:${escape(card.position)}`,
    `TEL;TYPE=CELL,VOICE:${card.whatsapp}`,
    card.email ? `EMAIL;TYPE=INTERNET:${escape(card.email)}` : '',
    `URL;type=Website:${escape(card.website || siteUrl)}`,
    `URL;type=Kartu Digital:${escape(cardUrl)}`,
    card.address ? `ADR;TYPE=WORK:;;${escape(card.address)};;;;` : '',
    `NOTE:Kartu Nama Digital - ${escape(cardUrl)}`,
    'END:VCARD',
  ].filter(Boolean)

  const vcard = lines.join('\r\n') + '\r\n'
  const fileName = `${card.name.replace(/\s+/g, '-').toLowerCase()}.vcf`

  return new Response(vcard, {
    headers: {
      'Content-Type': 'text/vcard; charset=utf-8',
      'Content-Disposition': `inline; filename="${fileName}"`,
      'Cache-Control': 'public, max-age=300',
    },
  })
}
