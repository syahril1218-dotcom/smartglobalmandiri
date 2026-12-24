'use client'

import { useCallback, useEffect, useState } from 'react'
import { Settings as SettingsIcon, Save, Loader2, MessageCircle, Send, Facebook, Eye, EyeOff, ExternalLink, Info, Lock, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'

interface Setting {
  key: string
  value: string
  isSecret?: boolean
}

export function AdminSettings() {
  const [settings, setSettings] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showSecrets, setShowSecrets] = useState(false)

  useEffect(() => {
    const fetchSettings = async () => {
      const res = await fetch('/api/settings')
      const data = await res.json()
      const map: Record<string, string> = {}
      for (const s of data.settings) {
        map[s.key] = s.value
      }
      setSettings(map)
      setLoading(false)
    }
    fetchSettings()
  }, [])

  const save = async () => {
    setSaving(true)
    try {
      const arr = Object.entries(settings).map(([key, value]) => ({ key, value }))
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings: arr }),
      })
      if (!res.ok) throw new Error('Gagal menyimpan')
      toast.success('Pengaturan disimpan!')
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSaving(false)
    }
  }

  const registerTelegram = async () => {
    const res = await fetch('/api/chat/webhook/telegram?register=true')
    const data = await res.json()
    if (data.ok) {
      toast.success(`Webhook Telegram terdaftar: ${data.webhookUrl}`)
    } else {
      toast.error('Gagal mendaftarkan webhook. Pastikan bot token sudah diisi.')
    }
  }

  if (loading) return <div className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto text-brand" /></div>

  const update = (key: string, value: string) => setSettings(prev => ({ ...prev, [key]: value }))

  return (
    <div className="max-w-3xl space-y-4">
      {/* WhatsApp */}
      <section className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <div className="flex items-center gap-2 mb-3">
          <div className="h-8 w-8 bg-green-500 rounded-lg flex items-center justify-center text-white">
            <MessageCircle className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm">WhatsApp Business API</h3>
            <p className="text-[10px] text-gray-500">Cloud API via Meta — untuk broadcast & auto-reply</p>
          </div>
        </div>
        <div className="space-y-2">
          <div>
            <Label className="text-xs">Nomor WhatsApp Utama</Label>
            <Input value={settings.whatsapp_number || ''} onChange={(e) => update('whatsapp_number', e.target.value)} placeholder="6282122154618" className="mt-1 font-mono text-sm" />
          </div>
          <div>
            <Label className="text-xs">API Token (Meta Business)</Label>
            <Input type={showSecrets ? 'text' : 'password'} value={settings.whatsapp_api_token || ''} onChange={(e) => update('whatsapp_api_token', e.target.value)} placeholder="EAAB..." className="mt-1 font-mono text-xs" />
          </div>
          <div>
            <Label className="text-xs">Phone Number ID</Label>
            <Input value={settings.whatsapp_phone_id || ''} onChange={(e) => update('whatsapp_phone_id', e.target.value)} placeholder="1234567890" className="mt-1 font-mono text-sm" />
          </div>
          <a href="https://developers.facebook.com/docs/whatsapp/cloud-api/get-started" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline mt-1">
            <ExternalLink className="h-3 w-3" /> Cara daftar WhatsApp Cloud API
          </a>
        </div>
      </section>

      {/* Telegram */}
      <section className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <div className="flex items-center gap-2 mb-3">
          <div className="h-8 w-8 bg-sky-500 rounded-lg flex items-center justify-center text-white">
            <Send className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm">Telegram Bot</h3>
            <p className="text-[10px] text-gray-500">Buat bot gratis via @BotFather</p>
          </div>
        </div>
        <div className="space-y-2">
          <div>
            <Label className="text-xs">Bot Token</Label>
            <Input type={showSecrets ? 'text' : 'password'} value={settings.telegram_bot_token || ''} onChange={(e) => update('telegram_bot_token', e.target.value)} placeholder="123456789:ABC..." className="mt-1 font-mono text-xs" />
          </div>
          <div>
            <Label className="text-xs">Default Chat ID (untuk broadcast)</Label>
            <Input value={settings.telegram_chat_id || ''} onChange={(e) => update('telegram_chat_id', e.target.value)} placeholder="-1001234567890" className="mt-1 font-mono text-sm" />
            <p className="text-[10px] text-gray-500 mt-1">Chat ID grup/channel tujuan broadcast. Cek via @userinfobot</p>
          </div>
          <Button onClick={registerTelegram} variant="outline" size="sm" className="mt-1 text-xs h-7">
            <ExternalLink className="h-3 w-3 mr-1" /> Daftarkan Webhook
          </Button>
          <a href="https://t.me/BotFather" target="_blank" rel="noopener noreferrer" className="block text-xs text-blue-600 hover:underline mt-1">
            → Buka @BotFather untuk buat bot
          </a>
        </div>
      </section>

      {/* Facebook */}
      <section className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <div className="flex items-center gap-2 mb-3">
          <div className="h-8 w-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">
            <Facebook className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm">Facebook Page</h3>
            <p className="text-[10px] text-gray-500">Untuk posting broadcast ke Facebook Page</p>
          </div>
        </div>
        <div className="space-y-2">
          <div>
            <Label className="text-xs">Page ID</Label>
            <Input value={settings.facebook_page_id || ''} onChange={(e) => update('facebook_page_id', e.target.value)} placeholder="1234567890" className="mt-1 font-mono text-sm" />
          </div>
          <div>
            <Label className="text-xs">Page Access Token</Label>
            <Input type={showSecrets ? 'text' : 'password'} value={settings.facebook_page_token || ''} onChange={(e) => update('facebook_page_token', e.target.value)} placeholder="EAAB..." className="mt-1 font-mono text-xs" />
          </div>
        </div>
      </section>

      {/* Kartu Nama Digital settings */}
      <section className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <div className="flex items-center gap-2 mb-3">
          <div className="h-8 w-8 bg-purple-500 rounded-lg flex items-center justify-center text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm">Pengaturan Kartu Nama Digital</h3>
            <p className="text-[10px] text-gray-500">Kontrol tampilan landing page /digital-card</p>
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Switch checked={settings.show_backlink_bonus !== 'false'} onCheckedChange={(v) => update('show_backlink_bonus', v ? 'true' : 'false')} />
            <div>
              <Label className="text-xs">Tampilkan Bonus Feature "Backlink Produk Anda"</Label>
              <p className="text-[10px] text-gray-500 mt-0.5">
                Card marketing di landing page /digital-card yang menjanjikan backlink produk ke customer.
                Matikan jika tidak mau menampilkan klaim backlink.
              </p>
            </div>
          </div>
          <div className="mt-2 text-[10px] font-semibold">
            Status: <span className={settings.show_backlink_bonus !== 'false' ? 'text-green-600' : 'text-red-600'}>
              {settings.show_backlink_bonus !== 'false' ? '🟢 Tampil (visible)' : '🔴 Tersembunyi (hidden)'}
            </span>
          </div>
        </div>
      </section>

      {/* Broadcast scheduler */}
      <section className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <div className="flex items-center gap-2 mb-3">
          <div className="h-8 w-8 bg-brand rounded-lg flex items-center justify-center text-white">
            <SettingsIcon className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm">Pengaturan Broadcast</h3>
            <p className="text-[10px] text-gray-500">Konfigurasi jadwal & golden time</p>
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Switch checked={settings.broadcast_enabled === 'true'} onCheckedChange={(v) => update('broadcast_enabled', v ? 'true' : 'false')} />
            <Label className="text-xs">Aktifkan broadcast otomatis</Label>
          </div>
          <div>
            <Label className="text-xs">Jam Golden Time WhatsApp</Label>
            <Input value={settings.golden_time_wa || ''} onChange={(e) => update('golden_time_wa', e.target.value)} placeholder="19:00-21:00" className="mt-1 font-mono text-sm" />
          </div>
          <div>
            <Label className="text-xs">Jam Golden Time Telegram</Label>
            <Input value={settings.golden_time_telegram || ''} onChange={(e) => update('golden_time_telegram', e.target.value)} placeholder="07:00-09:00,18:00-20:00" className="mt-1 font-mono text-sm" />
          </div>
          <div>
            <Label className="text-xs">Jam Golden Time Facebook</Label>
            <Input value={settings.golden_time_facebook || ''} onChange={(e) => update('golden_time_facebook', e.target.value)} placeholder="11:00-13:00,20:00-22:00" className="mt-1 font-mono text-sm" />
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded p-2 text-xs text-blue-700 flex items-start gap-2 mt-2">
            <Info className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
            <span>Format: HH:MM-HH:MM (bisa multiple, pisahkan dengan koma). Sistem akan otomatis menjadwalkan broadcast ke slot golden time berikutnya.</span>
          </div>
        </div>
      </section>

      {/* AI Chatbot */}
      <section className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <div className="flex items-center gap-2 mb-3">
          <div className="h-8 w-8 bg-purple-500 rounded-lg flex items-center justify-center text-white">
            🤖
          </div>
          <div>
            <h3 className="font-bold text-sm">AI Chatbot</h3>
            <p className="text-[10px] text-gray-500">Auto-reply dengan GLM-4 AI</p>
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Switch checked={settings.ai_chatbot_enabled === 'true'} onCheckedChange={(v) => update('ai_chatbot_enabled', v ? 'true' : 'false')} />
            <Label className="text-xs">Aktifkan AI auto-reply (Telegram, WhatsApp, Web chat)</Label>
          </div>
          <div>
            <Label className="text-xs">Model AI</Label>
            <Input value={settings.ai_chatbot_model || ''} onChange={(e) => update('ai_chatbot_model', e.target.value)} placeholder="glm-4.6" className="mt-1 font-mono text-sm" />
          </div>
        </div>
      </section>

      {/* SEO & Analytics Section */}
      <SeoAnalyticsSection settings={settings} update={update} />

      {/* SEO Auto-Inspection Section */}
      <SeoInspectionSection settings={settings} update={update} />

      {/* Feature Toggle Section */}
      <FeatureToggleSection settings={settings} update={update} />

      {/* Change Password Section */}
      <ChangePasswordSection />

      {/* Save bar */}
      <div className="sticky bottom-3 bg-white rounded-xl p-3 shadow-lg border-2 border-brand flex items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
          <input type="checkbox" checked={showSecrets} onChange={(e) => setShowSecrets(e.target.checked)} className="rounded" />
          {showSecrets ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
          Tampilkan secret
        </label>
        <Button onClick={save} disabled={saving} className="bg-brand hover:bg-brand-dark text-white">
          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Save className="h-4 w-4 mr-1" />}
          Simpan Pengaturan
        </Button>
      </div>
    </div>
  )
}

