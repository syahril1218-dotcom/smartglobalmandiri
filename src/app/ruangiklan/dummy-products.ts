// Dummy/contoh products untuk kategori yang TIDAK ada di katalog sgm-store
// (Fashion, Kecantikan, Lain-lain). Gambar diambil dari internet via image-search.
// Dipakai di /ruangiklan showcase sebagai contoh produk marketplace.

// Unified showcase item — dipakai di /ruangiklan gallery.
// source: 'sgm' (katalog sgm-store, link /produk/[slug]) |
//         'iklan' (user-submitted IklanProduk, link /ruangiklan/[slug]) |
//         'dummy' (contoh produk, link /ruangiklan/contoh/[slug])
export interface ShowcaseItem {
  id: string
  name: string
  slug: string
  price: number
  originalPrice?: number | null
  imageUrl: string | null
  category: string // telepon|nursecall|reparasi|rumah|fashion|kecantikan|lainlain
  toko: string
  lokasi: string
  isFeatured?: boolean
  isPremium?: boolean
  source: 'sgm' | 'iklan' | 'dummy'
  link: string // href card
  views?: number | null // iklan: viewCount (real). sgm/dummy: null
  sold?: number | null   // sgm: soldCount (real, label "terjual"). iklan/dummy: null
  createdAt?: string | Date   // tanggal input produk (untuk sort "Tanggal Input" di admin)
  priceLabel?: string | null  // CALL | Tanyakan | Diskusikan | Konsultasikan (null = pakai price)
  gscSubmittedAt?: string | Date | null // timestamp terakhir inspect di GSC (null = ✗ Belum, ada = ✓ Aktif)
  masterId?: string | null // Master-Slave antar website: non-null = slave (salinan dari master)
}

export interface DummyProduct {
  id: string
  name: string
  slug: string
  price: number
  originalPrice?: number | null
  imageUrl: string
  category: string // fashion | kecantikan | lainlain
  toko: string
  lokasi: string
  isFeatured?: boolean
  source: 'dummy'
}

const WA = '6282122154618'

function waLink(name: string, price: number) {
  return `https://wa.me/${WA}?text=${encodeURIComponent(`Halo Ka, saya mau info detail ${name} (${new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(price)})`)}`
}

