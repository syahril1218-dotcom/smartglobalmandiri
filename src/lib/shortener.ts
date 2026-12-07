/**
 * Generate short URL menggunakan TinyURL API (gratis, tanpa auth)
 * Mendukung custom back-half (alias) via TinyURL public API
 * Fallback ke is.gd / cleanuri kalau TinyURL gagal
 *
 * Timeout: 3 detik per fallback (total max 9 detik) — supaya tidak timeout di Vercel (10s limit)
 *
 * @param longUrl URL asli yang mau dipendekkan
 * @param backHalf (opsional) custom alias, misal "sri-ningsih" → tinyurl.com/sri-ningsih
 * @returns short URL string, atau null kalau gagal
 */
export async function generateShortUrl(longUrl: string, backHalf?: string): Promise<string | null> {
  // Sanitize back-half: lowercase, hapus karakter non-alphanumeric kecuali dash
  const cleanBackHalf = backHalf
    ? backHalf.toLowerCase().replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 30)
    : null

  // Try TinyURL first — dengan custom alias kalau ada (timeout 3 detik)
  try {
    let tinyurlEndpoint: string
    if (cleanBackHalf) {
      tinyurlEndpoint = `https://tinyurl.com/api-create.php?url=${encodeURIComponent(longUrl)}&alias=${encodeURIComponent(cleanBackHalf)}`
    } else {
      tinyurlEndpoint = `https://tinyurl.com/api-create.php?url=${encodeURIComponent(longUrl)}`
    }
    const res = await fetch(tinyurlEndpoint, {
      method: 'GET',
      headers: { 'User-Agent': 'SGM-Store/1.0' },
      signal: AbortSignal.timeout(3000),
    })
    if (res.ok) {
      const text = await res.text()
      const match = text.match(/https?:\/\/[^\s]+/)
      if (match && match[0].startsWith('http')) {
        return match[0].trim()
      }
    }
  } catch (e) {
    console.error('TinyURL failed:', e)
  }

  // Fallback: is.gd (support custom short url juga, timeout 3 detik)
  try {
    let isgdEndpoint: string
    if (cleanBackHalf) {
      isgdEndpoint = `https://is.gd/create.php?format=simple&url=${encodeURIComponent(longUrl)}&shorturl=${encodeURIComponent(cleanBackHalf)}`
    } else {
      isgdEndpoint = `https://is.gd/create.php?format=simple&url=${encodeURIComponent(longUrl)}`
    }
    const res = await fetch(isgdEndpoint, {
      method: 'GET',
      headers: { 'User-Agent': 'SGM-Store/1.0' },
      signal: AbortSignal.timeout(3000),
    })
    if (res.ok) {
      const text = await res.text()
      if (text.startsWith('http')) {
        return text.trim()
      }
      // is.gd return error message kalau alias dipakai — fallback ke random
      if (text.includes('already') || text.includes('taken')) {
        const fallbackRes = await fetch(`https://is.gd/create.php?format=simple&url=${encodeURIComponent(longUrl)}`, {
          method: 'GET',
          headers: { 'User-Agent': 'SGM-Store/1.0' },
          signal: AbortSignal.timeout(3000),
        })
        if (fallbackRes.ok) {
          const fallbackText = await fallbackRes.text()
          if (fallbackText.startsWith('http')) return fallbackText.trim()
        }
      }
    }
  } catch (e) {
    console.error('is.gd failed:', e)
  }

  // Fallback: cleanuri (tidak support custom alias, timeout 3 detik)
  try {
    const res = await fetch('https://cleanuri.com/api/v1/shorten', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `url=${encodeURIComponent(longUrl)}`,
      signal: AbortSignal.timeout(3000),
    })
    if (res.ok) {
      const data = await res.json()
      if (data.result_url) {
        return data.result_url
      }
    }
  } catch (e) {
    console.error('cleanuri failed:', e)
  }

  return null
}