// ============= CHANGE PASSWORD SECTION =============
function ChangePasswordSection() {
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [saving, setSaving] = useState(false)
  const [showPasswords, setShowPasswords] = useState(false)

  const requirements = [
    { label: 'Min 8 karakter', met: form.newPassword.length >= 8 },
    { label: 'Huruf KAPITAL (A-Z)', met: /[A-Z]/.test(form.newPassword) },
    { label: 'Huruf kecil (a-z)', met: /[a-z]/.test(form.newPassword) },
    { label: 'Angka (0-9)', met: /[0-9]/.test(form.newPassword) },
  ]
  const allMet = requirements.every(r => r.met)
  const passwordsMatch = form.newPassword === form.confirmPassword && form.newPassword.length > 0
  const canSubmit = form.currentPassword.length > 0 && allMet && passwordsMatch && !saving

  const submit = async () => {
    if (!canSubmit) return
    setSaving(true)
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: form.currentPassword,
          newPassword: form.newPassword,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Gagal mengubah password')
        return
      }
      toast.success('Password berhasil diubah! Silakan login ulang.')
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      // Auto logout after 3 seconds
      setTimeout(() => {
        fetch('/api/auth/logout', { method: 'POST' }).then(() => {
          window.location.href = '/?view=admin&key=4a35de7a16f6766e67043cde158a058d'
        })
      }, 2000)
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
      <div className="flex items-center gap-2 mb-3">
        <div className="h-8 w-8 bg-red-500 rounded-lg flex items-center justify-center text-white">
          <Lock className="h-4 w-4" />
        </div>
        <div>
          <h3 className="font-bold text-sm">Ubah Password Admin</h3>
          <p className="text-[10px] text-gray-500">Password harus: min 8 karakter, ada huruf KAPITAL, huruf kecil, dan angka</p>
        </div>
      </div>

      <div className="space-y-2">
        <div>
          <Label className="text-xs">Password Saat Ini</Label>
          <Input
            type={showPasswords ? 'text' : 'password'}
            value={form.currentPassword}
            onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
            placeholder="Masukkan password lama"
            className="mt-1"
          />
        </div>
        <div>
          <Label className="text-xs">Password Baru</Label>
          <Input
            type={showPasswords ? 'text' : 'password'}
            value={form.newPassword}
            onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
            placeholder="Min 8 karakter, ada KAPITAL, kecil, angka"
            className="mt-1"
          />
          {/* Password requirements checklist */}
          <div className="mt-2 grid grid-cols-2 gap-1 text-[10px]">
            {requirements.map((r, i) => (
              <div key={i} className={`flex items-center gap-1 ${r.met ? 'text-green-600' : 'text-gray-400'}`}>
                {r.met ? '✓' : '○'} {r.label}
              </div>
            ))}
          </div>
        </div>
        <div>
          <Label className="text-xs">Konfirmasi Password Baru</Label>
          <Input
            type={showPasswords ? 'text' : 'password'}
            value={form.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            placeholder="Ulangi password baru"
            className="mt-1"
          />
          {form.confirmPassword.length > 0 && !passwordsMatch && (
            <p className="text-[10px] text-red-600 mt-1">✗ Password tidak cocok</p>
          )}
          {form.confirmPassword.length > 0 && passwordsMatch && (
            <p className="text-[10px] text-green-600 mt-1">✓ Password cocok</p>
          )}
        </div>

        <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer mt-2">
          <input type="checkbox" checked={showPasswords} onChange={(e) => setShowPasswords(e.target.checked)} className="rounded" />
          {showPasswords ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
          Tampilkan password
        </label>

        <div className="bg-amber-50 border border-amber-200 rounded p-2 text-[10px] text-amber-800 mt-2">
          ⚠️ <strong>Perhatian:</strong> Setelah ganti password, Anda akan otomatis logout dan harus login ulang dengan password baru. Simpan password baru di tempat aman!
        </div>

        <Button
          onClick={submit}
          disabled={!canSubmit}
          className="w-full bg-red-600 hover:bg-red-700 text-white mt-2"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Lock className="h-4 w-4 mr-1" />}
          Ubah Password
        </Button>
      </div>
    </section>
  )
}

