#!/usr/bin/env python3
"""Migrate data Neon → Supabase via psycopg2 (bukan Prisma — Prisma Rust engine
gagal resolve IPv6, sandbox tidak support IPv6 outbound).

Strategi:
  1. Resolve hostname Neon → IPv4, append hostaddr=<IPv4> ke DSN (force IPv4 TCP,
     hostname tetap untuk SNI/SSL).
  2. Clear dest tables (reverse dependency order — children dulu).
  3. Copy source → dest (dependency order — parents dulu) via execute_values bulk insert.
  4. bytea (gambar) + bigint (price) handled natively oleh psycopg2.

Usage:
  DATABASE_URL_SOURCE='postgresql://...neon...' \
  DATABASE_URL_DEST='postgresql://...supabase...' \
  python3 scripts/migrate-neon-to-supabase.py
"""
import os, sys, time, socket
from urllib.parse import urlparse, parse_qsl, urlencode
import psycopg2
from psycopg2.extras import execute_values

SOURCE_DSN = os.environ.get('DATABASE_URL_SOURCE')
DEST_DSN = os.environ.get('DATABASE_URL_DEST')

if not SOURCE_DSN or not DEST_DSN:
    print('ERROR: set DATABASE_URL_SOURCE (Neon) + DATABASE_URL_DEST (Supabase)'); sys.exit(1)

# Dependency order: PARENTS dulu, CHILDREN terakhir (FK constraints).
ORDER = ['AdminUser','Site','Setting','SiteContent','Broadcast','TrafficEvent',
         'FooterItem','CategoryLayout','Subscriber','KeywordRank','QuickReply',
         'Article','ImageAsset','DigitalCard','Customer','ChatSession','Category',
         'Product','IklanProduk','Order','ChatMessage','VisitorLog']
REVERSE = list(reversed(ORDER))

def qident(name):
    return '"' + name.replace('"', '""') + '"'

def force_ipv4(dsn):
    """Parse DSN, resolve hostname ke IPv4, append hostaddr param."""
    p = urlparse(dsn)
    host = p.hostname
    if not host:
        return dsn  # nothing to do
    # resolve IPv4
    try:
        infos = socket.getaddrinfo(host, None, socket.AF_INET, socket.SOCK_STREAM)
        ipv4 = infos[0][4][0] if infos else None
    except Exception:
        ipv4 = None
    if not ipv4:
        print(f'  WARNING: cannot resolve IPv4 for {host} — trying as-is (mungkin IPv6 fail)')
        return dsn
    # append hostaddr
    sep = '&' if '?' in dsn else '?'
    return f'{dsn}{sep}hostaddr={ipv4}'

def main():
    t0 = time.time()
    print('=== Neon → Supabase migration (psycopg2) ===')

    # Force IPv4 untuk source (Neon — dual-stack, Prisma/Rust pick IPv6).
    src_dsn = force_ipv4(SOURCE_DSN)
    print(f'  source DSN: IPv4-forced')

    # Connect source
    try:
        src = psycopg2.connect(src_dsn, connect_timeout=20)
        print('  ✓ source (Neon) connected')
    except Exception as e:
        msg = str(e)
        if 'exceeded the quota' in msg or 'quota' in msg.lower():
            print(f'\n✗ NEON QUOTA BLOCKED: {msg[:150]}')
            print('  → Upgrade Neon ke Launch (no min fee, invoice <$0.50 tidak ditagih),')
            print('    lalu re-run script ini. Setelah migrate, downgrade balik ke Free.')
        else:
            print(f'\n✗ Cannot connect to Neon: {msg[:180]}')
        sys.exit(2)

    # Connect dest (Supabase pooler — IPv4 native, no hostaddr needed)
    dst = psycopg2.connect(DEST_DSN, connect_timeout=20)
    print('  ✓ dest (Supabase) connected')

    # STEP 1: clear dest (reverse dependency order)
    print('\n=== STEP 1: Clear dest tables (reverse dependency order) ===')
    for t in REVERSE:
        cur = dst.cursor()
        try:
            cur.execute(f'DELETE FROM {qident(t)}')
            cnt = cur.rowcount
            dst.commit()
            print(f'  cleared {t}: {cnt} rows')
        except Exception as e:
            dst.rollback()
            print(f'  ✗ clear {t} FAILED: {str(e)[:120]}')
            sys.exit(3)

    # STEP 2: copy source → dest (dependency order)
    print('\n=== STEP 2: Copy source → dest (dependency order) ===')
    total_copied = 0
    for t in ORDER:
        scur = src.cursor()
        try:
            scur.execute(f'SELECT * FROM {qident(t)}')
            rows = scur.fetchall()
            cols = [d[0] for d in scur.description]
        except Exception as e:
            print(f'  ✗ read {t} FAILED: {str(e)[:120]}')
            sys.exit(4)
        if not rows:
            print(f'  {t}: 0 rows (skip)')
            continue
        # bulk insert
        dcur = dst.cursor()
        col_list = ','.join(qident(c) for c in cols)
        sql = f'INSERT INTO {qident(t)} ({col_list}) VALUES %s'
        try:
            # page_size kecil untuk ImageAsset (bytea besar)
            ps = 10 if t == 'ImageAsset' else 100
            execute_values(dcur, sql, rows, page_size=ps)
            dst.commit()
            print(f'  ✓ {t}: {len(rows)} rows copied')
            total_copied += len(rows)
        except Exception as e:
            dst.rollback()
            print(f'  ✗ insert {t} FAILED: {str(e)[:150]}')
            # fallback: per-row insert
            print(f'    fallback per-row...')
            ok = 0
            for r in rows:
                try:
                    placeholders = ','.join(['%s'] * len(cols))
                    dcur.execute(f'INSERT INTO {qident(t)} ({col_list}) VALUES ({placeholders})', r)
                    ok += 1
                except Exception as e2:
                    pass
            dst.commit()
            print(f'    {t}: {ok}/{len(rows)} rows (per-row fallback)')
            total_copied += ok

    dt = time.time() - t0
    print(f'\n=== Migration done in {dt:.1f}s — {total_copied} total rows ===')
    src.close(); dst.close()

if __name__ == '__main__':
    main()
