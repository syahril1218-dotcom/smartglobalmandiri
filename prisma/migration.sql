-- ============================================================================
-- Migration: add Site table + Product.siteId / priceMin / priceMax
-- Idempotent (aman dijalankan ulang). Neon PostgreSQL.
-- ============================================================================
-- Preferred path: `bunx prisma migrate dev --name add_site_subsites`
--   (auto-generate SQL migration + apply ke Neon + regenerate @prisma/client).
-- SQL ini = FALLBACK untuk apply manual ke production (kalau tidak pakai migrate dev).
-- ============================================================================

CREATE TABLE IF NOT EXISTS "Site" (
  "id"            TEXT NOT NULL,
  "slug"          TEXT NOT NULL,
  "name"          TEXT NOT NULL,
  "siteNameSERP"  TEXT,
  "alternateName" TEXT,
  "tagline"       TEXT,
  "greeting"      TEXT,
  "favicon"       TEXT,
  "ogImage"       TEXT,
  "monogram"      TEXT,
  "gradient"      TEXT,
  "gradientClass" TEXT,
  "category"      TEXT,
  "isActive"      BOOLEAN NOT NULL DEFAULT true,
  "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"     TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Site_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "Site_slug_key" ON "Site"("slug");

-- Product: kolom nullable baru (aditif — tidak ubah data existing)
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "siteId"   TEXT;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "priceMin" INTEGER;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "priceMax" INTEGER;
CREATE INDEX IF NOT EXISTS "Product_siteId_idx" ON "Product"("siteId");

-- Foreign key Product.siteId -> Site.id (ON DELETE SET NULL — hapus site tidak hapus produk)
DO $$ BEGIN
  ALTER TABLE "Product" ADD CONSTRAINT "Product_siteId_fkey"
    FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Catatan: SEED 3 site (ruangiklan/cariruang/otohub) dilakukan via prisma/seed-sites.ts
-- (pakai upsert — idempotent, id cuid di-generate Prisma, konsisten dgn @default(cuid())).
