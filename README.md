# PT. Smart Global Mandiri (SGM) — Website Toko Online

Website toko online profesional dengan auto-broadcast ke media sosial, AI chatbot, dan admin dashboard lengkap.

## 🎯 Fitur Utama

### 🛍️ Toko Online (Customer-facing)
- **682 produk** dalam **63 kategori** (Telepon, PABX, CCTV, Smart Door Lock, Intercom, Video Intercom, Elevator, Fashion, dll)
- Desain gabungan Shopee + Tokopedia (orange + green) dengan sentuhan futuristik (gradient navy → gold → cyan)
- Pencarian produk + filter kategori + sort (terbaru, terlaris, harga, rating)
- Detail produk modal dengan gambar, harga coret, CTA WhatsApp, share FB/Telegram
- Responsive mobile-first design
- Floating WhatsApp button + AI Chat widget

### 🤖 AI Chatbot (24/7 Auto-Reply)
- Powered by GLM-4 (z-ai-web-dev-sdk)
- Bisa cari produk di DB & balas dengan nama, harga, link detail
- Escalation ke admin manusia (ketik "admin")
- Web chat widget + Telegram bot + WhatsApp webhook
- Multi-turn conversation dengan history

### 📡 Multi-Platform Broadcast System
- **Quick Broadcast**: Kirim 1 produk ke SEMUA platform SEKARANG
- **Auto-Pilot**: Jadwalkan otomatis 3/7/14/30 hari ke golden time
- **Manual Broadcast**: Pilih produk + platform + jadwal manual
- **Golden Time** auto-pick:
  - WhatsApp: 19:00-21:00 WIB
  - Telegram: 07:00-09:00, 18:00-20:00 WIB
  - Facebook: 11:00-13:00, 20:00-22:00 WIB
- Caption auto-generate: nama, harga, link website, tombol chat WA
- Format auto-adapt per platform (HTML bold untuk Telegram, *bold* untuk WA, plain untuk FB)
- Vercel Cron untuk auto-process pending broadcasts

### 🔐 Admin Dashboard (11 Tab)
1. **Dashboard** — statistik, top produk, distribusi kategori
2. **Produk** — CRUD lengkap dengan panduan ukuran gambar
3. **Broadcast** — Quick + Auto-Pilot + Manual + Process
4. **Chat Inbox** — real-time dari semua platform
5. **Customer CRM** — daftar pelanggan + Export CSV
6. **Live Traffic** — pengunjung real-time + device/browser breakdown
7. **Platform Setup** — panduan setup + Test Connection
8. **Analytics** — conversion funnel, charts, top products
9. **Quick Reply** — 8 template balasan cepat dengan shortcut
10. **Konten Website** — edit footer, hero, layout kategori
11. **Settings** — API tokens, golden time, AI chatbot config

### 🔍 SEO Natural
- Dynamic `sitemap.xml` (1 homepage + 63 kategori + 682 produk = 746 URLs)
- `robots.txt` dengan sitemap reference
- JSON-LD Schema.org: Organization, WebSite + SearchAction, Product (rich snippet), Breadcrumb
- Metadata lengkap: OpenGraph, Twitter Card, locale id_ID
- Mobile-first responsive (Google prioritaskan mobile-first indexing)

## 🏗️ Tech Stack

- **Framework**: Next.js 16 (App Router) + TypeScript 5
- **Database**: PostgreSQL (Neon free tier untuk production)
- **ORM**: Prisma 6
- **Styling**: Tailwind CSS 4 + shadcn/ui (New York style)
- **AI**: z-ai-web-dev-sdk (GLM-4)
- **Icons**: Lucide React
- **Charts**: Custom CSS-based (ringan, no external lib)
- **Hosting**: Vercel (free tier)
- **Cron**: Vercel Cron (gratis 2 jobs)

## 📁 Struktur Project

```
├── prisma/
│   └── schema.prisma              # Database schema (PostgreSQL)
├── public/
│   ├── sgm-logo.svg               # Logo SGM (layered hexagon + gold + cyan)
│   └── favicon.svg                # Favicon matching
├── src/
│   ├── app/
│   │   ├── api/                   # 20+ API routes
│   │   ├── sitemap.xml/route.ts   # Dynamic sitemap
│   │   ├── robots.txt/route.ts    # Robots.txt
│   │   ├── layout.tsx             # Root layout + JSON-LD
│   │   └── page.tsx               # SPA utama (store + admin)
│   ├── components/
│   │   ├── store/                 # Header, Hero, Footer, ProductGrid, dll
│   │   ├── admin/                 # 11 admin pages
│   │   └── shared/                # ProductCard, ChatWidget, Logo, dll
│   └── lib/
│       ├── db.ts                  # Prisma client
│       ├── auth.ts                # Cookie-based auth
│       ├── broadcast.ts           # Broadcast logic
│       ├── chatbot.ts             # AI chatbot (GLM-4)
│       ├── site-config.ts         # Dynamic config from DB
│       └── platforms/             # Telegram, WhatsApp, Facebook APIs
├── scripts/
│   ├── seed.ts                    # Seed 665 produk dari serbaneka.biz.id
│   ├── add_priority_data.ts       # Tambah 17 produk prioritas + 2 kategori
│   └── scrape_categories.py       # Scraper produk
├── vercel.json                    # Vercel config + cron
├── .env.example                   # Template env vars
└── DEPLOYMENT.md                  # Panduan deploy step-by-step
```

## 🚀 Quick Start (Local Development)

### Prasyarat
- Node.js 18+ atau Bun
- PostgreSQL database (Neon free recommended)

### Setup
```bash
# 1. Install dependencies
bun install

# 2. Copy env template
cp .env.example .env
# Edit .env, isi DATABASE_URL dengan connection string Neon

# 3. Push schema ke database
bun run db:push

# 4. Seed data produk (665 produk + 63 kategori)
bun run scripts/seed.ts
bun run scripts/add_priority_data.ts

# 5. Jalankan dev server
bun run dev
# Buka http://localhost:3000
```

### Login Admin
- URL: `http://localhost:3000/?view=admin`
- Username: `admin`
- Password: `admin123`

## 🌐 Deploy ke Production

Baca **[DEPLOYMENT.md](./DEPLOYMENT.md)** untuk panduan lengkap deploy ke Vercel (gratis).

**Ringkasan**:
1. Buat akun Neon (PostgreSQL gratis)
2. Push code ke GitHub
3. Import ke Vercel + set env vars
4. Deploy → dapat URL `https://smart-global-mandiri.vercel.app`
5. Seed database via Vercel CLI
6. Setup webhook platform medsos (opsional)

## 📞 Kontak

- **WhatsApp**: 0821-2215-4618
- **Email**: smartglobalmandiri@gmail.com
- **Lokasi**: Jakarta, Indonesia

## 📄 License

© 2024 PT. Smart Global Mandiri (SGM). All rights reserved.
