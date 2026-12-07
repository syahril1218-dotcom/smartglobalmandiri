import { NextRequest, NextResponse } from 'next/server'
import { login, setSessionCookie } from '@/lib/auth'

export async function POST(req: NextRequest) {
  const { username, password } = await req.json()
  if (!username || !password) {
    return NextResponse.json({ error: 'Username dan password wajib diisi' }, { status: 400 })
  }
  const session = await login(username, password)
  if (!session) {
    return NextResponse.json({ error: 'Username atau password salah' }, { status: 401 })
  }
  const res = NextResponse.json({ ok: true, session })
  res.headers.set('Set-Cookie', setSessionCookie(session))
  return res
}
