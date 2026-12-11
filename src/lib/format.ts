/** Currency, date, and number formatting helpers (id-ID locale). */

export function formatIDR(n: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n)
}

export function formatNumber(n: number): string {
  if (n >= 1000) {
    return (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1).replace('.0', '') + ' rb'
  }
  return String(n)
}

export function formatDateTime(d: Date | string): string {
  const date = typeof d === 'string' ? new Date(d) : d
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function formatDate(d: Date | string): string {
  const date = typeof d === 'string' ? new Date(d) : d
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

export function timeAgo(d: Date | string): string {
  const date = typeof d === 'string' ? new Date(d) : d
  const sec = Math.floor((Date.now() - date.getTime()) / 1000)
  if (sec < 60) return 'baru saja'
  if (sec < 3600) return `${Math.floor(sec / 60)} menit lalu`
  if (sec < 86400) return `${Math.floor(sec / 3600)} jam lalu`
  if (sec < 2592000) return `${Math.floor(sec / 86400)} hari lalu`
  return formatDate(date)
}

export function discountPercent(price: number | bigint, originalPrice?: number | bigint | null): number {
  const p = Number(price)
  const o = originalPrice != null ? Number(originalPrice) : 0
  if (!o || o <= p) return 0
  return Math.round(((o - p) / o) * 100)
}

export function truncate(s: string, n: number): string {
  return s.length > n ? s.slice(0, n - 3) + '...' : s
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

export function initials(name: string): string {
  return name
    .split(' ')
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}
