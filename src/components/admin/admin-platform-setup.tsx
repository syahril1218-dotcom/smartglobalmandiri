'use client'

import { useEffect, useState } from 'react'
import {
  MessageCircle, Send, Facebook, Instagram, CheckCircle2, XCircle, Loader2,
  ExternalLink, Copy, Check, Info, Zap, Settings as SettingsIcon, ChevronDown,
  ChevronRight, BookOpen, Video, Phone
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'

type Platform = 'telegram' | 'whatsapp' | 'facebook' | 'instagram'

interface PlatformStatus {
  configured: boolean
  tested: boolean
  testResult?: { ok: boolean; message: string }
}

export function AdminPlatformSetup() {
  const [settings, setSettings] = useState<Record<string, string>>({})
  const [expanded, setExpanded] = useState<Platform | null>('telegram')
  const [testing, setTesting] = useState<Platform | null>(null)
  const [statuses, setStatuses] = useState<Record<Platform, PlatformStatus>>({
    telegram: { configured: false, tested: false },
    whatsapp: { configured: false, tested: false },
    facebook: { configured: false, tested: false },
    instagram: { configured: false, tested: false },
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch('/api/settings').then(r => r.json()).then(d => {
      const map: Record<string, string> = {}
      for (const s of d.settings || []) map[s.key] = s.value
      setSettings(map)
      // Update statuses
      setStatuses({
        telegram: { configured: !!map.telegram_bot_token, tested: false },
        whatsapp: { configured: !!map.whatsapp_api_token && !!map.whatsapp_phone_id, tested: false },
        facebook: { configured: !!map.facebook_page_token && !!map.facebook_page_id, tested: false },
        instagram: { configured: !!map.facebook_page_token, tested: false },
      })
    })
  }, [])

  const update = (key: string, value: string) => {
    setSettings(prev => ({ ...prev, [key]: value }))
  }

  const saveAll = async () => {
    setSaving(true)
    try {
      const arr = Object.entries(settings).map(([key, value]) => ({ key, value }))
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings: arr }),
      })
      if (!res.ok) throw new Error('Gagal')
      toast.success('Pengaturan disimpan!')
      // Re-check status
      setStatuses({
        telegram: { configured: !!settings.telegram_bot_token, tested: false },
        whatsapp: { configured: !!settings.whatsapp_api_token && !!settings.whatsapp_phone_id, tested: false },
        facebook: { configured: !!settings.facebook_page_token && !!settings.facebook_page_id, tested: false },
        instagram: { configured: !!settings.facebook_page_token, tested: false },
      })
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSaving(false)
    }
  }

  const testPlatform = async (platform: Platform) => {
    setTesting(platform)
    try {
      const res = await fetch(`/api/platforms/test?platform=${platform}`)
      const data = await res.json()
      setStatuses(prev => ({
        ...prev,
        [platform]: { configured: prev[platform].configured, tested: true, testResult: data },
      }))
      if (data.ok) toast.success(`${platform}: ${data.message}`)
      else toast.error(`${platform}: ${data.message}`)
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setTesting(null)
    }
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-700 text-white rounded-xl p-4 shadow-sm">
        <h2 className="font-bold text-lg flex items-center gap-2">
          <BookOpen className="h-5 w-5" /> Setup Platform Media Sosial
        </h2>
        <p className="text-xs opacity-90 mt-1">
          Panduan lengkap untuk menghubungkan WhatsApp, Telegram, Facebook, dan Instagram.
          Ikuti langkah-langkah di bawah, lalu klik "Test Connection" untuk verifikasi.
        </p>
      </div>

      {/* Platform cards */}
      <div className="space-y-2">
        <PlatformCard
          platform="telegram"
          title="Telegram Bot"
          subtitle="GRATIS · Termudah · 5 menit setup"
          icon={<Send className="h-5 w-5" />}
          color="sky"
          status={statuses.telegram}
          expanded={expanded === 'telegram'}
          onToggle={() => setExpanded(expanded === 'telegram' ? null : 'telegram')}
          testing={testing === 'telegram'}
          onTest={() => testPlatform('telegram')}
        >
          <TelegramSetupGuide settings={settings} update={update} />
        </PlatformCard>

        <PlatformCard
          platform="whatsapp"
          title="WhatsApp Business Cloud API"
          subtitle="GRATIS · Meta official · Butuh verifikasi bisnis"
          icon={<MessageCircle className="h-5 w-5" />}
          color="green"
          status={statuses.whatsapp}
          expanded={expanded === 'whatsapp'}
          onToggle={() => setExpanded(expanded === 'whatsapp' ? null : 'whatsapp')}
          testing={testing === 'whatsapp'}
          onTest={() => testPlatform('whatsapp')}
        >
          <WhatsAppSetupGuide settings={settings} update={update} />
        </PlatformCard>

        <PlatformCard
          platform="facebook"
          title="Facebook Page"
          subtitle="GRATIS · Untuk posting broadcast ke Facebook Page"
          icon={<Facebook className="h-5 w-5" />}
          color="blue"
          status={statuses.facebook}
          expanded={expanded === 'facebook'}
          onToggle={() => setExpanded(expanded === 'facebook' ? null : 'facebook')}
          testing={testing === 'facebook'}
          onTest={() => testPlatform('facebook')}
        >
          <FacebookSetupGuide settings={settings} update={update} />
        </PlatformCard>

        <PlatformCard
          platform="instagram"
          title="Instagram Business"
          subtitle="GRATIS · Cross-post via Facebook (IG harus Business account)"
          icon={<Instagram className="h-5 w-5" />}
          color="purple"
          status={statuses.instagram}
          expanded={expanded === 'instagram'}
          onToggle={() => setExpanded(expanded === 'instagram' ? null : 'instagram')}
          testing={testing === 'instagram'}
          onTest={() => testPlatform('instagram')}
        >
          <InstagramSetupGuide settings={settings} update={update} />
        </PlatformCard>
      </div>

      {/* Save bar */}
      <div className="sticky bottom-3 bg-white rounded-xl p-3 shadow-lg border-2 border-blue-500 flex items-center justify-between">
        <div className="text-xs text-gray-600 flex items-center gap-2">
          <Info className="h-3.5 w-3.5" />
          Simpan setelah mengisi token, lalu klik "Test" untuk verifikasi
        </div>
        <Button onClick={saveAll} disabled={saving} className="bg-blue-600 hover:bg-blue-700 text-white">
          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <SettingsIcon className="h-4 w-4 mr-1" />}
          Simpan Pengaturan
        </Button>
      </div>
    </div>
  )
}

