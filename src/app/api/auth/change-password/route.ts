import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export const dynamic = 'force-dynamic'

/**
 * POST /api/auth/change-password
 * Change admin password. Requires:
 * - Must be logged in (valid session)
 * - Current password must match
 * - New password must meet complexity requirements:
 *   - Min 8 characters
 *   - At least 1 uppercase letter
 *   - At least 1 lowercase letter
 *   - At least 1 digit
 */
export async function POST(req: NextRequest) {
  // 1. Check if logged in
  const session = getSession(req.headers.get('cookie'))
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized - silakan login dulu' }, { status: 401 })
  }

  try {
    const { currentPassword, newPassword } = await req.json()

    // 2. Validate input
    if (!currentPassword || !newPassword) {
      return NextResponse.json({ error: 'Password lama dan baru wajib diisi' }, { status: 400 })
    }

    // 3. Verify current password
    const admin = await db.adminUser.findUnique({ where: { username: session.username } })
    if (!admin || admin.password !== currentPassword) {
      return NextResponse.json({ error: 'Password lama salah' }, { status: 400 })
    }

    // 4. Validate new password complexity
    const validation = validatePassword(newPassword)
    if (!validation.ok) {
      return NextResponse.json({ error: validation.message }, { status: 400 })
    }

    // 5. Check new password != current
    if (newPassword === currentPassword) {
      return NextResponse.json({ error: 'Password baru tidak boleh sama dengan password lama' }, { status: 400 })
    }

    // 6. Update password
    await db.adminUser.update({
      where: { username: session.username },
      data: { password: newPassword },
    })

    return NextResponse.json({
      ok: true,
      message: 'Password berhasil diubah. Silakan login ulang dengan password baru.',
    })
  } catch (e: any) {
    console.error('Change password error:', e)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}

/**
 * Password validation:
 * - Min 8 chars
 * - At least 1 uppercase
 * - At least 1 lowercase
 * - At least 1 digit
 */
export function validatePassword(password: string): { ok: boolean; message: string } {
  if (!password || password.length < 8) {
    return { ok: false, message: 'Password minimal 8 karakter' }
  }
  if (!/[A-Z]/.test(password)) {
    return { ok: false, message: 'Password harus mengandung minimal 1 huruf KAPITAL (A-Z)' }
  }
  if (!/[a-z]/.test(password)) {
    return { ok: false, message: 'Password harus mengandung minimal 1 huruf kecil (a-z)' }
  }
  if (!/[0-9]/.test(password)) {
    return { ok: false, message: 'Password harus mengandung minimal 1 angka (0-9)' }
  }
  return { ok: true, message: 'Password valid' }
}
