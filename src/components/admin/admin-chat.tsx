'use client'

import { useEffect, useState, useCallback } from 'react'
import { MessageSquare, Send, Bot, User, Headphones, Loader2, RefreshCw, CheckCircle2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { timeAgo, formatDateTime } from '@/lib/format'
import { toast } from 'sonner'

interface ChatSession {
  id: string
  platform: string
  externalId?: string | null
  customerName?: string | null
  customerPhone?: string | null
  status: string
  lastMessage?: string | null
  lastAt: string
  createdAt: string
  _count?: { messages: number }
}

interface ChatMessage {
  id: string
  role: string
  content: string
  createdAt: string
}

export function AdminChat() {
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [reply, setReply] = useState('')
  const [loadingSessions, setLoadingSessions] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [sending, setSending] = useState(false)
  const [filter, setFilter] = useState('active')

  const fetchSessions = useCallback(async () => {
    setLoadingSessions(true)
    try {
      const res = await fetch(`/api/chat/sessions?status=${filter}`)
      const data = await res.json()
      setSessions(data.sessions || [])
    } finally {
      setLoadingSessions(false)
    }
  }, [filter])

  useEffect(() => {
    fetchSessions()
    const t = setInterval(fetchSessions, 10000)
    return () => clearInterval(t)
  }, [fetchSessions])

  const selectSession = async (id: string) => {
    setSelectedId(id)
    setLoadingMessages(true)
    setMessages([])
    try {
      const res = await fetch(`/api/chat/sessions/${id}`)
      const data = await res.json()
      setMessages(data.messages || [])
    } finally {
      setLoadingMessages(false)
    }
  }

  const sendReply = async () => {
    if (!reply.trim() || !selectedId) return
    setSending(true)
    try {
      const res = await fetch(`/api/chat/sessions/${selectedId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: reply }),
      })
      if (!res.ok) throw new Error('Gagal mengirim')
      const msg = await res.json()
      setMessages(prev => [...prev, msg])
      setReply('')
      toast.success('Pesan terkirim')
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSending(false)
    }
  }

  const closeSession = async () => {
    if (!selectedId) return
    if (!confirm('Tutup percakapan ini?')) return
    await fetch(`/api/chat/sessions/${selectedId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'closed' }),
    })
    fetchSessions()
    setSelectedId(null)
  }

  const platformColor = (p: string) => {
    if (p === 'telegram') return 'bg-sky-100 text-sky-700'
    if (p === 'whatsapp') return 'bg-green-100 text-green-700'
    if (p === 'facebook') return 'bg-blue-100 text-blue-700'
    return 'bg-gray-100 text-gray-700'
  }

  return (
    <div className="grid lg:grid-cols-[320px_1fr] gap-3 h-[calc(100vh-160px)]">
      {/* Sessions list */}
      <div className="bg-white rounded-xl shadow-sm flex flex-col overflow-hidden">
        <div className="p-3 border-b">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-sm flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-brand" /> Percakapan
            </h3>
            <button onClick={fetchSessions} className="text-gray-400 hover:text-brand">
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex gap-1">
            {['active', 'escalated', 'closed', 'all'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  'px-2 py-0.5 text-[10px] rounded font-semibold capitalize',
                  filter === f ? 'bg-brand text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                )}
              >
                {f === 'escalated' ? 'CS' : f}
              </button>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto scrollbar-thin">
          {loadingSessions ? (
            <div className="p-4 text-center text-gray-400">
              <Loader2 className="h-5 w-5 animate-spin mx-auto" />
            </div>
          ) : sessions.length === 0 ? (
            <div className="p-4 text-center text-xs text-gray-400">
              Belum ada percakapan
            </div>
          ) : sessions.map(s => (
            <button
              key={s.id}
              onClick={() => selectSession(s.id)}
              className={cn(
                'w-full text-left p-3 border-b hover:bg-gray-50 transition-colors',
                selectedId === s.id && 'bg-brand/5 border-l-4 border-l-brand'
              )}
            >
              <div className="flex items-start justify-between gap-2 mb-1">
                <div className="font-semibold text-xs text-gray-900 truncate flex-1">
                  {s.customerName || 'Anonim'}
                </div>
                <span className={cn('px-1.5 py-0.5 rounded text-[9px] font-bold capitalize', platformColor(s.platform))}>
                  {s.platform}
                </span>
              </div>
              <div className="text-[11px] text-gray-500 truncate">{s.lastMessage || '—'}</div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-[9px] text-gray-400">{timeAgo(s.lastAt)}</span>
                {s.status === 'escalated' && (
                  <span className="bg-red-100 text-red-700 text-[9px] font-bold px-1 rounded">BUTUH CS</span>
                )}
                {s._count && s._count.messages > 0 && (
                  <span className="text-[9px] text-gray-400">{s._count.messages} pesan</span>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat view */}
      <div className="bg-white rounded-xl shadow-sm flex flex-col overflow-hidden">
        {!selectedId ? (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
            <MessageSquare className="h-12 w-12 mb-2 opacity-30" />
            <p className="text-sm">Pilih percakapan untuk mulai membalas</p>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="p-3 border-b flex items-center justify-between">
              <div className="min-w-0">
                <div className="font-bold text-sm truncate">
                  {sessions.find(s => s.id === selectedId)?.customerName || 'Percakapan'}
                </div>
                <div className="text-[10px] text-gray-500">
                  {sessions.find(s => s.id === selectedId)?.platform} ·{' '}
                  {sessions.find(s => s.id === selectedId)?.customerPhone || sessions.find(s => s.id === selectedId)?.externalId || 'web'}
                </div>
              </div>
              <Button onClick={closeSession} variant="outline" size="sm" className="text-xs h-7">
                <CheckCircle2 className="h-3 w-3 mr-1" /> Tutup
              </Button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-gray-50 scrollbar-thin">
              {loadingMessages ? (
                <div className="text-center py-4">
                  <Loader2 className="h-5 w-5 animate-spin mx-auto text-gray-400" />
                </div>
              ) : messages.map(m => (
                <div key={m.id} className={cn('flex gap-2', m.role === 'user' ? 'justify-start' : 'justify-end')}>
                  {m.role === 'user' && (
                    <div className="h-7 w-7 rounded-full bg-gray-300 flex items-center justify-center text-gray-600 flex-shrink-0">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                  <div className={cn(
                    'max-w-[70%] rounded-2xl px-3 py-2 text-sm',
                    m.role === 'user' ? 'bg-white border border-gray-200 rounded-bl-sm' :
                    m.role === 'bot' ? 'bg-blue-50 border border-blue-100 text-blue-900 rounded-br-sm' :
                    'bg-brand text-white rounded-br-sm'
                  )}>
                    {m.role === 'bot' && (
                      <div className="flex items-center gap-1 text-[10px] mb-1 opacity-70">
                        <Bot className="h-3 w-3" /> AI Auto-Reply
                      </div>
                    )}
                    {m.role === 'admin' && (
                      <div className="flex items-center gap-1 text-[10px] mb-1 opacity-70">
                        <Headphones className="h-3 w-3" /> Admin
                      </div>
                    )}
                    <p className="whitespace-pre-wrap break-words">{m.content}</p>
                    <p className="text-[9px] opacity-60 mt-1">{formatDateTime(m.createdAt)}</p>
                  </div>
                  {m.role !== 'user' && (
                    <div className={cn(
                      'h-7 w-7 rounded-full flex items-center justify-center text-white flex-shrink-0',
                      m.role === 'bot' ? 'bg-blue-500' : 'bg-brand'
                    )}>
                      {m.role === 'bot' ? <Bot className="h-4 w-4" /> : <Headphones className="h-4 w-4" />}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Reply box */}
            <div className="border-t p-2 flex gap-2 items-end bg-white">
              <Textarea
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    sendReply()
                  }
                }}
                placeholder="Ketik balasan admin..."
                className="min-h-[36px] max-h-24 text-sm resize-none"
                rows={1}
              />
              <Button
                onClick={sendReply}
                disabled={!reply.trim() || sending}
                className="bg-brand hover:bg-brand-dark text-white h-9 w-9 p-0"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