// ============= SEO & ANALYTICS SECTION =============
function SeoAnalyticsSection({ settings, update }: { settings: any, update: (key: string, value: string) => void }) {
  return (
    <section className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
      <div className="flex items-center gap-2 mb-3">
        <div className="h-8 w-8 bg-green-600 rounded-lg flex items-center justify-center text-white">
          📈
        </div>
        <div>
          <h3 className="font-bold text-sm">SEO & Analytics</h3>
          <p className="text-[10px] text-gray-500">Google Search Console, Google Analytics, Facebook Pixel — untuk SEO & tracking visitor</p>
        </div>
      </div>

      <div className="space-y-3">
        {/* Google Search Console Verification */}
        <div>
          <Label className="text-xs">🔐 Google Search Console Verification Code</Label>
          <Input
            value={settings.google_verification_code || ''}
            onChange={(e) => {
              let val = e.target.value
              // Auto-extract content value if user paste full HTML tag
              // e.g. <meta name="google-site-verification" content="ABC123" /> → ABC123
              const match = val.match(/content=["']([^"']+)["']/)
              if (match) {
                val = match[1]
              }
              update('google_verification_code', val)
            }}
            placeholder="Paste disini (otomatis extract kode)"
            className="mt-1 font-mono text-xs"
          />
          <p className="text-[10px] text-gray-500 mt-1">
            💡 <strong>Cara dapat:</strong> Google Search Console → Add Property → URL Prefix → Verify → "HTML tag" → copy kode verifikasi
          </p>
          <p className="text-[10px] text-blue-600 mt-1">
            ✅ <strong>Tinggal paste seluruh tag HTML</strong> (sistem otomatis extract kode-nya). Contoh: <code className="bg-blue-50 px-1 rounded">&lt;meta name="google-site-verification" content="ABC123..." /&gt;</code>
          </p>
          {settings.google_verification_code && (
            <div className="mt-2 bg-green-50 border border-green-200 rounded p-2 text-[10px]">
              <strong className="text-green-800">✓ Kode tersimpan:</strong>
              <code className="text-green-700 ml-1">{settings.google_verification_code}</code>
            </div>
          )}
        </div>

        {/* Google Analytics */}
        <div>
          <Label className="text-xs">📊 Google Analytics ID (GA4)</Label>
          <Input
            value={settings.google_analytics_id || ''}
            onChange={(e) => update('google_analytics_id', e.target.value)}
            placeholder="Contoh: G-XXXXXXXXXX"
            className="mt-1 font-mono text-xs"
          />
          <p className="text-[10px] text-gray-500 mt-1">
            💡 Cara dapat: Google Analytics → Admin → Create Account → Data Stream → copy Measurement ID
          </p>
        </div>

        {/* Facebook Pixel */}
        <div>
          <Label className="text-xs">📘 Facebook Pixel ID</Label>
          <Input
            value={settings.facebook_pixel_id || ''}
            onChange={(e) => update('facebook_pixel_id', e.target.value)}
            placeholder="Contoh: 123456789012345"
            className="mt-1 font-mono text-xs"
          />
          <p className="text-[10px] text-gray-500 mt-1">
            💡 Opsional. Untuk tracking Facebook Ads & retargeting.
          </p>
        </div>

        {/* Info Box - Cara Daftar Google Search Console */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <h4 className="font-bold text-xs text-blue-900 mb-2">📋 Cara Daftar Google Search Console (Gratis):</h4>
          <ol className="text-[10px] text-blue-800 space-y-1 ml-4 list-decimal">
            <li>Buka <a href="https://search.google.com/search-console" target="_blank" rel="noopener noreferrer" className="underline font-semibold">search.google.com/search-console</a></li>
            <li>Login pakai akun Google Anda</li>
            <li>Klik "Add Property" → pilih "URL prefix"</li>
            <li>Masukkan URL: <code className="bg-blue-100 px-1 rounded">https://smartglobalmandiri.com</code></li>
            <li>Pilih verifikasi "HTML tag"</li>
            <li>Copy kode verifikasi (format: <code className="bg-blue-100 px-1 rounded">google-site-verification=xxx</code>)</li>
            <li>Paste kode di field "Google Search Console Verification Code" di atas</li>
            <li>Klik "Simpan Pengaturan" di bawah</li>
            <li>Kembali ke Google Search Console → klik "Verify"</li>
            <li>Setelah terverifikasi, submit sitemap: <code className="bg-blue-100 px-1 rounded">https://smartglobalmandiri.com/sitemap.xml</code></li>
          </ol>
          <p className="text-[10px] text-blue-700 mt-2">
            ⏱️ Waktu indeks Google tidak ada jaminan (umumnya beberapa hari sampai berminggu-minggu, tergantung crawl).
            Google tidak memakai IndexNow — pastikan sitemap terdaftar & halaman punya tautan masuk.
          </p>
        </div>

        <div className="bg-green-50 border border-green-200 rounded-lg p-2 text-[10px] text-green-800">
          ✅ <strong>Sitemap sudah otomatis tersedia:</strong><br/>
          <a href="https://smartglobalmandiri.com/sitemap.xml" target="_blank" rel="noopener noreferrer" className="underline font-mono">https://smartglobalmandiri.com/sitemap.xml</a><br/>
          <a href="https://smartglobalmandiri.com/robots.txt" target="_blank" rel="noopener noreferrer" className="underline font-mono">https://smartglobalmandiri.com/robots.txt</a>
        </div>
      </div>
    </section>
  )
}

// ============= SEO AUTO-INSPECTION SECTION =============
function SeoInspectionSection({ settings, update }: { settings: any, update: (key: string, value: string) => void }) {
  const [inspecting, setInspecting] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [forceInspecting, setForceInspecting] = useState(false)
  const [forceResult, setForceResult] = useState<any>(null)

  // Riwayat eksekusi job otomatis (cron) — dibaca dari /api/seo/auto-inspect/status.
  const [job, setJob] = useState<any>(null)
  const loadJob = useCallback(async () => {
    try {
      const res = await fetch('/api/seo/auto-inspect/status', { cache: 'no-store' })
      setJob(await res.json())
    } catch { /* status riwayat opsional — jangan gagalkan halaman */ }
  }, [])
  useEffect(() => { loadJob() }, [loadJob])

  const intervalLabel: Record<string, string> = {
    '1day': 'harian (tiap 1 hari)',
    '3days': '3 hari',
    '1week': '1 minggu',
    '2weeks': '2 minggu',
    '1month': '1 bulan',
    '3months': '3 bulan',
  }

  // Tampilkan waktu WIB (cron jalan 03.00–03.59 WIB; server & log pakai UTC).
  const fmtWib = (iso?: string | null) => {
    if (!iso) return '—'
    return new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
      .format(new Date(iso))
  }
  const MODE_LABEL: Record<string, string> = {
    full: 'Penuh — semua URL',
    incremental: 'Harian — URL berubah + landing',
    duplicate: 'Dilewati (anti dobel)',
    error: 'GAGAL',
  }
  const TRIGGER_LABEL: Record<string, string> = {
    cron: 'Cron otomatis',
    bearer: 'Cron otomatis (bearer)',
    manual: 'Manual (admin)',
    open: 'Tanpa auth — set CRON_SECRET',
  }
  const siteTotal = (c: any) => (c ? c.landing + c.produk + c.iklan + c.knd + c.kartu + c.artikel : 0)
  const SITE_LABEL: Record<string, string> = { sgm: 'SGM', ruangiklan: 'Ruang Iklan', cariruang: 'CariRuang', otohub: 'OtoHub', knd: 'Kartu Nama Digital' }
  const lastCron = job?.lastCronSeen
  const cronStale = !lastCron || Date.now() - Date.parse(lastCron.at) > 36 * 60 * 60 * 1000

  const runInspection = async () => {
    setInspecting(true)
    setResult(null)
    try {
      const res = await fetch('/api/seo/auto-inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ interval: settings.seo_inspection_interval || '1week' }),
      })
      const data = await res.json()
      setResult(data)
    } catch (e: any) {
      setResult({ ok: false, message: e.message })
    } finally {
      setInspecting(false)
      loadJob()
    }
  }

  const runForceInspectAll = async () => {
    if (!confirm('⚡ Force Inspect All akan submit SEMUA URL produk ke IndexNow (Bing/Yandex/Naver).\n\nLanjutkan?')) return
    setForceInspecting(true)
    setForceResult(null)
    try {
      const res = await fetch('/api/seo/inspect-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })
      const data = await res.json()
      setForceResult(data)
    } catch (e: any) {
      setForceResult({ ok: false, message: e.message })
    } finally {
      setForceInspecting(false)
    }
  }

  return (
    <section className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
      <div className="flex items-center gap-2 mb-3">
        <div className="h-8 w-8 bg-purple-600 rounded-lg flex items-center justify-center text-white">
          🔍
        </div>
        <div>
          <h3 className="font-bold text-sm">Auto-Inspeksi Search Engine (SEO)</h3>
          <p className="text-[10px] text-gray-500">Submit URL semua website ke IndexNow (Bing/Yandex/Naver) tiap malam 03.00–03.59 WIB + Google via sitemap — membantu penemuan & crawl, bukan jaminan peringkat</p>
        </div>
      </div>

      <div className="space-y-3">
        {/* Jadwal & riwayat eksekusi otomatis */}
        <div className={`border rounded-lg p-3 ${cronStale ? 'bg-amber-50 border-amber-200' : 'bg-green-50 border-green-200'}`}>
          <h4 className={`font-bold text-xs mb-1 ${cronStale ? 'text-amber-900' : 'text-green-900'}`}>
            {cronStale ? '⏰ Cron Otomatis — belum ada eksekusi tercatat 36 jam terakhir' : '✅ Cron Otomatis berjalan'}
          </h4>
          <div className="text-[10px] space-y-0.5 text-gray-700">
            <div>Jadwal Vercel Cron: <span className="font-mono">0 20 * * *</span> (UTC) → <strong>tiap malam 03.00–03.59 WIB</strong>. Plan Hobby: menit pasti tidak dijamin, tetap dalam rentang jam itu.</div>
            <div>Eksekusi otomatis terakhir: <strong>{lastCron ? `${fmtWib(lastCron.at)} WIB · ${MODE_LABEL[lastCron.mode] || lastCron.mode} · ${lastCron.urls} URL` : '— belum tercatat'}</strong></div>
            <div>Submit penuh terakhir: {fmtWib(job?.lastFullRun)} WIB · berikutnya: {job?.nextFullRun || '—'} (interval {intervalLabel[job?.interval] || '1 minggu'})</div>
            {cronStale && (
              <div className="mt-1 text-amber-900">
                ⚠ Cek di Vercel: pilih project → <strong>Observability → Schedules → tab Cron Jobs</strong>; pastikan <span className="font-mono">/api/seo/auto-inspect</span> terdaftar dan cron tidak dalam keadaan Disable Cron Jobs. Riwayat ini baru terpasang → eksekusi pertama tercatat pada jadwal malam ini.
              </div>
            )}
            {job?.cronSecretSet === false && (
              <div className="mt-1 text-amber-900">⚠ <strong>CRON_SECRET belum diset</strong> → endpoint auto-inspeksi terbuka (tetap jalan). Set di Vercel → Settings → Environment Variables (Production) lalu redeploy.</div>
            )}
          </div>
          <details className="mt-2">
            <summary className="text-[10px] font-semibold text-gray-700 cursor-pointer">Riwayat eksekusi ({job?.runs?.length ?? 0})</summary>
            <div className="mt-1 overflow-x-auto">
              <table className="w-full text-[10px] border-collapse">
                <thead>
                  <tr className="text-left text-gray-500">
                    <th className="py-1 pr-2 font-semibold">Waktu (WIB)</th>
                    <th className="py-1 pr-2 font-semibold">Sumber</th>
                    <th className="py-1 pr-2 font-semibold">Mode</th>
                    <th className="py-1 pr-2 font-semibold text-right">URL</th>
                    <th className="py-1 pr-2 font-semibold">Per website</th>
                    <th className="py-1 font-semibold">Mesin</th>
                  </tr>
                </thead>
                <tbody>
                  {(job?.runs ?? []).slice(0, 12).map((r: any, i: number) => (
                    <tr key={i} className="border-t border-gray-200 align-top">
                      <td className="py-1 pr-2 whitespace-nowrap">{fmtWib(r.at)} WIB</td>
                      <td className="py-1 pr-2">{TRIGGER_LABEL[r.trigger] || r.trigger}</td>
                      <td className="py-1 pr-2">{r.mode === 'error' ? `GAGAL — ${r.error || ''}` : (MODE_LABEL[r.mode] || r.mode)}{r.repaired ? ` · ${r.repaired} judul diperbaiki` : ''}</td>
                      <td className="py-1 pr-2 text-right">{r.urls}</td>
                      <td className="py-1 pr-2">{Object.entries(r.sites || {}).map(([s, c]: any) => `${SITE_LABEL[s] || s} ${siteTotal(c)}`).join(' · ')}</td>
                      <td className="py-1">{(r.engines || []).map((e: any) => `${e.ok ? '✅' : '❌'} ${String(e.engine).split(' ')[0]}`).join(' · ')} · {Math.round((r.durationMs || 0) / 1000)} dtk</td>
                    </tr>
                  ))}
                  {!job?.runs?.length && (
                    <tr><td colSpan={6} className="py-1 text-gray-500">Belum ada eksekusi tercatat.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </details>
        </div>

        {/* Interval Setting */}
        <div>
          <Label className="text-xs">📅 Interval Submit Ulang SEMUA URL</Label>
          <select
            value={settings.seo_inspection_interval || '1week'}
            onChange={(e) => update('seo_inspection_interval', e.target.value)}
            className="mt-1 w-full h-9 px-3 rounded-md border border-input bg-background text-sm"
          >
            <option value="1day">Harian (1 hari)</option>
            <option value="3days">3 Hari</option>
            <option value="1week">1 Minggu (recommended)</option>
            <option value="2weeks">2 Minggu</option>
            <option value="1month">1 Bulan</option>
            <option value="3months">3 Bulan</option>
          </select>
          <p className="text-[10px] text-gray-500 mt-1">
            💡 Cron jalan <strong>tiap malam 03.00–03.59 WIB dan selalu eksekusi</strong>: landing semua website (SGM, Ruang Iklan, CariRuang, OtoHub, Kartu Nama Digital) + URL yg berubah. Sesuai interval ini ({intervalLabel[settings.seo_inspection_interval || '1week'] || '1 minggu'}) <strong>semua URL disubmit ulang</strong> ke IndexNow.
          </p>
        </div>

        {/* Manual Inspect Button */}
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
          <h4 className="font-bold text-xs text-purple-900 mb-2">🚀 Submit Penuh Sekarang (semua website)</h4>
          <p className="text-[10px] text-purple-800 mb-2">
            Submit <strong>semua URL</strong> — produk SGM/CariRuang/OtoHub, iklan Ruang Iklan, kartu nama digital, artikel + sitemap — ke IndexNow (Bing/Yandex/Naver) sekarang juga. Google tidak menerima ping: Google menemukan halaman lewat sitemap (robots.txt) dan link internal, waktunya tidak bisa dipastikan.
          </p>
          <Button
            onClick={runInspection}
            disabled={inspecting}
            className="bg-purple-600 hover:bg-purple-700 text-white h-8 text-xs w-full"
          >
            {inspecting ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : '🔍'}
            {inspecting ? 'Menjalankan...' : 'Submit Penuh Sekarang'}
          </Button>

          {result && (
            <div className={`mt-2 p-2 rounded text-[10px] ${result.ok ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
              <div className="font-semibold">{result.message}</div>
              {result.sites && (
                <div className="mt-1">
                  URL per website: {Object.entries(result.sites).map(([s, c]: any) => `${SITE_LABEL[s] || s} ${siteTotal(c)}`).join(' · ')} (total {result.urls} URL{result.repaired ? `, ${result.repaired} judul/H1 diperbaiki` : ''})
                </div>
              )}
              {result.results && (
                <div className="mt-1 space-y-0.5">
                  {result.results.map((r: any, i: number) => (
                    <div key={i}>
                      {r.ok ? '✅' : '❌'} {r.engine}: {r.message}
                    </div>
                  ))}
                </div>
              )}
              {result.nextInspection && (
                <div className="mt-1 text-purple-700">
                  📅 Submit penuh otomatis berikutnya (bila interval terpenuhi): {result.nextInspection}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Force Inspect All — submit ALL URLs ke Bing, Yandex */}
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <h4 className="font-bold text-xs text-red-900 mb-1">⚡ Force Inspect All Produk (Ruang Iklan + Produk)</h4>
          <p className="text-[10px] text-red-800 mb-2">
            Submit <strong>SEMUA URL iklan & produk</strong> ke IndexNow (Bing/Yandex/Naver) lewat endpoint /api/seo/inspect-all. Fungsinya tumpang tindih dgn "Submit Penuh Sekarang" di atas.
            <br/>⚠️ Jangan terlalu sering (maks 1x per hari) — submit berulang URL yg tidak berubah tidak menambah nilai.
          </p>
          <Button
            onClick={runForceInspectAll}
            disabled={forceInspecting}
            className="bg-red-600 hover:bg-red-700 text-white h-8 text-xs w-full"
          >
            {forceInspecting ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : '⚡'}
            {forceInspecting ? 'Submitting semua URL...' : '⚡ Force Inspect All Produk'}
          </Button>

          {forceResult && (
            <div className={`mt-2 p-2 rounded text-[10px] ${forceResult.ok ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
              <div className="font-semibold">{forceResult.message}</div>
              {forceResult.results && (
                <div className="mt-1 space-y-0.5">
                  {forceResult.results.map((r: any, i: number) => (
                    <div key={i}>
                      {r.ok ? '✅' : '❌'} {r.engine}: {r.message}
                    </div>
                  ))}
                </div>
              )}
              {forceResult.submitted && (
                <div className="mt-1 font-semibold">
                  📊 Total URL disubmit: {forceResult.submitted}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Info Box */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <h4 className="font-bold text-xs text-blue-900 mb-1">📋 Cara Kerja Auto-Inspeksi:</h4>
          <ol className="text-[10px] text-blue-800 space-y-0.5 ml-4 list-decimal">
            <li>Vercel Cron memanggil job tiap malam 03.00–03.59 WIB (UTC 20:00) — riwayatnya ada di kotak hijau/amber paling atas.</li>
            <li>Tiap malam: submit landing semua website + URL produk/iklan/KND/kartu/artikel yg berubah sejak malam sebelumnya ke IndexNow (Bing/Yandex/Naver).</li>
            <li>Sesuai interval (default 1 minggu): submit ulang SEMUA URL. Judul/H1/deskripsi hasil generator lama yg terpotong ikut diperbaiki otomatis.</li>
            <li>Google tidak ikut IndexNow dan tidak menerima ping sitemap — Google menemukan halaman lewat robots.txt (Sitemap), link internal, dan crawl normal. Waktu index Google tidak bisa dipastikan oleh tools mana pun.</li>
            <li>Index ≠ peringkat. Submit hanya meminta crawl; posisi di halaman Google ditentukan isi, keunikan, dan otoritas halaman — cek kebenaran status lewat Google Search Console (Pages / URL Inspection).</li>
            <li>Set <span className="font-mono">CRON_SECRET</span> di Vercel (Settings → Environment Variables, Production) lalu redeploy supaya endpoint cron terkunci.</li>
          </ol>
        </div>

        <div className="bg-green-50 border border-green-200 rounded-lg p-2 text-[10px] text-green-800">
          ✅ <strong>Sitemap:</strong> <a href="https://smartglobalmandiri.com/sitemap.xml" target="_blank" rel="noopener noreferrer" className="underline font-mono">smartglobalmandiri.com/sitemap.xml</a>
        </div>
      </div>
    </section>
  )
}

// ============= FEATURE TOGGLE SECTION =============
function FeatureToggleSection({ settings, update }: { settings: any, update: (key: string, value: string) => void }) {
  const features = [
    { key: 'feature_chat_widget', label: '💬 AI Chat Widget', desc: 'Tombol chat AI di pojok kiri bawah', default: 'true' },
    { key: 'feature_traffic_widget', label: '📊 Live Traffic Widget', desc: 'Tampilkan statistik visitor di homepage', default: 'true' },
    { key: 'feature_articles', label: '📰 Artikel & Berita', desc: 'Section artikel di homepage', default: 'true' },
    { key: 'feature_whatsapp_float', label: '📱 WhatsApp Floating Button', desc: 'Tombol WA melayang di pojok kanan', default: 'true' },
    { key: 'feature_360_rotation', label: '🔄 360° Image Rotation', desc: 'Efek putar 360° pada gambar produk', default: 'true' },
    { key: 'feature_ai_content', label: '🤖 AI Generate Konten', desc: 'Tombol Generate AI di form produk', default: 'true' },
    { key: 'feature_ai_mockup', label: '🎨 AI Generate Mockup', desc: 'Tombol Generate Mockup AI di form produk', default: 'true' },
    { key: 'feature_newsletter', label: '📧 Newsletter Footer', desc: 'Form subscribe email di footer', default: 'true' },
    { key: 'feature_share_wa', label: '📤 Share WhatsApp', desc: 'Tombol share WA di detail produk', default: 'true' },
  ]

  return (
    <section className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
      <div className="flex items-center gap-2 mb-3">
        <div className="h-8 w-8 bg-orange-500 rounded-lg flex items-center justify-center text-white">
          ⚙️
        </div>
        <div>
          <h3 className="font-bold text-sm">ON/OFF Fitur Website</h3>
          <p className="text-[10px] text-gray-500">Aktifkan/nonaktifkan fitur website. Klik Simpan setelah mengubah.</p>
        </div>
      </div>
      <div className="space-y-2">
        {features.map(f => {
          const val = settings[f.key] ?? f.default
          const isOn = val === 'true'
          return (
            <div key={f.key} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
              <div>
                <div className="text-xs font-semibold text-gray-900">{f.label}</div>
                <div className="text-[10px] text-gray-500">{f.desc}</div>
              </div>
              <Switch
                checked={isOn}
                onCheckedChange={(v) => update(f.key, v ? 'true' : 'false')}
              />
            </div>
          )
        })}
      </div>
    </section>
  )
}
