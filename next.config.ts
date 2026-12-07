import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: undefined,
  typescript: {
    ignoreBuildErrors: false,
  },
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'www.serbaneka.biz.id' },
      { protocol: 'https', hostname: 'placehold.co' },
      { protocol: 'https', hostname: 'serbaneka.biz.id' },
      { protocol: 'https', hostname: 'tmpfiles.org' },
      { protocol: 'https', hostname: 'files.catbox.moe' },
      { protocol: 'https', hostname: '0x0.st' },
    ],
  },
  experimental: {
    optimizePackageImports: ['lucide-react', '@radix-ui/react-icons'],
  },
  async redirects() {
    return [
      // 301 redirect domain lama (sgm-store.vercel.app) → smartglobalmandiri.com.
      // Preserve SEO authority + hindari duplicate content.
      // AKTIF: smartglobalmandiri.com sudah live (cert provisioned, curl HTTP/2 200, app served).
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'sgm-store.vercel.app' }],
        destination: 'https://smartglobalmandiri.com/:path*',
        permanent: true,
      },
      // Canonicalize www → apex (non-www)
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.smartglobalmandiri.com' }],
        destination: 'https://smartglobalmandiri.com/:path*',
        permanent: true,
      },
      // Redirect URL lama ke URL baru (301 permanent) — fix duplicate content
      {
        source: '/redirect',
        destination: '/',
        permanent: true,
      },
    ]
  },
};

export default nextConfig;
