import type { Metadata } from 'next'

/**
 * Layout /ruangiklan — override favicon ke logo Ruang Iklan (R ungu gradient).
 * Req user: saat tampil di Google, tiap subpath punya logo berbeda:
 *   /            → SGM (root favicon.svg)
 *   /ruangiklan  → Ruang Iklan (R ungu)
 *   /cariruang   → CariRuang
 *   /otohub      → OtoHub
 *   /digital-card→ Digital Card (3D futuristik)
 */
export const metadata: Metadata = {
  icons: {
    icon: '/favicons/ruangiklan.svg',
    shortcut: '/favicons/ruangiklan.svg',
    apple: '/favicons/ruangiklan.svg',
  },
}

export default function RuangIklanLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
