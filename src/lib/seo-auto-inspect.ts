/**
 * AUTO-INSPEKSI HARIAN SEMUA WEBSITE — inti job cron (dipakai /api/seo/auto-inspect).
 *
 * Sebelumnya cron hanya submit homepage + sitemap, UTC 03:00 (= 10.00 WIB), dan di-skip 6 dari
 * 7 hari oleh gerbang interval. Sekarang:
 *  - Tiap malam 03.00–03.59 WIB (cron 0 20 * * * UTC) job SELALU jalan utk SEMUA website:
 *      · landing tiap website (SGM, Ruang Iklan, CariRuang, OtoHub, Kartu Nama Digital) + sitemap
 *      · URL konten yg berubah sejak cron terakhir (produk, iklan, KND, kartu, artikel)
 *      · sesuai interval (default 1 minggu): submit ulang SEMUA URL
 *  - Judul/H1/deskripsi hasil generator lama diperbaiki (repair) → URL-nya ikut disubmit.
 *  - Setiap eksekusi dicatat (log) supaya bisa dicek dari admin: kapan, oleh siapa, hasil apa.
 *  - Lock 10 menit: 2 project Vercel dgn repo sama menjalankan cron yg sama → eksekusi ganda
 *    dilewati (idempotent, sesuai pandangan Vercel soal cron delivery best-effort).
 *
 * PENTING (jujur): Google TIDAK punya ping. Submit IndexNow hanya ke Bing/Yandex/Naver.
 * Kecepatan Google ditentukan sitemap (lastmod akurat) + link internal, bukan job ini.
 */
import { db } from '@/lib/db'
import { googleSitemapResult, submitToIndexNow, type IndexNowResult } from '@/lib/seo-indexnow'
import { repairSeoTextAll } from '@/lib/seo-repair'
import { sitemapBaseUrl } from '@/lib/sitemap'

export const INTERVAL_DAYS: Record<string, number> = {
  '1day': 1,
  '3days': 3,
  '1week': 7,
  '2weeks': 14,
  '1month': 30,
  '3months': 90,
}
export const DEFAULT_INTERVAL = '1week'

/** Harus sama dgn vercel.json. Vercel Cron selalu UTC; 20:00 UTC = 03.00–03.59 WIB. */
export const CRON_SCHEDULE_UTC = '0 20 * * *'
export const CRON_LABEL_WIB = 'tiap hari 03.00–03.59 WIB'
export const CRON_LABEL_UTC = '20:00–20:59 UTC'

// Semua key log/lock diberi awalan `seo_job_` → /api/settings mengabaikannya (halaman pengaturan
// menyimpan ulang SEMUA setting; tanpa ini nilai log/lock yg basi akan ditimpa balik).
const KEY = {
  interval: 'seo_inspection_interval',
  lastInspection: 'seo_last_inspection', // terakhir submit PENUH (semua URL)
  lock: 'seo_job_lock',
  lastCron: 'seo_job_last_cron_run',
  log: 'seo_job_log',
}
const LOG_MAX = 30
const LOCK_MS = { cron: 10 * 60_000, manual: 2 * 60_000 } as Record<string, number>
const FALLBACK_SINCE_MS = 36 * 60 * 60_000 // cron pertama setelah fitur ini: 36 jam ke belakang

const SITE_NAME: Record<string, string> = {
  sgm: 'SGM (utama)',
  ruangiklan: 'Ruang Iklan',
  cariruang: 'CariRuang',
  otohub: 'OtoHub',
  knd: 'Kartu Nama Digital',
}
export const siteLabel = (id: string): string => SITE_NAME[id] ?? id

/** Landing tiap website — selalu disubmit tiap malam. */
const LANDINGS: [string, string][] = [
  ['sgm', '/'],
  ['ruangiklan', '/ruangiklan'],
  ['ruangiklan', '/ruangiklan/pasang-iklan'],
  ['ruangiklan', '/ruangiklan/promo'],
  ['cariruang', '/cariruang'],
  ['cariruang', '/cariruang/pasang-iklan'],
  ['otohub', '/otohub'],
  ['otohub', '/otohub/pasang-iklan'],
  ['knd', '/digital-card'],
]
const SITEMAPS = [
  '/sitemap.xml', '/sitemap-static.xml', '/sitemap-produk.xml', '/sitemap-iklan.xml',
  '/sitemap-kartu.xml', '/sitemap-knd.xml', '/sitemap-artikel.xml',
]

