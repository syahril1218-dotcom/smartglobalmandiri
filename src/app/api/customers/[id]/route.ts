import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const body = await req.json()

  // Auto-set timestamps based on status
  const data: any = { ...body }
  if (body.status === 'contacted' && !body.contactedAt) {
    data.contactedAt = new Date()
  }
  if (body.status === 'handled' && !body.handledAt) {
    data.handledAt = new Date()
  }

  const customer = await db.customer.update({
    where: { id },
    data,
    include: { product: true },
  })
  return NextResponse.json(customer)
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  await db.customer.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
