import type { Metadata } from 'next'

/**
 * Layout /digital-card — override favicon ke logo Digital Card (3D futuristik).
 */
export const metadata: Metadata = {
  icons: {
    icon: '/favicons/digital-card.svg',
    shortcut: '/favicons/digital-card.svg',
    apple: '/favicons/digital-card.svg',
  },
}

export default function DigitalCardLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