export type SiteCount = { landing: number; produk: number; iklan: number; knd: number; kartu: number; artikel: number }
export type JobTrigger = 'cron' | 'manual' | 'bearer' | 'open'
export type JobMode = 'full' | 'incremental' | 'duplicate' | 'error'

export interface JobRun {
  at: string // ISO — terakhir eksekusi selesai
  trigger: JobTrigger
  ua?: string
  schedule?: string
  mode: JobMode
  ok: boolean
  sites: Record<string, SiteCount>
  urls: number // total URL disubmit (termasuk landing + sitemap)
  changed: number // URL konten yg berubah sejak cron terakhir
  repaired: number // judul/H1/deskripsi diperbaiki
  engines: IndexNowResult[]
  durationMs: number
  error?: string
}

const emptyCount = (): SiteCount => ({ landing: 0, produk: 0, iklan: 0, knd: 0, kartu: 0, artikel: 0 })

/** Kumpulkan URL semua website. `since` = null → SEMUA (mode full); selain itu yg berubah sejak tsb. */
async function collectUrls(since: Date | null) {
  const base = sitemapBaseUrl()
  const urls = new Set<string>()
  const sites: Record<string, SiteCount> = {}
  const add = (site: string, kind: keyof SiteCount, n = 1) => {
    const row = (sites[site] ??= emptyCount())
    row[kind] += n
  }
  for (const [site, path] of LANDINGS) {
    urls.add(base + path)
    add(site, 'landing')
  }
  const sinceFilter = since ? { updatedAt: { gte: since } } : {}
  const [products, iklan, cards, articles] = await Promise.all([
    db.product.findMany({ where: { isActive: true, ...sinceFilter }, select: { slug: true, siteId: true, cpNama: true } }),
    db.iklanProduk.findMany({ where: { status: 'approved', ...sinceFilter }, select: { slug: true, cpNama: true } }),
    db.digitalCard.findMany({ where: { isActive: true, ...sinceFilter }, select: { slug: true } }),
    db.article.findMany({ where: { isPublished: true, ...sinceFilter }, select: { slug: true } }),
  ])
  for (const p of products) {
    const site = p.siteId || 'sgm'
    // Sama dgn sitemap-produk.xml: siteId='ruangiklan' tidak punya route produk
    // (/ruangiklan/[slug] = IklanProduk) → produk tsb tetap dilayani di /produk/{slug}.
    const subSite = p.siteId && p.siteId !== 'ruangiklan' ? p.siteId : null
    urls.add(subSite ? `${base}/${subSite}/${p.slug}` : `${base}/produk/${p.slug}`)
    add(site, 'produk')
    // Produk dgn data CP punya halaman KND (/knd/[slug]) — sama dgn aturan sitemap-knd.xml.
    if (p.cpNama) {
      urls.add(`${base}/knd/${p.slug}`)
      add('knd', 'knd')
    }
  }
  for (const it of iklan) {
    urls.add(`${base}/ruangiklan/${it.slug}`)
    add('ruangiklan', 'iklan')
    if (it.cpNama) {
      urls.add(`${base}/knd/${it.slug}`)
      add('knd', 'knd')
    }
  }
  for (const c of cards) {
    urls.add(`${base}/card/${c.slug}`)
    add('knd', 'kartu')
  }
  for (const a of articles) {
    urls.add(`${base}/artikel/${a.slug}`)
    add('sgm', 'artikel')
  }
  // Sitemap tidak dihitung di sites[kind] (bukan per-website); dihitung terpisah.
  for (const s of SITEMAPS) urls.add(base + s)
  const kndCount = [...products, ...iklan].filter((x) => x.cpNama).length
  const changed = products.length + iklan.length + cards.length + articles.length + kndCount
  return { urls: [...urls], sites, changed }
}

export async function getSetting(key: string): Promise<string | null> {
  const row = await db.setting.findUnique({ where: { key } })
  return row?.value ?? null
}

export async function setSetting(key: string, value: string): Promise<void> {
  await db.setting.upsert({ where: { key }, update: { value }, create: { key, value } })
}

