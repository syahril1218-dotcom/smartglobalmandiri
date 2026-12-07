'use client'

import { useState, useEffect, useRef } from 'react'
import { Send, Bot, User, Loader2, MessageCircle, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'

interface Message {
  id?: string
  role: 'user' | 'bot' | 'admin'
  content: string
  createdAt?: string
}

export function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'bot',
      content: 'Halo Kak... 👋 Saya Asisten AI SGM (PT. Smart Global Mandiri). Ada yang bisa saya bantu? Tanyakan produk apa saja yang Kakak cari ya!',
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, open])

  const send = async () => {
    if (!input.trim() || loading) return
    const userMsg: Message = { role: 'user', content: input.trim() }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/chat/web', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, message: userMsg.content }),
      })
      const data = await res.json()
      if (data.sessionId) setSessionId(data.sessionId)
      setMessages(prev => [...prev, { role: 'bot', content: data.reply }])
    } catch (e) {
      setMessages(prev => [...prev, {
        role: 'bot',
        content: 'Maaf Kak, ada gangguan koneksi. Silakan hubungi WhatsApp 0821-2215-4618 ya.',
      }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen(true)}
        className={cn(
          'fixed bottom-5 left-5 z-40 flex h-14 w-14 items-center justify-center rounded-full',
          'bg-gradient-to-br from-cyan-500 via-blue-600 to-purple-600 text-white shadow-lg pulse-glow transition-all',
          open && 'hidden'
        )}
        aria-label="Buka chat"
      >
        <MessageCircle className="h-6 w-6" />
        <span className="absolute -top-1 -right-1 h-5 w-5 bg-green-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
          AI
        </span>
      </button>

      {/* Chat panel */}
      {open && (
        <div className="fixed bottom-5 left-5 z-50 w-[calc(100vw-2.5rem)] max-w-sm h-[60vh] max-h-[500px] flex flex-col rounded-xl overflow-hidden bg-white shadow-2xl border border-gray-200 animate-slide-up">
          {/* Header */}
          <div className="bg-gradient-to-br from-cyan-500 via-blue-600 to-purple-600 text-white p-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-full bg-white/20 flex items-center justify-center">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <div className="font-bold text-sm">SGM AI Assistant</div>
                <div className="text-[10px] opacity-90 flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-green-300 animate-pulse" />
                  Online · Balas otomatis
                </div>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="h-7 w-7 rounded-full hover:bg-white/20 flex items-center justify-center"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3 bg-gray-50 scrollbar-thin">
            {messages.map((m, i) => (
              <div
                key={i}
                className={cn(
                  'flex gap-2',
                  m.role === 'user' ? 'justify-end' : 'justify-start'
                )}
              >
                {m.role !== 'user' && (
                  <div className="h-7 w-7 rounded-full bg-brand flex items-center justify-center text-white flex-shrink-0">
                    <Bot className="h-4 w-4" />
                  </div>
                )}
                <div
                  className={cn(
                    'max-w-[75%] rounded-2xl px-3 py-2 text-sm',
                    m.role === 'user'
                      ? 'bg-brand text-white rounded-br-sm'
                      : 'bg-white text-gray-700 border border-gray-200 rounded-bl-sm'
                  )}
                >
                  <p className="whitespace-pre-wrap break-words">{m.content}</p>
                  {m.createdAt && (
                    <p className="text-[9px] opacity-60 mt-1">{formatDateTime(m.createdAt)}</p>
                  )}
                </div>
                {m.role === 'user' && (
                  <div className="h-7 w-7 rounded-full bg-gray-300 flex items-center justify-center text-gray-600 flex-shrink-0">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex gap-2 items-center text-gray-400 text-xs">
                <div className="h-7 w-7 rounded-full bg-brand flex items-center justify-center text-white">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="bg-white border border-gray-200 rounded-2xl px-3 py-2 flex items-center gap-2">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Mengetik...</span>
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="border-t bg-white p-2 flex gap-2 items-end">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  send()
                }
              }}
              placeholder="Ketik pesan..."
              className="min-h-[36px] max-h-24 text-sm resize-none"
              rows={1}
            />
            <Button
              onClick={send}
              disabled={!input.trim() || loading}
              size="sm"
              className="bg-brand hover:bg-brand-dark text-white h-9 w-9 p-0"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>

          {/* Footer */}
          <div className="bg-gray-50 border-t px-3 py-1.5 text-center">
            <a
              href="https://wa.me/6282122154618?text=Halo%20Ka,%20saya%20mau%20tanya%20produk"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] text-green-600 hover:underline"
            >
              💬 Butuh CS manusia? Chat WhatsApp →
            </a>
          </div>
        </div>
      )}
    </>
  )
}