// ============= PLATFORM CARD WRAPPER =============
function PlatformCard({ platform, title, subtitle, icon, color, status, expanded, onToggle, testing, onTest, children }: any) {
  const colorMap: Record<string, string> = {
    sky: 'bg-sky-500', green: 'bg-green-500', blue: 'bg-blue-600', purple: 'bg-purple-600'
  }
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full p-4 flex items-center gap-3 hover:bg-gray-50 transition-colors"
      >
        <div className={cn('h-10 w-10 rounded-lg flex items-center justify-center text-white flex-shrink-0', colorMap[color])}>
          {icon}
        </div>
        <div className="flex-1 text-left">
          <div className="font-bold text-sm text-gray-900">{title}</div>
          <div className="text-[11px] text-gray-500">{subtitle}</div>
        </div>
        {/* Status badge */}
        <div className="flex-shrink-0">
          {!status.configured ? (
            <span className="bg-gray-100 text-gray-500 text-[10px] font-bold px-2 py-1 rounded">NOT SETUP</span>
          ) : status.tested && status.testResult?.ok ? (
            <span className="bg-green-100 text-green-700 text-[10px] font-bold px-2 py-1 rounded flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" /> CONNECTED
            </span>
          ) : status.tested && !status.testResult?.ok ? (
            <span className="bg-red-100 text-red-700 text-[10px] font-bold px-2 py-1 rounded flex items-center gap-1">
              <XCircle className="h-3 w-3" /> FAILED
            </span>
          ) : (
            <span className="bg-yellow-100 text-yellow-700 text-[10px] font-bold px-2 py-1 rounded">CONFIGURED</span>
          )}
        </div>
        {expanded ? <ChevronDown className="h-4 w-4 text-gray-400" /> : <ChevronRight className="h-4 w-4 text-gray-400" />}
      </button>
      {expanded && (
        <div className="border-t bg-gray-50 p-4">
          {children}
          <div className="mt-4 flex justify-end">
            <Button onClick={onTest} disabled={testing || !status.configured} size="sm" className="bg-blue-600 hover:bg-blue-700 text-white">
              {testing ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Zap className="h-3 w-3 mr-1" />}
              Test Connection
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

// ============= TELEGRAM SETUP GUIDE =============
function TelegramSetupGuide({ settings, update }: any) {
  return (
    <div className="space-y-3">
      <div className="bg-sky-50 border border-sky-200 rounded-lg p-3">
        <h4 className="font-bold text-xs text-sky-900 mb-2 flex items-center gap-1">
          📋 Langkah-langkah Setup Telegram Bot (5 menit)
        </h4>
        <ol className="text-[11px] text-sky-800 space-y-1.5 ml-4 list-decimal">
          <li>Buka Telegram, cari <a href="https://t.me/BotFather" target="_blank" rel="noopener noreferrer" className="underline font-semibold inline-flex items-center gap-0.5">@BotFather <ExternalLink className="h-2.5 w-2.5" /></a></li>
          <li>Kirim perintah <code className="bg-sky-100 px-1 rounded">/newbot</code></li>
          <li>Masukkan nama bot: <code className="bg-sky-100 px-1 rounded">SGM Store Bot</code> (atau sesuai selera)</li>
          <li>Masukkan username bot (harus akhiran "bot"): <code className="bg-sky-100 px-1 rounded">sgm_store_bot</code></li>
          <li>BotFather akan memberi <strong>API Token</strong> — copy token tersebut</li>
          <li>Untuk dapat Chat ID: buka <a href="https://t.me/userinfobot" target="_blank" rel="noopener noreferrer" className="underline inline-flex items-center gap-0.5">@userinfobot <ExternalLink className="h-2.5 w-2.5" /></a> dan klik Start, atau kirim pesan ke bot lalu buka <code className="bg-sky-100 px-1 rounded">https://api.telegram.org/bot[TOKEN]/getUpdates</code></li>
          <li>Paste token & chat ID di bawah, klik "Simpan", lalu "Test Connection"</li>
        </ol>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">Bot Token *</Label>
          <Input
            type="password"
            value={settings.telegram_bot_token || ''}
            onChange={(e) => update('telegram_bot_token', e.target.value)}
            placeholder="123456789:ABCdef..."
            className="mt-1 font-mono text-xs"
          />
        </div>
        <div>
          <Label className="text-xs">Chat ID (untuk broadcast)</Label>
          <Input
            value={settings.telegram_chat_id || ''}
            onChange={(e) => update('telegram_chat_id', e.target.value)}
            placeholder="-1001234567890 atau 123456789"
            className="mt-1 font-mono text-xs"
          />
        </div>
      </div>
      <p className="text-[10px] text-gray-500">
        💡 Chat ID "-100xxx" = grup/channel. Tanpa "-" = private chat user. Broadcast akan dikirim ke Chat ID ini.
      </p>
    </div>
  )
}

// ============= WHATSAPP SETUP GUIDE =============
function WhatsAppSetupGuide({ settings, update }: any) {
  return (
    <div className="space-y-3">
      <div className="bg-green-50 border border-green-200 rounded-lg p-3">
        <h4 className="font-bold text-xs text-green-900 mb-2 flex items-center gap-1">
          📋 Langkah-langkah Setup WhatsApp Cloud API (15 menit)
        </h4>
        <ol className="text-[11px] text-green-800 space-y-1.5 ml-4 list-decimal">
          <li>Buka <a href="https://developers.facebook.com/apps" target="_blank" rel="noopener noreferrer" className="underline font-semibold inline-flex items-center gap-0.5">developers.facebook.com/apps <ExternalLink className="h-2.5 w-2.5" /></a> → klik "Create App"</li>
          <li>Pilih tipe <strong>"Business"</strong> → isi nama app & email</li>
          <li>Setelah app dibuat, di dashboard klik <strong>Add Product → WhatsApp → Set Up</strong></li>
          <li>Pilih atau buat Business Manager account</li>
          <li>Di menu WhatsApp → API Setup, copy <strong>Phone Number ID</strong> dan <strong>Temporary Access Token</strong></li>
          <li>Untuk production: lakukan verifikasi bisnis (Business Settings → Verifikasi) agar tidak ada limit 50 pesan/24 jam</li>
          <li>Tambahkan nomor penerima ke "To" field dengan format <code className="bg-green-100 px-1 rounded">62xxx</code> untuk testing</li>
          <li>Paste token & Phone Number ID di bawah, klik "Simpan", lalu "Test Connection"</li>
        </ol>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">API Token *</Label>
          <Input
            type="password"
            value={settings.whatsapp_api_token || ''}
            onChange={(e) => update('whatsapp_api_token', e.target.value)}
            placeholder="EAAB..."
            className="mt-1 font-mono text-xs"
          />
        </div>
        <div>
          <Label className="text-xs">Phone Number ID *</Label>
          <Input
            value={settings.whatsapp_phone_id || ''}
            onChange={(e) => update('whatsapp_phone_id', e.target.value)}
            placeholder="123456789012345"
            className="mt-1 font-mono text-xs"
          />
        </div>
      </div>

      {/* Nomor WhatsApp penerima */}
      <div className="bg-green-50 border-2 border-green-300 rounded-lg p-3 mt-3">
        <Label className="text-xs font-bold text-green-900">
          📱 Nomor WhatsApp Penerima Broadcast *
        </Label>
        <Input
          value={settings.whatsapp_number || ''}
          onChange={(e) => update('whatsapp_number', e.target.value)}
          placeholder="6282122154618"
          className="mt-1 font-mono text-sm"
        />
        <p className="text-[10px] text-green-800 mt-1">
          ⚠️ Format: <code className="bg-green-100 px-1 rounded">62xxx</code> (kode negara + nomor, TANPA + atau 0 depan). 
          Contoh: <code className="bg-green-100 px-1 rounded">6282122154618</code>. 
          Nomor ini harus sudah didaftarkan sebagai <strong>"test recipient"</strong> di Meta App (step 4.1 di panduan).
        </p>
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded p-2 text-[10px] text-yellow-800 mt-2">
        ⚠️ <strong>Limit gratis:</strong> 1000 conversations/bulan. Setelah verifikasi bisnis: 10.000/bulan. Untuk broadcast ke banyak customer, gunakan <strong>WhatsApp Message Templates</strong> (pre-approved Meta).
      </div>
    </div>
  )
}

// ============= FACEBOOK SETUP GUIDE =============
function FacebookSetupGuide({ settings, update }: any) {
  return (
    <div className="space-y-3">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
        <h4 className="font-bold text-xs text-blue-900 mb-2 flex items-center gap-1">
          📋 Langkah-langkah Setup Facebook Page (10 menit)
        </h4>
        <ol className="text-[11px] text-blue-800 space-y-1.5 ml-4 list-decimal">
          <li>Pastikan Anda admin dari Facebook Page (kalau belum punya, buat di <a href="https://facebook.com/pages/create" target="_blank" rel="noopener noreferrer" className="underline inline-flex items-center gap-0.5">facebook.com/pages/create <ExternalLink className="h-2.5 w-2.5" /></a>)</li>
          <li>Buka <a href="https://developers.facebook.com/apps" target="_blank" rel="noopener noreferrer" className="underline inline-flex items-center gap-0.5">developers.facebook.com/apps <ExternalLink className="h-2.5 w-2.5" /></a> → Create App → pilih "Business"</li>
          <li>Di dashboard app, klik <strong>Add Product → Facebook Login → Set Up</strong> (untuk dapat user access token)</li>
          <li>Atau lebih mudah: buka <a href="https://developers.facebook.com/tools/explorer/" target="_blank" rel="noopener noreferrer" className="underline inline-flex items-center gap-0.5">Graph API Explorer <ExternalLink className="h-2.5 w-2.5" /></a></li>
          <li>Pilih Page Anda di dropdown, klik "Generate Access Token" dengan permission <code className="bg-blue-100 px-1 rounded">pages_manage_posts</code>, <code className="bg-blue-100 px-1 rounded">pages_read_engagement</code></li>
          <li>Dapatkan <strong>Page ID</strong> dari <a href="https://www.facebook.com/help/community/question/?id=112219792134020" target="_blank" rel="noopener noreferrer" className="underline">Page Settings → About</a> atau Graph API</li>
          <li>Paste Page ID & Access Token di bawah</li>
        </ol>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">Page ID *</Label>
          <Input
            value={settings.facebook_page_id || ''}
            onChange={(e) => update('facebook_page_id', e.target.value)}
            placeholder="1234567890"
            className="mt-1 font-mono text-xs"
          />
        </div>
        <div>
          <Label className="text-xs">Page Access Token *</Label>
          <Input
            type="password"
            value={settings.facebook_page_token || ''}
            onChange={(e) => update('facebook_page_token', e.target.value)}
            placeholder="EAAB..."
            className="mt-1 font-mono text-xs"
          />
        </div>
      </div>
      <p className="text-[10px] text-gray-500">
        💡 Token sementara (60 hari). Untuk production: gunakan <strong>Long-Lived Access Token</strong> (60 days) atau System User Token (permanent).
      </p>
    </div>
  )
}

// ============= INSTAGRAM SETUP GUIDE =============
function InstagramSetupGuide({ settings, update }: any) {
  return (
    <div className="space-y-3">
      <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
        <h4 className="font-bold text-xs text-purple-900 mb-2 flex items-center gap-1">
          📋 Setup Instagram Business (membutuhkan Facebook Page)
        </h4>
        <ol className="text-[11px] text-purple-800 space-y-1.5 ml-4 list-decimal">
          <li>Akun Instagram harus <strong>Business atau Creator</strong> (Settings → Account → Switch Account Type)</li>
          <li>Hubungkan Instagram ke Facebook Page (Instagram App → Settings → Business → Linked Facebook Page)</li>
          <li>Setup Facebook Page dulu (lihat panduan di atas)</li>
          <li>Di Meta App, tambahkan product <strong>Instagram Graph API</strong></li>
          <li>Gunakan token Facebook Page yang sama untuk posting ke Instagram</li>
          <li>Untuk posting ke IG: butuh <code className="bg-purple-100 px-1 rounded">instagram_business_account_id</code> (dari Graph API: <code className="bg-purple-100 px-1 rounded">/{`{page-id}`}?fields=instagram_business_account</code>)</li>
        </ol>
      </div>
      <div>
        <Label className="text-xs">Instagram Business Account ID</Label>
        <Input
          value={settings.instagram_account_id || ''}
          onChange={(e) => update('instagram_account_id', e.target.value)}
          placeholder="1784..."
          className="mt-1 font-mono text-xs"
        />
      </div>
      <p className="text-[10px] text-gray-500">
        💡 Instagram menggunakan token Facebook Page. Pastikan Facebook Page sudah dikonfigurasi dulu.
      </p>
    </div>
  )
}