function readLog(raw: string | null): JobRun[] {
  if (!raw) return []
  try {
    const arr = JSON.parse(raw)
    return Array.isArray(arr) ? arr.slice(0, LOG_MAX) : []
  } catch {
    return []
  }
}

/** Simpan ringkasan eksekusi (terbaru di depan, maks 30 entri). */
async function appendLog(entry: JobRun): Promise<void> {
  try {
    const arr = [entry, ...readLog(await getSetting(KEY.log))].slice(0, LOG_MAX)
    await setSetting(KEY.log, JSON.stringify(arr))
  } catch (e) {
    console.error('seo auto-inspect: gagal simpan log', e)
  }
}

export function getNextInspectionDate(interval: string, fromTs: number): string {
  const d = new Date(fromTs)
  d.setDate(d.getDate() + (INTERVAL_DAYS[interval] || 7))
  return d.toISOString().split('T')[0]
}

export interface RunInput {
  trigger: JobTrigger
  ua?: string | null
  schedule?: string | null
  interval?: string // manual: interval pilihan admin (disimpan)
}

export interface RunResult {
  status: number
  body: Record<string, unknown>
}

/** Jalankan job. Tidak melempar error — selalu mengembalikan status + ringkasan utk dicatat. */
export async function runAutoInspect(input: RunInput): Promise<RunResult> {
  const started = Date.now()
  const nowIso = () => new Date().toISOString()
  const savedInterval = (await getSetting(KEY.interval).catch(() => null)) || DEFAULT_INTERVAL
  const interval =
    input.interval && INTERVAL_DAYS[input.interval]
      ? input.interval
      : INTERVAL_DAYS[savedInterval]
        ? savedInterval
        : DEFAULT_INTERVAL
  const isManual = input.trigger === 'manual'

  // Lock: cron kembar (2 project dgn repo sama) / klik beruntun dilewati.
  const lockRaw = await getSetting(KEY.lock).catch(() => null)
  const lockTs = lockRaw ? Date.parse(lockRaw) : 0
  const lockMs = isManual ? LOCK_MS.manual : LOCK_MS.cron
  if (lockTs && Date.now() - lockTs < lockMs) {
    const entry: JobRun = {
      at: nowIso(), trigger: input.trigger, ua: input.ua ?? undefined, schedule: input.schedule ?? undefined,
      mode: 'duplicate', ok: false, sites: {}, urls: 0, changed: 0, repaired: 0, engines: [],
      durationMs: Date.now() - started,
    }
    await appendLog(entry)
    return {
      status: 200,
      body: {
        ok: true, skipped: true, duplicate: true, trigger: input.trigger,
        message: `Dilewati — job lain sudah jalan ${Math.max(1, Math.round((Date.now() - lockTs) / 60_000))} menit lalu (anti dobel).`,
      },
    }
  }
  await setSetting(KEY.lock, nowIso())

  // Mode full: manual, belum pernah jalan, atau interval terpenuhi. Selain itu incremental.
  const lastFullRaw = await getSetting(KEY.lastInspection).catch(() => null)
  const lastFullTs = lastFullRaw ? Date.parse(lastFullRaw) : 0
  const elapsedDays = (Date.now() - lastFullTs) / 86_400_000
  const full = isManual || !(lastFullTs > 0) || elapsedDays >= INTERVAL_DAYS[interval] - 0.01
  const mode: JobMode = full ? 'full' : 'incremental'

  try {
    if (isManual && input.interval) await setSetting(KEY.interval, interval)

    // 1) Repair judul/H1/deskripsi terpotong (hasil generator lama) → updatedAt maju → ikut disubmit.
    let repaired = 0
    try {
      repaired = await repairSeoTextAll()
    } catch (e) {
      console.error('seo auto-inspect: repair gagal (lanjut submit)', e)
    }

    // 2) Kumpulkan URL semua website.
    const lastCronRaw = await getSetting(KEY.lastCron).catch(() => null)
    const lastCronTs = lastCronRaw ? Date.parse(lastCronRaw) : 0
    const since = full
      ? null
      : new Date((lastCronTs > 0 ? lastCronTs : Date.now() - FALLBACK_SINCE_MS) - 15 * 60_000)
    const { urls, sites, changed } = await collectUrls(since)

    // 3) Submit ke IndexNow (Bing/Yandex/Naver). Google: via sitemap di robots.txt.
    let results: IndexNowResult[] = []
    try {
      results = await submitToIndexNow(urls, sitemapBaseUrl())
    } catch (e: any) {
      results = [{ engine: 'IndexNow', ok: false, status: 0, message: e?.message || 'submit failed' }]
    }
    results.push(googleSitemapResult())
    const successCount = results.filter((r) => r.ok).length

    // 4) Watermark + log.
    const doneIso = nowIso()
    if (full) await setSetting(KEY.lastInspection, doneIso)
    if (!isManual) await setSetting(KEY.lastCron, doneIso)
    await appendLog({
      at: doneIso, trigger: input.trigger, ua: input.ua ?? undefined, schedule: input.schedule ?? undefined,
      mode, ok: successCount > 0, sites, urls: urls.length, changed, repaired, engines: results,
      durationMs: Date.now() - started,
    })
    await setSetting(KEY.lock, doneIso)

    const siteSummary = Object.entries(sites)
      .map(([s, c]) => `${siteLabel(s)}: ${c.landing + c.produk + c.iklan + c.knd + c.kartu + c.artikel}`)
      .join(' · ')
    return {
      status: 200,
      body: {
        ok: successCount > 0,
        mode,
        trigger: input.trigger,
        urls: urls.length,
        sites,
        changed,
        repaired,
        results,
        interval,
        manual: isManual,
        sitemapUrl: `${sitemapBaseUrl()}/sitemap.xml`,
        nextInspection: getNextInspectionDate(interval, Date.now()),
        message:
          `${mode === 'full' ? 'Submit PENUH semua URL' : 'Submit harian (URL berubah + landing)'} semua website — ${urls.length} URL (${siteSummary}). ` +
          `${repaired ? `${repaired} judul/H1/deskripsi terpotong diperbaiki. ` : ''}` +
          (successCount > 0
            ? `${successCount - 1} endpoint IndexNow OK (Bing/Yandex crawl ulang biasanya < 24 jam). Google via sitemap.`
            : 'IndexNow gagal — cek /sgm-seo-key.txt.'),
      },
    }
  } catch (e: any) {
    console.error('seo auto-inspect error:', e)
    const doneIso = nowIso()
    await appendLog({
      at: doneIso, trigger: input.trigger, ua: input.ua ?? undefined, schedule: input.schedule ?? undefined,
      mode: 'error', ok: false, sites: {}, urls: 0, changed: 0, repaired: 0, engines: [],
      durationMs: Date.now() - started, error: String(e?.message || e).slice(0, 300),
    }).catch(() => null)
    return { status: 500, body: { ok: false, error: e?.message || 'Gagal menjalankan inspeksi' } }
  }
}

