import type { Metadata } from 'next'

/**
 * Layout /otohub — override favicon ke logo OtoHub.
 */
export const metadata: Metadata = {
  icons: {
    icon: '/favicons/otohub.svg',
    shortcut: '/favicons/otohub.svg',
    apple: '/favicons/otohub.svg',
  },
}

export default function OtoHubLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
