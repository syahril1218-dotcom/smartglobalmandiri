'use client'

import { useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface CategoryPillsProps {
  categories: Array<{ id: number; name: string; slug: string; _count?: { products: number } }>
  selected: number | 'all'
  onSelect: (id: number | 'all') => void
}

const CATEGORY_ICONS: Record<string, string> = {
  'telephone': '📞', 'pabx': '☎️', 'cctv': '📹', 'smarthome': '🏠', 'smart door': '🔑',
  'audio': '🔊', 'nursecall': '🚨', 'multimedia': '🎵', 'rumah': '🏡', 'fashion': '👕',
  'property': '🏢', 'pigura': '🖼️', 'pom': '⛽', 'olylife': '💊', 'pot': '🪴',
  'ceiling': '🌀', 'cookies': '🍪', 'rendang': '🍲', 'buku': '📚', 'conference': '🎤',
  'terapi': '💆', 'mebel': '🪑', 'laundry': '🧺', 'konveksi': '🎓', 'akuntansi': '📊',
  'seo': '🔍', 'konsultan': '💼', 'tanah': '🗺️', 'daster': '👗', 'compressor': '⚙️',
  'elevator': '🛗', 'roti': '🍞', 'vitalitas': '💪', 'stifin': '🧠', 'pt': '📑',
  'herbal': '🌿', 'paving': '🧱', 'sabun': '🧼', 'digital': '💻', 'shampoo': '🧴',
  'pempek': '🐟', 'listrik': '⚡', 'bumaclean': '🧽', 'toga': '🎓', 'hrd': '👤',
  'parfum': '🌸', 'kontraktor': '🏗️', 'sticker': '🎨', 'sewa': '🖥️', 'pajak': '💰',
  'jas': '🧥', 'kelas': '👨‍💻', 'kerjasama': '🤝', 'jet': '✈️', 'reparasi': '🔧',
  'kendaraan': '🛵', 'smart': '📱',
}

function getIcon(name: string): string {
  const lower = name.toLowerCase()
  for (const key in CATEGORY_ICONS) {
    if (lower.includes(key)) return CATEGORY_ICONS[key]
  }
  return '🛍️'
}

export function CategoryPills({ categories, selected, onSelect }: CategoryPillsProps) {
  const scrollRef = useRef<HTMLDivElement>(null)

  const scroll = (dir: 'left' | 'right') => {
    if (!scrollRef.current) return
    scrollRef.current.scrollBy({ left: dir === 'left' ? -300 : 300, behavior: 'smooth' })
  }

  return (
    <section className="container mx-auto px-4 py-3">
      <div className="bg-white rounded-xl p-3 shadow-sm">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wider">Kategori Produk</h2>
          <div className="hidden sm:flex gap-1">
            <button onClick={() => scroll('left')} className="h-6 w-6 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button onClick={() => scroll('right')} className="h-6 w-6 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div
          ref={scrollRef}
          className="flex gap-2 overflow-x-auto scrollbar-hide pb-1"
        >
          <button
            onClick={() => onSelect('all')}
            className={cn(
              'flex-shrink-0 flex flex-col items-center justify-center gap-1 p-2 rounded-lg border-2 min-w-[72px] transition-all',
              selected === 'all' ? 'border-brand bg-brand/5' : 'border-transparent hover:bg-gray-50'
            )}
          >
            <div className="h-10 w-10 rounded-full bg-gradient-brand flex items-center justify-center text-lg shadow">
              🛍️
            </div>
            <span className="text-[10px] text-gray-700 font-medium text-center leading-tight">Semua</span>
          </button>
          {categories.map(c => (
            <button
              key={c.id}
              onClick={() => onSelect(c.id)}
              className={cn(
                'flex-shrink-0 flex flex-col items-center justify-center gap-1 p-2 rounded-lg border-2 min-w-[72px] transition-all',
                selected === c.id ? 'border-brand bg-brand/5' : 'border-transparent hover:bg-gray-50'
              )}
            >
              <div className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center text-lg">
                {getIcon(c.name)}
              </div>
              <span className="text-[10px] text-gray-700 font-medium text-center leading-tight line-clamp-2 min-h-[24px]">
                {c.name}
              </span>
              {c._count && (
                <span className="text-[9px] text-gray-400">{c._count.products}</span>
              )}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
