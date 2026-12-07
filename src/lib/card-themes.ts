/**
 * Theme & Font definitions for Digital Card
 * Pusat konfigurasi — dipakai di admin form, card-client, OG image, dan marketing page
 */

export interface ThemeDef {
  value: string
  label: string
  desc: string
  bg: string // gradient classes atau hex
  bgSolid?: string // kalau bukan gradient
  accent: string
  textColor: 'white' | 'dark' // default text color untuk tema
  preview: { bg: string; accent: string } // untuk preview box
}

export const THEMES: ThemeDef[] = [
  {
    value: 'navy',
    label: 'Navy Gold',
    desc: 'Biru navy + emas — formal & elegan',
    bg: 'from-slate-900 via-blue-900 to-indigo-900',
    accent: 'from-amber-400 to-yellow-500',
    textColor: 'white',
    preview: { bg: '#1e3a8a', accent: '#fbbf24' },
  },
  {
    value: 'gold',
    label: 'Gold Luxury',
    desc: 'Amber + kuning — mewah & warm',
    bg: 'from-amber-900 via-yellow-800 to-orange-900',
    accent: 'from-yellow-300 to-amber-400',
    textColor: 'white',
    preview: { bg: '#92400e', accent: '#fcd34d' },
  },
  {
    value: 'dark',
    label: 'Dark Cyan',
    desc: 'Hitam + cyan — modern tech',
    bg: 'from-gray-900 via-zinc-900 to-black',
    accent: 'from-cyan-400 to-blue-500',
    textColor: 'white',
    preview: { bg: '#000000', accent: '#06b6d4' },
  },
  {
    value: 'gradient',
    label: 'Pink Rose',
    desc: 'Pink + rose — feminim & soft',
    bg: 'from-purple-900 via-pink-800 to-rose-900',
    accent: 'from-pink-300 to-rose-400',
    textColor: 'white',
    preview: { bg: '#9d174d', accent: '#f9a8d4' },
  },
  {
    value: 'gold-lux',
    label: 'Gold Luxe',
    desc: 'Hitam + emas mewah — premium executive',
    bg: 'from-black via-amber-950 to-yellow-900',
    accent: 'from-yellow-400 to-amber-500',
    textColor: 'white',
    preview: { bg: '#1c1917', accent: '#facc15' },
  },
  {
    value: 'rose',
    label: 'Rose Quartz',
    desc: 'Pink soft + rose — feminim elegan',
    bg: 'from-rose-900 via-pink-800 to-fuchsia-900',
    accent: 'from-rose-300 to-pink-400',
    textColor: 'white',
    preview: { bg: '#881337', accent: '#fda4af' },
  },
  {
    value: 'ocean',
    label: 'Ocean Blue',
    desc: 'Biru laut + cyan — fresh & profesional',
    bg: 'from-cyan-900 via-blue-900 to-indigo-900',
    accent: 'from-cyan-300 to-blue-400',
    textColor: 'white',
    preview: { bg: '#164e63', accent: '#67e8f9' },
  },
  {
    value: 'sunset',
    label: 'Sunset Orange',
    desc: 'Oranye + ungu sunset — warm & energik',
    bg: 'from-orange-900 via-red-900 to-purple-900',
    accent: 'from-orange-300 to-amber-400',
    textColor: 'white',
    preview: { bg: '#7c2d12', accent: '#fdba74' },
  },
  {
    value: 'forest',
    label: 'Forest Green',
    desc: 'Hijau hutan + lime — natural & fresh',
    bg: 'from-emerald-900 via-green-900 to-lime-900',
    accent: 'from-lime-300 to-emerald-400',
    textColor: 'white',
    preview: { bg: '#064e3b', accent: '#bef264' },
  },
  {
    value: 'midnight',
    label: 'Midnight Purple',
    desc: 'Ungu gelap + violet — misterius & elegan',
    bg: 'from-purple-950 via-violet-900 to-indigo-950',
    accent: 'from-violet-300 to-purple-400',
    textColor: 'white',
    preview: { bg: '#2e1065', accent: '#c4b5fd' },
  },
  {
    value: 'ivory',
    label: 'Ivory Cream',
    desc: 'Cream + gold — classic & vintage',
    bg: 'from-amber-50 via-yellow-50 to-orange-100',
    accent: 'from-amber-500 to-yellow-600',
    textColor: 'dark',
    preview: { bg: '#fef3c7', accent: '#d97706' },
  },
  {
    value: 'cobalt',
    label: 'Cobalt Steel',
    desc: 'Biru cobalt + silver — corporate & modern',
    bg: 'from-slate-800 via-blue-900 to-slate-900',
    accent: 'from-slate-300 to-blue-400',
    textColor: 'white',
    preview: { bg: '#1e293b', accent: '#cbd5e1' },
  },
  {
    value: 'sand',
    label: 'Sand Beige',
    desc: 'Beige + brown — natural & earthy',
    bg: 'from-amber-100 via-orange-100 to-amber-200',
    accent: 'from-orange-600 to-amber-700',
    textColor: 'dark',
    preview: { bg: '#fed7aa', accent: '#c2410c' },
  },
  {
    value: 'charcoal',
    label: 'Charcoal Mono',
    desc: 'Abu-abu + white — minimalist & clean',
    bg: 'from-gray-800 via-zinc-800 to-gray-900',
    accent: 'from-gray-100 to-white',
    textColor: 'white',
    preview: { bg: '#27272a', accent: '#f4f4f5' },
  },
  {
    value: 'sakura',
    label: 'Sakura Pink',
    desc: 'Pink soft + cherry — feminim Jepang',
    bg: 'from-pink-50 via-rose-100 to-pink-200',
    accent: 'from-pink-500 to-rose-600',
    textColor: 'dark',
    preview: { bg: '#fce7f3', accent: '#db2777' },
  },
  {
    value: 'emerald',
    label: 'Emerald Mint',
    desc: 'Hijau emerald + gold — luxury natural',
    bg: 'from-emerald-900 via-teal-900 to-green-950',
    accent: 'from-yellow-300 to-amber-400',
    textColor: 'white',
    preview: { bg: '#064e3b', accent: '#fde047' },
  },
  {
    value: 'custom',
    label: '🎨 Custom Color',
    desc: 'Pilih warna background + accent sendiri — text auto-adjust',
    bg: '',
    accent: '',
    textColor: 'white',
    preview: { bg: '#0f172a', accent: '#fbbf24' },
  },
]

