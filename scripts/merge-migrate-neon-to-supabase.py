#!/usr/bin/env python3
"""Merge-migrate Neon → Supabase (PRESERVES new data input Dec 15-31).

Flow:
  STEP 0: BACKUP — export current Supabase (Product, Category, Article, ImageAsset) → JSON.
          (Ini data BARU yang user input Dec 15-31, harus dijaga.)
  STEP 1: CLEAR — delete semua 22 tabel Supabase (reverse dependency order).
  STEP 2: COPY — copy 22 tabel Neon → Supabase (dependency order, bulk insert).
          (Ini data LAMA yang restore dari Neon.)
  STEP 3: RESTORE — re-insert backup (Product/Category/Article skip kalau slug sama
          dengan Neon; ImageAsset insert by id, skip kalau id sudah ada).

Hasil: Supabase = data LAMA Neon + data BARU user (Dec 15-31), merge by slug.

Usage:
  DATABASE_URL_SOURCE='postgresql://...neon...' \
  DATABASE_URL_DEST='postgresql://...supabase...' \
  python3 scripts/merge-migrate-neon-to-supabase.py
"""
import os, sys, time, socket, json, base64
from urllib.parse import urlparse
import psycopg2
from psycopg2.extras import execute_values

SOURCE_DSN = os.environ.get('DATABASE_URL_SOURCE')
DEST_DSN = os.environ.get('DATABASE_URL_DEST')
BACKUP_FILE = '/home/z/my-project/download/supabase-backup-newdata.json'

if not SOURCE_DSN or not DEST_DSN:
    print('ERROR: set DATABASE_URL_SOURCE (Neon) + DATABASE_URL_DEST (Supabase)'); sys.exit(1)

# Tabel yang user modif via admin (Dec 15-31) — harus di-backup + restore.
BACKUP_TABLES = ['Category', 'Product', 'Article', 'ImageAsset']

# Dependency order (parents first) — untuk clear (reverse) + copy (forward).
ORDER = ['AdminUser','Site','Setting','SiteContent','Broadcast','TrafficEvent',
         'FooterItem','CategoryLayout','Subscriber','KeywordRank','QuickReply',
         'Article','ImageAsset','DigitalCard','Customer','ChatSession','Category',
         'Product','IklanProduk','Order','ChatMessage','VisitorLog']
REVERSE = list(reversed(ORDER))

def qident(name):
    return '"' + name.replace('"', '""') + '"'

def force_ipv4(dsn):
    p = urlparse(dsn)
    host = p.hostname
    if not host: return dsn
    try:
        infos = socket.getaddrinfo(host, None, socket.AF_INET, socket.SOCK_STREAM)
        ipv4 = infos[0][4][0] if infos else None
    except Exception:
        ipv4 = None
    if not ipv4:
        print(f'  WARNING: cannot resolve IPv4 for {host}'); return dsn
    sep = '&' if '?' in dsn else '?'
    return f'{dsn}{sep}hostaddr={ipv4}'

def serialize_value(v):
    """Konversi nilai DB → JSON-serializable."""
    if isinstance(v, (bytes, memoryview)):
        return {'__bytes_b64__': base64.b64encode(bytes(v)).decode('ascii')}
    return v  # int, str, bool, datetime (json default=str handles datetime)

def deserialize_value(v):
    if isinstance(v, dict) and '__bytes_b64__' in v:
        return base64.b64decode(v['__bytes_b64__'])
    return v

# ============ STEP 0: BACKUP ============
def backup_new(dst):
    print('\n=== STEP 0: Backup current Supabase (new data Dec 15-31) ===')
    backup = {}
    for t in BACKUP_TABLES:
        cur = dst.cursor()
        cur.execute(f'SELECT * FROM {qident(t)}')
        rows = cur.fetchall()
        cols = [d[0] for d in cur.description]
        serialized = []
        for r in rows:
            obj = {c: serialize_value(v) for c, v in zip(cols, r)}
            serialized.append(obj)
        backup[t] = {'columns': cols, 'rows': serialized}
        print(f'  backed up {t}: {len(rows)} rows')
    os.makedirs(os.path.dirname(BACKUP_FILE), exist_ok=True)
    with open(BACKUP_FILE, 'w') as f:
        json.dump(backup, f, default=str, indent=2)
    print(f'  ✓ backup saved: {BACKUP_FILE}')
    return backup

# ============ STEP 1: CLEAR ============
def clear_dest(dst):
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
            print(f'  ✗ clear {t} FAILED: {str(e)[:120]}'); sys.exit(3)

