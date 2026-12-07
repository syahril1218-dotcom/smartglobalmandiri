/** Telegram Bot API wrapper. */
import { db } from '../db'

export async function getTelegramConfig() {
  const token = await db.setting.findUnique({ where: { key: 'telegram_bot_token' } })
  return {
    token: token?.value || '',
    enabled: !!token?.value,
  }
}

export async function sendTelegramMessage(chatId: string, text: string, imageUrl?: string): Promise<{ ok: boolean; error?: string }> {
  const { token } = await getTelegramConfig()
  if (!token) return { ok: false, error: 'Telegram bot token not configured' }

  try {
    let url: string
    let body: any

    if (imageUrl) {
      url = `https://api.telegram.org/bot${token}/sendPhoto`
      body = JSON.stringify({
        chat_id: chatId,
        photo: imageUrl,
        caption: text,
        parse_mode: 'HTML',
      })
    } else {
      url = `https://api.telegram.org/bot${token}/sendMessage`
      body = JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: false,
      })
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    })
    const data = await res.json()
    if (!data.ok) return { ok: false, error: data.description || 'Telegram API error' }
    return { ok: true }
  } catch (e: any) {
    return { ok: false, error: e.message }
  }
}

export async function getTelegramUpdates(): Promise<any[]> {
  const { token } = await getTelegramConfig()
  if (!token) return []
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/getUpdates?offset=-100`)
    const data = await res.json()
    return data.ok ? data.result : []
  } catch {
    return []
  }
}

export async function setTelegramWebhook(url: string): Promise<boolean> {
  const { token } = await getTelegramConfig()
  if (!token) return false
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    })
    const data = await res.json()
    return data.ok
  } catch {
    return false
  }
}