export interface FontDef {
  value: string
  label: string
  desc: string
  googleFontsUrl: string // untuk load di layout/card
  fontFamily: string // CSS font-family value
  sample: string // text preview
}

export const FONTS: FontDef[] = [
  {
    value: 'inter',
    label: 'Inter',
    desc: 'Modern sans-serif, clean & professional (default)',
    googleFontsUrl: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap',
    fontFamily: '"Inter", system-ui, -apple-system, sans-serif',
    sample: 'Aa Bb Cc 123',
  },
  {
    value: 'poppins',
    label: 'Poppins',
    desc: 'Geometric sans-serif, friendly & modern',
    googleFontsUrl: 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap',
    fontFamily: '"Poppins", system-ui, sans-serif',
    sample: 'Aa Bb Cc 123',
  },
  {
    value: 'playfair',
    label: 'Playfair Display',
    desc: 'Elegant serif, mewah & klasik',
    googleFontsUrl: 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700;800;900&display=swap',
    fontFamily: '"Playfair Display", Georgia, serif',
    sample: 'Aa Bb Cc 123',
  },
  {
    value: 'montserrat',
    label: 'Montserrat',
    desc: 'Versatile sans-serif, korporat & clean',
    googleFontsUrl: 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap',
    fontFamily: '"Montserrat", system-ui, sans-serif',
    sample: 'Aa Bb Cc 123',
  },
  {
    value: 'roboto',
    label: 'Roboto',
    desc: 'Sans-serif Google, readable & netral',
    googleFontsUrl: 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700;900&display=swap',
    fontFamily: '"Roboto", system-ui, sans-serif',
    sample: 'Aa Bb Cc 123',
  },
  {
    value: 'oswald',
    label: 'Oswald',
    desc: 'Condensed sans-serif, bold & impactful',
    googleFontsUrl: 'https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600;700&display=swap',
    fontFamily: '"Oswald", system-ui, sans-serif',
    sample: 'Aa Bb Cc 123',
  },
  {
    value: 'lora',
    label: 'Lora',
    desc: 'Serif modern, elegan & readable',
    googleFontsUrl: 'https://fonts.googleapis.com/css2?family=Lora:wght@400;500;600;700&display=swap',
    fontFamily: '"Lora", Georgia, serif',
    sample: 'Aa Bb Cc 123',
  },
  {
    value: 'raleway',
    label: 'Raleway',
    desc: 'Elegant sans-serif, tipis & sophisticated',
    googleFontsUrl: 'https://fonts.googleapis.com/css2?family=Raleway:wght@400;500;600;700;800&display=swap',
    fontFamily: '"Raleway", system-ui, sans-serif',
    sample: 'Aa Bb Cc 123',
  },
  {
    value: 'merriweather',
    label: 'Merriweather',
    desc: 'Serif classic, formal & berwibawa',
    googleFontsUrl: 'https://fonts.googleapis.com/css2?family=Merriweather:wght@400;700;900&display=swap',
    fontFamily: '"Merriweather", Georgia, serif',
    sample: 'Aa Bb Cc 123',
  },
  {
    value: 'nunito',
    label: 'Nunito',
    desc: 'Rounded sans-serif, friendly & soft',
    googleFontsUrl: 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;500;600;700;800&display=swap',
    fontFamily: '"Nunito", system-ui, sans-serif',
    sample: 'Aa Bb Cc 123',
  },
  {
    value: 'josefin',
    label: 'Josefin Sans',
    desc: 'Geometric sans-serif, stylish & elegant',
    googleFontsUrl: 'https://fonts.googleapis.com/css2?family=Josefin+Sans:wght@400;500;600;700&display=swap',
    fontFamily: '"Josefin Sans", system-ui, sans-serif',
    sample: 'Aa Bb Cc 123',
  },
  {
    value: 'cormorant',
    label: 'Cormorant Garamond',
    desc: 'Serif luxury, mewah & vintage',
    googleFontsUrl: 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&display=swap',
    fontFamily: '"Cormorant Garamond", Georgia, serif',
    sample: 'Aa Bb Cc 123',
  },
]

export function getThemeByValue(value: string): ThemeDef | undefined {
  return THEMES.find(t => t.value === value)
}

export function getFontByValue(value: string): FontDef | undefined {
  return FONTS.find(f => f.value === value)
}