# ============ STEP 2: COPY Neon → Supabase ============
def copy_source(src, dst):
    print('\n=== STEP 2: Copy Neon → Supabase (dependency order) ===')
    total = 0
    for t in ORDER:
        scur = src.cursor()
        try:
            scur.execute(f'SELECT * FROM {qident(t)}')
            rows = scur.fetchall()
            cols = [d[0] for d in scur.description]
        except Exception as e:
            print(f'  ✗ read {t} FAILED: {str(e)[:120]}'); sys.exit(4)
        if not rows:
            print(f'  {t}: 0 rows (skip)'); continue
        dcur = dst.cursor()
        col_list = ','.join(qident(c) for c in cols)
        sql = f'INSERT INTO {qident(t)} ({col_list}) VALUES %s'
        try:
            ps = 10 if t == 'ImageAsset' else 100
            execute_values(dcur, sql, rows, page_size=ps)
            dst.commit()
            print(f'  ✓ {t}: {len(rows)} rows copied')
            total += len(rows)
        except Exception as e:
            dst.rollback()
            print(f'  ⚠ bulk {t} failed ({str(e)[:80]}), fallback per-row...')
            ok = 0
            for r in rows:
                try:
                    placeholders = ','.join(['%s'] * len(cols))
                    dcur.execute(f'INSERT INTO {qident(t)} ({col_list}) VALUES ({placeholders})', r)
                    ok += 1
                except: pass
            dst.commit()
            print(f'    {t}: {ok}/{len(rows)} (per-row)'); total += ok
    return total

# ============ STEP 3: RESTORE backup ============
def restore_new(dst, backup):
    print('\n=== STEP 3: Restore new data (re-insert backup, skip slug conflicts) ===')
    for t in BACKUP_TABLES:
        if t not in backup: continue
        cols = backup[t]['columns']
        rows = backup[t]['rows']
        if not rows:
            print(f'  {t}: 0 backup rows (skip)'); continue
        dcur = dst.cursor()
        inserted = 0; skipped = 0
        col_list = ','.join(qident(c) for c in cols)
        placeholders = ','.join(['%s'] * len(cols))
        for row_obj in rows:
            row = [deserialize_value(row_obj[c]) for c in cols]
            if t == 'ImageAsset':
                # insert by id, skip if id exists
                sql = f'INSERT INTO {qident(t)} ({col_list}) VALUES ({placeholders}) ON CONFLICT (id) DO NOTHING'
            elif 'slug' in cols:
                # skip if slug already exists (Neon product wins)
                slug_idx = cols.index('slug')
                dcur.execute(f"SELECT 1 FROM {qident(t)} WHERE slug=%s", (row[slug_idx],))
                if dcur.fetchone():
                    skipped += 1; continue
                sql = f'INSERT INTO {qident(t)} ({col_list}) VALUES ({placeholders})'
            else:
                sql = f'INSERT INTO {qident(t)} ({col_list}) VALUES ({placeholders}) ON CONFLICT (id) DO NOTHING'
            try:
                dcur.execute(sql, row)
                if dcur.rowcount > 0: inserted += 1
                else: skipped += 1
            except Exception as e:
                dst.rollback(); dcur = dst.cursor(); skipped += 1
        dst.commit()
        print(f'  ✓ {t}: {inserted} inserted, {skipped} skipped (slug/id conflict)')

def main():
    t0 = time.time()
    print('=== Merge-migrate Neon → Supabase (preserve new data) ===')
    print(f'  source: Neon (IPv4-forced)')
    print(f'  dest  : Supabase')
    print(f'  backup: {BACKUP_FILE}')

    src_dsn = force_ipv4(SOURCE_DSN)
    try:
        src = psycopg2.connect(src_dsn, connect_timeout=20)
        print('  ✓ source (Neon) connected')
    except Exception as e:
        msg = str(e)
        if 'quota' in msg.lower():
            print(f'\n✗ NEON QUOTA STILL BLOCKED: {msg[:150]}')
            print('  → Quota belum reset. Tunggu sampai reset date, lalu re-run.')
        else:
            print(f'\n✗ Cannot connect to Neon: {msg[:180]}')
        sys.exit(2)

    dst = psycopg2.connect(DEST_DSN, connect_timeout=20)
    print('  ✓ dest (Supabase) connected')

    # STEP 0: backup current Supabase (new data)
    backup = backup_new(dst)

    # STEP 1+2: clear + copy Neon
    clear_dest(dst)
    total = copy_source(src, dst)

    # STEP 3: restore new data (merge)
    restore_new(dst, backup)

    dt = time.time() - t0
    print(f'\n=== Merge-migration done in {dt:.1f}s — {total} old rows + new data restored ===')
    print(f'  backup file: {BACKUP_FILE}')
    src.close(); dst.close()

if __name__ == '__main__':
    main()