/** Status utk dashboard admin: jadwal, eksekusi cron terakhir, riwayat. */
export async function getJobStatus() {
  const rows = await db.setting.findMany({
    where: { key: { in: [KEY.interval, KEY.lastInspection, KEY.lastCron, KEY.log] } },
  })
  const map: Record<string, string> = {}
  for (const r of rows) map[r.key] = r.value
  const runs = readLog(map[KEY.log] ?? null)
  const lastCron = runs.find((r) => r.trigger === 'cron' && r.mode !== 'duplicate')
  return {
    now: new Date().toISOString(),
    schedule: {
      cronUtc: CRON_SCHEDULE_UTC,
      utc: CRON_LABEL_UTC,
      wib: CRON_LABEL_WIB,
      note: 'Vercel Cron memakai UTC; plan Hobby mengeksekusi kapan pun dalam rentang jam tsb (menit pasti tidak dijamin).',
    },
    cronSecretSet: !!process.env.CRON_SECRET,
    interval: INTERVAL_DAYS[map[KEY.interval]] ? map[KEY.interval] : DEFAULT_INTERVAL,
    lastFullRun: map[KEY.lastInspection] ?? null,
    lastCronRun: map[KEY.lastCron] ?? null,
    lastCronSeen: lastCron ?? null,
    nextFullRun: getNextInspectionDate(INTERVAL_DAYS[map[KEY.interval]] ? map[KEY.interval] : DEFAULT_INTERVAL, map[KEY.lastInspection] ? Date.parse(map[KEY.lastInspection]) : Date.now()),
    runs,
  }
}
