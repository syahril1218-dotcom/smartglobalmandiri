import type { Metadata } from 'next'

/**
 * Layout /cariruang — override favicon ke logo CariRuang.
 */
export const metadata: Metadata = {
  icons: {
    icon: '/favicons/cariruang.svg',
    shortcut: '/favicons/cariruang.svg',
    apple: '/favicons/cariruang.svg',
  },
}

export default function CariRuangLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
