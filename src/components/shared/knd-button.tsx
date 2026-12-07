/**
 * KndButton — CTA "Kartu Nama Digital" di halaman & kartu produk semua segmen.
 *
 * - Iklan (ruang iklan detail/promo/kartu): pass href={`/knd/${slug}`} → buka KND
 *   penjual (data dari CP IklanProduk, tier Basic/Medium/Premium/VIP per isFeatured+isPremium).
 * - Produk SGM: pass href={`/knd/${slug}`} → buka KND produk (data dari CP Product).
 *   Tanpa href → default "/digital-card" (landing marketing).
 */
import { Contact } from 'lucide-react'

export function KndButton({
  size = 'md',
  variant = 'gradient',
  className = '',
  href = '/digital-card',
  label = 'Kartu Nama Digital',
  title = 'Buat Kartu Nama Digital profesional & gratis untuk bisnis Anda',
}: {
  size?: 'sm' | 'md'
  variant?: 'gradient' | 'outline'
  className?: string
  href?: string
  label?: string
  title?: string
}) {
  const pad = size === 'sm' ? 'text-xs px-2.5 py-1.5 gap-1' : 'text-sm px-4 py-2.5 gap-2'
  const ic = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'
  const styles =
    variant === 'gradient'
      ? 'bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-700 hover:to-fuchsia-700 text-white hover:shadow-lg'
      : 'bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200'
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center font-bold rounded-lg transition-all ${pad} ${styles} ${className}`}
      title={title}
    >
      <Contact className={ic} />
      {label}
    </a>
  )
}
