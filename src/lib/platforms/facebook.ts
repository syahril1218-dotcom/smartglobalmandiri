/** Facebook Graph API wrapper for posting to a Page. */
import { db } from '../db'

export async function getFacebookConfig() {
  const [token, pageId] = await Promise.all([
    db.setting.findUnique({ where: { key: 'facebook_page_token' } }),
    db.setting.findUnique({ where: { key: 'facebook_page_id' } }),
  ])
  return {
    token: token?.value || '',
    pageId: pageId?.value || '',
    enabled: !!token?.value && !!pageId?.value,
  }
}

export async function postToFacebook(message: string, imageUrl?: string): Promise<{ ok: boolean; error?: string; postId?: string }> {
  const { token, pageId, enabled } = await getFacebookConfig()
  if (!enabled) return { ok: false, error: 'Facebook Page not configured' }

  try {
    let url: string
    let body: any

    if (imageUrl) {
      url = `https://graph.facebook.com/v18.0/${pageId}/photos`
      body = new URLSearchParams({
        access_token: token,
        url: imageUrl,
        caption: message,
      })
    } else {
      url = `https://graph.facebook.com/v18.0/${pageId}/feed`
      body = new URLSearchParams({
        access_token: token,
        message,
      })
    }

    const res = await fetch(url, {
      method: 'POST',
      body,
    })
    const data = await res.json()
    if (!res.ok) return { ok: false, error: data.error?.message || 'Facebook API error' }
    return { ok: true, postId: data.id || data.post_id }
  } catch (e: any) {
    return { ok: false, error: e.message }
  }
}