export const DUMMY_PRODUCTS: DummyProduct[] = [
  // === FASHION ===
  { id: 'd-fash-1', name: 'Kaos Polos Premium Pria', slug: 'kaos-polos-premium-pria', price: 89000, originalPrice: 120000, imageUrl: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/25c54b512a5f.jpg', category: 'fashion', toko: 'Fashion Hub ID', lokasi: 'Bandung', isFeatured: true, source: 'dummy' },
  { id: 'd-fash-2', name: 'Kemeja Flanel Wanita Elegan', slug: 'kemeja-flanel-wanita-elegan', price: 145000, imageUrl: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/09028370f492.jpg', category: 'fashion', toko: 'Fashion Hub ID', lokasi: 'Bandung', source: 'dummy' },
  { id: 'd-fash-3', name: 'Sneakers Casual Sport Unisex', slug: 'sneakers-casual-sport-unisex', price: 299000, originalPrice: 399000, imageUrl: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/fa0a7f119b8f.jpg', category: 'fashion', toko: 'Step Store', lokasi: 'Jakarta', isFeatured: true, source: 'dummy' },
  { id: 'd-fash-4', name: 'Tas Selempang Canvas Anti Air', slug: 'tas-selempang-canvas-anti-air', price: 179000, imageUrl: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/967048ab1bc7.jpg', category: 'fashion', toko: 'Step Store', lokasi: 'Jakarta', source: 'dummy' },

  // === KECANTIKAN ===
  { id: 'd-kec-1', name: 'Serum Vitamin C Brightening 20ml', slug: 'serum-vitamin-c-brightening-20ml', price: 125000, originalPrice: 169000, imageUrl: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/0a24501280fa.jpg', category: 'kecantikan', toko: 'Glow Beauty', lokasi: 'Surabaya', isFeatured: true, source: 'dummy' },
  { id: 'd-kec-2', name: 'Lipstik Matte Tahan Lama 24 Jam', slug: 'lipstik-matte-tahan-lama-24-jam', price: 65000, imageUrl: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/6f74be678a42.jpg', category: 'kecantikan', toko: 'Glow Beauty', lokasi: 'Surabaya', source: 'dummy' },
  { id: 'd-kec-3', name: 'Paket Skincare Glow Routine 5in1', slug: 'paket-skincare-glow-routine-5in1', price: 289000, originalPrice: 350000, imageUrl: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/7cf13fa80920.jpg', category: 'kecantikan', toko: 'Glow Beauty', lokasi: 'Surabaya', isFeatured: true, source: 'dummy' },
  { id: 'd-kec-4', name: 'Masker Wajah Organik Organik 10pcs', slug: 'masker-wajah-organik-10pcs', price: 35000, imageUrl: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/13fbb1495abb.jpg', category: 'kecantikan', toko: 'Naturals Co', lokasi: 'Yogyakarta', source: 'dummy' },

  // === REPARASI ===
  { id: 'd-rep-1', name: 'Jasa Service Telepon Panasonic', slug: 'jasa-service-telepon-panasonic', price: 150000, imageUrl: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/153dec087f49.webp', category: 'reparasi', toko: 'SGM Service Center', lokasi: 'Jakarta', isFeatured: true, source: 'dummy' },
  { id: 'd-rep-2', name: 'Jasa Perbaikan PABX & Intercom', slug: 'jasa-perbaikan-pabx-intercom', price: 250000, imageUrl: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/0c9b9450dfff.png', category: 'reparasi', toko: 'SGM Service Center', lokasi: 'Jakarta', source: 'dummy' },
  { id: 'd-rep-3', name: 'Jasa Instalasi & Service CCTV', slug: 'jasa-instalasi-service-cctv', price: 350000, originalPrice: 450000, imageUrl: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/93e9f79f045b.jpg', category: 'reparasi', toko: 'SGM Service Center', lokasi: 'Bekasi', isFeatured: true, source: 'dummy' },
  { id: 'd-rep-4', name: 'Jasa Reparasi Smarthome & Door Lock', slug: 'jasa-reparasi-smarthome-door-lock', price: 200000, imageUrl: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/e791054281e0.jpg', category: 'reparasi', toko: 'SGM Service Center', lokasi: 'Bekasi', source: 'dummy' },

  // === LAIN-LAIN ===
  { id: 'd-ll-1', name: 'Powerbank 20000mAh Fast Charging', slug: 'powerbank-20000mah-fast-charging', price: 199000, originalPrice: 259000, imageUrl: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/de5df2de497f.jpg', category: 'lainlain', toko: 'Gadget Mart', lokasi: 'Jakarta', isFeatured: true, source: 'dummy' },
  { id: 'd-ll-2', name: 'Smartwatch Fitness Tracker IP68', slug: 'smartwatch-fitness-tracker-ip68', price: 349000, originalPrice: 499000, imageUrl: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/7ef5087777c2.jpeg', category: 'lainlain', toko: 'Gadget Mart', lokasi: 'Jakarta', isFeatured: true, source: 'dummy' },
  { id: 'd-ll-3', name: 'Botol Minum Thermal Vacuum 500ml', slug: 'botol-minum-thermal-vacuum-500ml', price: 79000, imageUrl: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/1c83d406a7f1.jpg', category: 'lainlain', toko: 'Home Needs', lokasi: 'Tangerang', source: 'dummy' },
  { id: 'd-ll-4', name: 'Lampu Meja LED Touch Dimmer', slug: 'lampu-meja-led-touch-dimmer', price: 119000, imageUrl: 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/53fb4628b128.jpg', category: 'lainlain', toko: 'Home Needs', lokasi: 'Tangerang', source: 'dummy' },
]

export { waLink }
