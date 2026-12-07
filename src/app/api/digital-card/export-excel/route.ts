import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import ExcelJS from 'exceljs'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 30

// GET /api/digital-card/export-excel — export semua customer KND ke Excel
// Dengan conditional formatting: baris menyala merah bila expiry < 7 hari dari sekarang
// Tambah kolom Status & Keterangan
export async function GET(req: NextRequest) {
  try {
    const session = getSession(req.headers.get('cookie'))
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const cards = await db.digitalCard.findMany({
      orderBy: { createdAt: 'desc' },
    })

    const wb = new ExcelJS.Workbook()
    wb.creator = 'SGM Store Admin'
    wb.created = new Date()
    const ws = wb.addWorksheet('Data Customer KND', {
      properties: { defaultRowHeight: 22 },
      views: [{ state: 'frozen', ySplit: 1, xSplit: 0 }],
    })

    // === HEADER COLUMNS — Semua fitur paket ===
    const columns = [
      { header: 'No.', key: 'no', width: 5 },
      { header: 'Slug / Short URL', key: 'slug', width: 22 },
      { header: 'Nama', key: 'name', width: 22 },
      { header: 'Jabatan', key: 'position', width: 20 },
      { header: 'Perusahaan', key: 'companyName', width: 24 },
      { header: 'Tagline', key: 'tagline', width: 28 },
      { header: 'WhatsApp', key: 'whatsapp', width: 16 },
      { header: 'Email', key: 'email', width: 26 },
      { header: 'E-Commerce', key: 'ecommerce', width: 28 },
      { header: 'Website', key: 'website', width: 28 },
      { header: 'Alamat', key: 'address', width: 36 },
      { header: 'Tema', key: 'theme', width: 14 },
      { header: 'Font', key: 'font', width: 14 },
      { header: 'Warna BG (Custom)', key: 'bgColor', width: 14 },
      { header: 'Warna Aksen (Custom)', key: 'accentColor', width: 14 },
      { header: 'Sosmed - WhatsApp', key: 'sosWa', width: 16 },
      { header: 'Sosmed - Telegram', key: 'sosTg', width: 16 },
      { header: 'Sosmed - Instagram', key: 'sosIg', width: 18 },
      { header: 'Sosmed - Facebook', key: 'sosFb', width: 20 },
      { header: 'Sosmed - TikTok', key: 'sosTt', width: 16 },
      { header: 'Sosmed - Twitter/X', key: 'sosTw', width: 16 },
      { header: 'Sosmed - YouTube', key: 'sosYt', width: 16 },
      { header: 'URL Produk', key: 'productUrl', width: 28 },
      { header: 'Foto Produk', key: 'productImages', width: 32 },
      { header: 'Logo Perusahaan', key: 'logoUrl', width: 16 },
      { header: 'Gallery Foto', key: 'galleryImages', width: 16 },
      { header: 'Hide CTA', key: 'hideOrderCta', width: 10 },
      { header: 'Hide Produk SGM', key: 'hideProductsSection', width: 14 },
      { header: 'Short URL', key: 'shortUrl', width: 24 },
      { header: 'Status Kartu', key: 'isActive', width: 12 },
      { header: 'Tanggal Mulai', key: 'startDate', width: 14 },
      { header: 'Tanggal Expired', key: 'expiryDate', width: 16 },
      { header: 'Total Views', key: 'viewCount', width: 12 },
      { header: 'Tanggal Dibuat', key: 'createdAt', width: 16 },
      // Kolom tambahan
      { header: 'Status', key: 'status', width: 14 },
      { header: 'Keterangan', key: 'keterangan', width: 40 },
    ]
    ws.columns = columns as any

    // Style header row
    const headerRow = ws.getRow(1)
    headerRow.height = 32
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11, name: 'Calibri' }
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1E3A8A' }, // navy
      }
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
      cell.border = {
        top: { style: 'thin', color: { argb: 'FF000000' } },
        left: { style: 'thin', color: { argb: 'FF000000' } },
        bottom: { style: 'thin', color: { argb: 'FF000000' } },
        right: { style: 'thin', color: { argb: 'FF000000' } },
      }
    })

    // Helper: parse socialMedia JSON
    const parseSosmed = (raw: string | null): Record<string, string> => {
      if (!raw) return {}
      try { return JSON.parse(raw) } catch { return {} }
    }
    const parseProductImages = (raw: string | null): any[] => {
      if (!raw) return []
      try { return JSON.parse(raw) } catch { return [] }
    }
    const parseGallery = (raw: string | null): any[] => {
      if (!raw) return []
      try { return JSON.parse(raw) } catch { return [] }
    }
    const fmtDate = (d: Date | null | string | undefined): string => {
      if (!d) return ''
      const dt = typeof d === 'string' ? new Date(d) : d
      if (isNaN(dt.getTime())) return ''
      const dd = String(dt.getDate()).padStart(2, '0')
      const mm = String(dt.getMonth() + 1).padStart(2, '0')
      const yyyy = dt.getFullYear()
      return `${dd}/${mm}/${yyyy}`
    }

    // === DATA ROWS ===
    cards.forEach((c, idx) => {
      const sos = parseSosmed(c.socialMedia)
      const products = parseProductImages(c.productImages)
      const gallery = parseGallery(c.galleryImages)
      const productList = products.length > 0
        ? products.map((p, i) => `${i + 1}. ${p.name || '-'}${p.url ? ` (${p.url})` : ''}`).join('\n')
        : ''

      const row = ws.addRow({
        no: idx + 1,
        slug: c.slug,
        name: c.name,
        position: c.position,
        companyName: c.companyName || '',
        tagline: c.tagline || '',
        whatsapp: c.whatsapp,
        email: c.email || '',
        ecommerce: c.ecommerce || '',
        website: c.website || '',
        address: c.address || '',
        theme: c.theme,
        font: c.font,
        bgColor: c.bgColor || '',
        accentColor: c.accentColor || '',
        sosWa: sos.whatsapp || '',
        sosTg: sos.telegram || '',
        sosIg: sos.instagram || '',
        sosFb: sos.facebook || '',
        sosTt: sos.tiktok || '',
        sosTw: sos.twitter || '',
        sosYt: sos.youtube || '',
        productUrl: c.productUrl || '',
        productImages: productList,
        logoUrl: c.logoUrl ? '✓ Ada' : '',
        galleryImages: gallery.length > 0 ? `${gallery.length} foto` : '',
        hideOrderCta: c.hideOrderCta ? 'Ya' : 'Tidak',
        hideProductsSection: c.hideProductsSection ? 'Ya' : 'Tidak',
        shortUrl: c.shortUrl || '',
        isActive: c.isActive ? 'Aktif' : 'Nonaktif',
        startDate: fmtDate(c.startDate),
        expiryDate: fmtDate(c.expiryDate),
        viewCount: c.viewCount,
        createdAt: fmtDate(c.createdAt),
        status: c.status || '',
        keterangan: c.keterangan || '',
      })

      // Style data row
      row.eachCell((cell, colNumber) => {
        cell.alignment = {
          horizontal: colNumber === 1 ? 'center' : 'left',
          vertical: 'top',
          wrapText: true,
        }
        cell.font = { size: 10, name: 'Calibri' }
        cell.border = {
          top: { style: 'hair', color: { argb: 'FFCCCCCC' } },
          left: { style: 'hair', color: { argb: 'FFCCCCCC' } },
          bottom: { style: 'hair', color: { argb: 'FFCCCCCC' } },
          right: { style: 'hair', color: { argb: 'FFCCCCCC' } },
        }
      })
      row.height = 28
    })

    // === CONDITIONAL FORMATTING — Blinking red 1 week before expiry ===
    // Excel tidak support true "blinking" animation, jadi pakai:
    // 1. Fill merah terang + font putih bold (untuk expiry dalam 7 hari)
    // 2. Fill merah gelap + font pink bold (untuk sudah expired)
    // 3. Border tebal merah
    const lastRow = ws.rowCount
    const colCount = columns.length
    const rangeAll = `A2:${ws.getColumn(colCount).letter}${lastRow}`

    // Kolom "Tanggal Expired" = index 32 → AG
    const expiryCol = ws.getColumn(32).letter

    // Rule 1: Expiry dalam 7 hari (segera expired) → merah terang
    const soonRule: ExcelJS.ConditionalFormattingRule = {
      type: 'expression',
      formulae: [
        `AND(${expiryCol}2<>"", DATE(VALUE(RIGHT(${expiryCol}2,4)), VALUE(MID(${expiryCol}2,4,2)), VALUE(LEFT(${expiryCol}2,2))) < TODAY()+7, DATE(VALUE(RIGHT(${expiryCol}2,4)), VALUE(MID(${expiryCol}2,4,2)), VALUE(LEFT(${expiryCol}2,2))) >= TODAY())`,
      ],
      priority: 1,
      style: {
        fill: {
          type: 'pattern',
          pattern: 'solid',
          bgColor: { argb: 'FFFF0000' },
        },
        font: { bold: true, color: { argb: 'FFFFFFFF' } },
        border: {
          top: { style: 'medium', color: { argb: 'FFFF0000' } },
          left: { style: 'medium', color: { argb: 'FFFF0000' } },
          bottom: { style: 'medium', color: { argb: 'FFFF0000' } },
          right: { style: 'medium', color: { argb: 'FFFF0000' } },
        },
      },
    }
    ws.addConditionalFormatting({
      ref: rangeAll,
      rules: [soonRule],
    })

    // Rule 2: Already expired → solid dark red
    const expiredRule: ExcelJS.ConditionalFormattingRule = {
      type: 'expression',
      formulae: [
        `AND(${expiryCol}2<>"", DATE(VALUE(RIGHT(${expiryCol}2,4)), VALUE(MID(${expiryCol}2,4,2)), VALUE(LEFT(${expiryCol}2,2))) < TODAY())`,
      ],
      priority: 2,
      style: {
        fill: {
          type: 'pattern',
          pattern: 'solid',
          bgColor: { argb: 'FF8B0000' },
        },
        font: { bold: true, color: { argb: 'FFFFCCCC' } },
      },
    }
    ws.addConditionalFormatting({
      ref: rangeAll,
      rules: [expiredRule],
    })

    // === Sheet Kedua: LEGENDA ===
    const ws2 = wb.addWorksheet('Legenda', {
      properties: { defaultRowHeight: 24 },
    })
    ws2.columns = [
      { header: 'Warna', key: 'color', width: 20 },
      { header: 'Kondisi', key: 'condition', width: 50 },
      { header: 'Tindakan', key: 'action', width: 50 },
    ]
    const headerRow2 = ws2.getRow(1)
    headerRow2.height = 30
    headerRow2.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } }
      cell.alignment = { horizontal: 'center', vertical: 'middle' }
      cell.border = {
        top: { style: 'thin' }, left: { style: 'thin' },
        bottom: { style: 'thin' }, right: { style: 'thin' },
      }
    })

    const legendData = [
      { color: 'Merah Terang', condition: 'Expiry dalam ≤ 7 hari (segera expired)', action: 'Hubungi customer untuk perpanjang paket', bgFill: 'FFFF0000' },
      { color: 'Merah Gelap', condition: 'Sudah expired', action: 'Nonaktifkan kartu atau perpanjang paket', bgFill: 'FF8B0000' },
      { color: 'Navy (Header)', condition: 'Header kolom', action: 'Tidak ada aksi', bgFill: 'FF1E3A8A' },
    ]
    legendData.forEach((d) => {
      const r = ws2.addRow({ color: d.color, condition: d.condition, action: d.action })
      r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: d.bgFill } }
      r.getCell(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
      r.eachCell((cell) => {
        cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true }
        cell.border = {
          top: { style: 'hair' }, left: { style: 'hair' },
          bottom: { style: 'hair' }, right: { style: 'hair' },
        }
      })
    })

    // === Sheet Ketiga: STATISTIK ===
    const ws3 = wb.addWorksheet('Statistik', {
      properties: { defaultRowHeight: 24 },
    })
    ws3.columns = [
      { header: 'Metric', key: 'metric', width: 30 },
      { header: 'Nilai', key: 'value', width: 20 },
    ]
    const h3 = ws3.getRow(1)
    h3.height = 30
    h3.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } }
      cell.alignment = { horizontal: 'center', vertical: 'middle' }
      cell.border = {
        top: { style: 'thin' }, left: { style: 'thin' },
        bottom: { style: 'thin' }, right: { style: 'thin' },
      }
    })

    const now = new Date()
    const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
    const totalCards = cards.length
    const activeCards = cards.filter((c) => c.isActive).length
    const expiredCards = cards.filter((c) => c.expiryDate && new Date(c.expiryDate) < now).length
    const expiringSoon = cards.filter((c) => {
      if (!c.expiryDate) return false
      const dt = new Date(c.expiryDate)
      return dt >= now && dt < weekFromNow
    }).length

    const stats = [
      { metric: 'Total Kartu', value: totalCards },
      { metric: 'Kartu Aktif', value: activeCards },
      { metric: 'Kartu Nonaktif', value: totalCards - activeCards },
      { metric: 'Sudah Expired', value: expiredCards },
      { metric: 'Expiring ≤ 7 hari', value: expiringSoon },
      { metric: 'Total Views (semua kartu)', value: cards.reduce((s, c) => s + c.viewCount, 0) },
    ]
    stats.forEach((s) => {
      const r = ws3.addRow(s)
      r.eachCell((cell) => {
        cell.alignment = { horizontal: 'left', vertical: 'middle' }
        cell.border = {
          top: { style: 'hair' }, left: { style: 'hair' },
          bottom: { style: 'hair' }, right: { style: 'hair' },
        }
      })
      r.getCell(1).font = { bold: true }
    })

    // Generate buffer
    const buffer = await wb.xlsx.writeBuffer()

    const fileName = `Data-Customer-KND-${new Date().toISOString().split('T')[0]}.xlsx`
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    })
  } catch (e: any) {
    console.error('Export Excel error:', e)
    return NextResponse.json({ error: e.message || 'Gagal export Excel' }, { status: 500 })
  }
}
