# Deploy Note — SGM Full App + Sub-site Marketplace

Repo ini berisi aplikasi Next.js LENGKAP Smart Global Mandiri ( sudah termasuk
fitur sub-site marketplace: CariRuang, OtoHub, revisi Ruang Iklan).

## Cara deploy ke Vercel

1. Push semua isi folder ini ke branch main repo GitHub Anda.
2. Vercel (project my-project, sudah terhubung Git) akan auto-build:
   installCommand: bun install
   buildCommand: node scripts/setup-zai-config.js && bun run db:generate && next build
3. Pastikan env var di Vercel Settings > Environment Variables:
   - DATABASE_URL  (Neon connection string) — WAJIB
   - NEXT_PUBLIC_SITE_URL = https://smartglobalmandiri.com — WAJIB
   - ZAI_CONFIG (opsional, AI features)
4. Setelah build Ready, buka /cariruang dan /otohub.

## Database Neon (WAJIB sebelum /cariruang jalan)

Jalankan SQL migration + seed di Neon SQL Editor (lihat panduan deploy).
Tanpa ini, /cariruang akan 500 (tabel Site belum ada).
