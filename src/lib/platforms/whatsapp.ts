/** WhatsApp Cloud API wrapper (Meta Graph API). */
import { db } from '../db'

export async function getWhatsAppConfig() {
  const [token, phoneId, number] = await Promise.all([
    db.setting.findUnique({ where: { key: 'whatsapp_api_token' } }),
    db.setting.findUnique({ where: { key: 'whatsapp_phone_id' } }),
    db.setting.findUnique({ where: { key: 'whatsapp_number' } }),
  ])
  return {
    token: token?.value || '',
    phoneId: phoneId?.value || '',
    number: number?.value || '',
    enabled: !!token?.value && !!phoneId?.value,
  }
}

/**
 * Send a WhatsApp message via Cloud API.
 * Phone format: 62xxx (no plus, no leading zero).
 */
export async function sendWhatsAppMessage(
  phone: string,
  text: string,
  imageUrl?: string
): Promise<{ ok: boolean; error?: string }> {
  const { token, phoneId, enabled } = await getWhatsAppConfig()
  if (!enabled) {
    return { ok: false, error: 'WhatsApp Cloud API not configured' }
  }
  const cleanPhone = phone.replace(/[^\d]/g, '').replace(/^0/, '62')

  try {
    const url = `https://graph.facebook.com/v18.0/${phoneId}/messages`
    let body: any

    if (imageUrl) {
      body = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: cleanPhone,
        type: 'image',
        image: { link: imageUrl, caption: text },
      }
    } else {
      body = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: cleanPhone,
        type: 'text',
        text: { body: text },
      }
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })
    const data = await res.json()
    if (!res.ok) return { ok: false, error: data.error?.message || 'WhatsApp API error' }
    return { ok: true }
  } catch (e: any) {
    return { ok: false, error: e.message }
  }
}

/**
 * Generate a wa.me deep link (works without API — opens WhatsApp with pre-filled text).
 */
export function waMeLink(phone: string, text: string): string {
  const cleanPhone = phone.replace(/[^\d]/g, '').replace(/^0/, '62')
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`
}
