'use client'

import { ImageIcon, Info, Smartphone, Monitor, Square, RectangleHorizontal } from 'lucide-react'

/**
 * Image size guide component - shown in product form.
 * Provides precise dimensions for each image type.
 */
export const PRODUCT_IMAGE_SPECS = {
  main: {
    label: 'Gambar Utama Produk',
    recommended: '800 × 800 px',
    minSize: '400 × 400 px',
    maxSize: '2000 × 2000 px',
    aspectRatio: '1:1 (square)',
    fileSize: 'Max 500 KB',
    format: 'JPG / PNG / WebP',
    description: 'Foto utama produk dengan background putih, fokus pada produk, pencahayaan merata.',
  },
  thumbnail: {
    label: 'Thumbnail (auto-generated)',
    recommended: '300 × 300 px',
    aspectRatio: '1:1',
    description: 'Otomatis di-resize dari gambar utama. Tampil di grid produk.',
  },
  gallery: {
    label: 'Galeri Tambahan',
    recommended: '800 × 800 px',
    aspectRatio: '1:1 (square) atau 4:3',
    description: 'Foto produk dari berbagai sudut. Maksimal 5 foto.',
  },
  banner: {
    label: 'Banner Kategori (opsional)',
    recommended: '1200 × 400 px',
    aspectRatio: '3:1 (panjang)',
    description: 'Untuk banner di header kategori.',
  },
  og: {
    label: 'Open Graph (untuk share WhatsApp/FB)',
    recommended: '1200 × 630 px',
    aspectRatio: '1.91:1',
    description: 'Otomatis di-crop dari gambar utama.',
  },
}

export function ImageSizeGuide() {
  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 space-y-3">
      <div className="flex items-start gap-2">
        <Info className="h-4 w-4 text-blue-600 flex-shrink-0 mt-0.5" />
        <div>
          <h4 className="font-bold text-sm text-blue-900">Panduan Ukuran Gambar Produk</h4>
          <p className="text-xs text-blue-700 mt-0.5">
            Upload gambar dengan ukuran presisi agar tampil proporsional di semua device.
          </p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-2">
        {/* Main image spec */}
        <div className="bg-white rounded-lg p-3 border border-blue-100">
          <div className="flex items-center gap-2 mb-2">
            <Square className="h-4 w-4 text-blue-600" />
            <span className="font-semibold text-xs text-gray-900">Gambar Utama</span>
            <span className="bg-blue-600 text-white text-[9px] px-1.5 py-0.5 rounded">WAJIB</span>
          </div>
          <div className="space-y-1 text-xs text-gray-700">
            <div className="flex justify-between">
              <span className="text-gray-500">Rekomendasi:</span>
              <span className="font-mono font-semibold">800 × 800 px</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Aspect Ratio:</span>
              <span className="font-mono">1:1 (square)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Min / Max:</span>
              <span className="font-mono">400px - 2000px</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">File size:</span>
              <span className="font-mono">Max 500 KB</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Format:</span>
              <span className="font-mono">JPG/PNG/WebP</span>
            </div>
          </div>
        </div>

        {/* Gallery spec */}
        <div className="bg-white rounded-lg p-3 border border-blue-100">
          <div className="flex items-center gap-2 mb-2">
            <RectangleHorizontal className="h-4 w-4 text-purple-600" />
            <span className="font-semibold text-xs text-gray-900">Galeri Tambahan</span>
            <span className="bg-gray-200 text-gray-700 text-[9px] px-1.5 py-0.5 rounded">OPSIONAL</span>
          </div>
          <div className="space-y-1 text-xs text-gray-700">
            <div className="flex justify-between">
              <span className="text-gray-500">Rekomendasi:</span>
              <span className="font-mono font-semibold">800 × 800 px</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Aspect Ratio:</span>
              <span className="font-mono">1:1 atau 4:3</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Jumlah:</span>
              <span className="font-mono">Maks 5 foto</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Total size:</span>
              <span className="font-mono">Max 2 MB</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tips */}
      <div className="bg-white rounded-lg p-3 border border-yellow-200">
        <h5 className="font-semibold text-xs text-yellow-900 mb-1.5 flex items-center gap-1">
          💡 Tips Foto Produk Profesional
        </h5>
        <ul className="text-[11px] text-gray-700 space-y-1 ml-4 list-disc">
          <li>Gunakan background putih polos (kertas/buatan)</li>
          <li>Pencahayaan merata — hindari bayangan tajam</li>
          <li>Produk fill 80% dari frame (jangan terlalu kecil)</li>
          <li>Sudut 45° dari atas untuk produk 3D, lurus untuk datar</li>
          <li>Resolusi tinggi agar tetap jelas saat di-zoom</li>
          <li>Kompres gambar di <a href="https://tinypng.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">tinypng.com</a> sebelum upload</li>
        </ul>
      </div>

      {/* Device preview */}
      <div className="bg-white rounded-lg p-3 border border-gray-200">
        <h5 className="font-semibold text-xs text-gray-900 mb-2 flex items-center gap-1">
          <Monitor className="h-3.5 w-3.5" /> <Smartphone className="h-3.5 w-3.5" /> Preview di Berbagai Device
        </h5>
        <div className="grid grid-cols-3 gap-2 text-[10px] text-gray-600">
          <div className="text-center">
            <div className="bg-gray-100 rounded p-2 mb-1">
              <div className="aspect-square bg-gradient-to-br from-blue-200 to-purple-200 rounded mx-auto" style={{ maxWidth: '100%' }} />
            </div>
            <div className="font-semibold">Mobile</div>
            <div className="text-gray-500">150×150px</div>
          </div>
          <div className="text-center">
            <div className="bg-gray-100 rounded p-2 mb-1">
              <div className="aspect-square bg-gradient-to-br from-blue-200 to-purple-200 rounded mx-auto" style={{ maxWidth: '80%' }} />
            </div>
            <div className="font-semibold">Tablet</div>
            <div className="text-gray-500">200×200px</div>
          </div>
          <div className="text-center">
            <div className="bg-gray-100 rounded p-2 mb-1">
              <div className="aspect-square bg-gradient-to-br from-blue-200 to-purple-200 rounded mx-auto" style={{ maxWidth: '60%' }} />
            </div>
            <div className="font-semibold">Desktop</div>
            <div className="text-gray-500">250×250px</div>
          </div>
        </div>
      </div>
    </div>
  )
}
