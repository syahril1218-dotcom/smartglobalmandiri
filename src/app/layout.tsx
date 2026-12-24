import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

// Hardcoded values (dari DB settings) — avoids DB calls in layout (fixes no-store cache)
const googleVerification = 'Pzc5xdy49R7bFG1Qo1N_0H380SkqDpBDKbbJttFiyXM'
const googleAnalyticsId = ''
const facebookPixelId = ''

export const metadata: Metadata = {
  title: {
    default: "PT. Smart Global Mandiri - Solusi Lengkap Kebutuhan Anda",
    template: "%s | PT. Smart Global Mandiri",
  },
  description: "SGM Store — PT Smart Global Mandiri: Telepon, PBX, CCTV, Smart Home, Smart Door Lock, Nursecall, Intercom, Elevator, herbal, skincare, property & fashion. Harga terbaik, kirim se-Indonesia.",
  keywords: [
    "smart global mandiri", "sgm", "telepon", "PBX", "iPECS Ericsson", "PABX Sangoma",
    "CCTV", "smarthome", "smart door lock", "nursecall", "intercom", "video intercom",
    "elevator", "eskalator", "audio video apartment", "herbal", "skincare",
    "property", "fashion", "ina cookies", "rendang",
    "jual online", "toko online indonesia", "beli online",
  ],
  authors: [{ name: "PT. Smart Global Mandiri" }],
  creator: "PT. Smart Global Mandiri",
  publisher: "PT. Smart Global Mandiri",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://smartglobalmandiri.com"),
  // JANGAN pasang `alternates.canonical` di sini. Metadata layout menular ke SEMUA halaman di
  // bawahnya: dulu `canonical: "/"` di layout membuat setiap halaman tanpa canonical sendiri
  // (/ruangiklan/pasang-iklan, /promo-knd, /free-knd-trial, …) mengaku sebagai salinan beranda
  // (cek live 24 Des 2026) → Google tidak menayangkannya. Canonical beranda dipasang di src/app/page.tsx.
  openGraph: {
    title: "PT. Smart Global Mandiri - Solusi Lengkap Kebutuhan Anda",
    description: "SGM Store — PT Smart Global Mandiri: Telepon, PBX, CCTV, Smart Home, Nursecall, Intercom, Elevator, herbal, skincare, property & fashion. Harga terbaik, kirim se-Indonesia.",
    url: process.env.NEXT_PUBLIC_SITE_URL || "https://smartglobalmandiri.com",
    siteName: "PT. Smart Global Mandiri",
    locale: "id_ID",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PT. Smart Global Mandiri",
    description: "Solusi Lengkap Kebutuhan Anda",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: googleVerification || undefined,
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
    apple: "/favicon.svg",
  },
  // Manifest HANYA untuk card page (via /api/manifest/[slug])
  // Homepage TIDAK pakai manifest supaya tidak trigger PWA install dari homepage
};

export const viewport = {
  themeColor: "#06b6d4",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        {/* Google Analytics (gtag.js) */}
        {googleAnalyticsId && (
          <>
            <script
              async
              src={`https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`}
            />
            <script
              dangerouslySetInnerHTML={{
                __html: `
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  gtag('js', new Date());
                  gtag('config', '${googleAnalyticsId}');
                `,
              }}
            />
          </>
        )}

        {/* Facebook Pixel */}
        {facebookPixelId && (
          <script
            dangerouslySetInnerHTML={{
              __html: `
                !function(f,b,e,v,n,t,s)
                {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
                n.callMethod.apply(n,arguments):n.queue.push(arguments)};
                if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
                n.queue=[];t=b.createElement(e);t.async=!0;
                t.src=v;s=b.getElementsByTagName(e)[0];
                s.parentNode.insertBefore(t,s)}(window, document,'script',
                'https://connect.facebook.net/en_US/fbevents.js');
                fbq('init', '${facebookPixelId}');
                fbq('track', 'PageView');
              `,
            }}
          />
        )}
      </head>
      <body className={`${inter.variable} font-sans antialiased bg-background text-foreground`}>
        {/* SEO structured data - global (inline untuk SSR compatibility) */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Organization',
              name: 'PT. Smart Global Mandiri',
              alternateName: 'SGM',
              url: process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com',
              logo: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'}/sgm-logo.svg`,
              description: 'PT. Smart Global Mandiri (SGM) - Penyedia Telepon, PBX, CCTV, Smarthome, Smart Door Lock, Nursecall, Intercom, Video Intercom, Elevator, Audio/Video Apartment System, aneka herbal, skincare, Property, fashion, serta segala solusi untuk kebutuhan Anda.',
              contactPoint: {
                '@type': 'ContactPoint',
                telephone: '+62-821-2215-4618',
                contactType: 'customer service',
                email: 'smartglobalmandiri@gmail.com',
                availableLanguage: ['Indonesian', 'English'],
              },
              address: {
                '@type': 'PostalAddress',
                addressLocality: 'Bekasi',
                addressCountry: 'ID',
              },
              sameAs: [
                'https://instagram.com/smartglobalmandiri',
                'https://facebook.com/smartglobalmandiri',
                'https://tiktok.com/@smartglobalmandiri',
                'https://x.com/smartglobalmandiri',
                'https://youtube.com/@smartglobalmandiri',
              ],
            }),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              name: 'PT. Smart Global Mandiri',
              url: process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com',
              potentialAction: {
                '@type': 'SearchAction',
                target: {
                  '@type': 'EntryPoint',
                  urlTemplate: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://smartglobalmandiri.com'}/?q={search_term_string}`,
                },
                'query-input': 'required name=search_term_string',
              },
            }),
          }}
        />
        {children}
        <Toaster />
        <Sonner />
      </body>
    </html>
  );
}
