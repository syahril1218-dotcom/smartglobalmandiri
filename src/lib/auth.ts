/** Simple cookie-based admin auth (NOT for production — replace with NextAuth in real deployment). */
import { db } from './db'

export const SESSION_COOKIE = 'sbk_admin_session'
const SESSION_MAX_AGE = 60 * 60 * 24 * 7 // 7 days

export interface AdminSession {
  id: string
  username: string
  name: string
  role: string
}

function encode(s: string): string {
  return Buffer.from(s).toString('base64')
}

function decode(s: string): string {
  try { return Buffer.from(s, 'base64').toString('utf-8') } catch { return '' }
}

export async function login(username: string, password: string): Promise<AdminSession | null> {
  const admin = await db.adminUser.findUnique({ where: { username } })
  if (!admin || admin.password !== password) return null
  return {
    id: admin.id,
    username: admin.username,
    name: admin.name,
    role: admin.role,
  }
}

export function setSessionCookie(session: AdminSession): string {
  const data = encode(JSON.stringify({ ...session, exp: Date.now() + SESSION_MAX_AGE * 1000 }))
  return `${SESSION_COOKIE}=${data}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE}`
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
}

export function getSession(cookieHeader: string | null): AdminSession | null {
  if (!cookieHeader) return null
  const match = cookieHeader.match(new RegExp(`${SESSION_COOKIE}=([^;]+)`))
  if (!match) return null
  try {
    const data = JSON.parse(decode(match[1]))
    if (!data.exp || data.exp < Date.now()) return null
    return { id: data.id, username: data.username, name: data.name, role: data.role }
  } catch {
    return null
  }
}

export async function requireAdmin(cookieHeader: string | null): Promise<AdminSession> {
  const s = getSession(cookieHeader)
  if (!s) {
    throw new Error('Unauthorized')
  }
  return s
}
