import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const url = new URL(req.url)
  const status = url.searchParams.get('status')
  const search = url.searchParams.get('q')
  const limit = parseInt(url.searchParams.get('limit') || '100')

  const where: any = {}
  if (status && status !== 'all') where.status = status
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { phone: { contains: search } },
      { whatsapp: { contains: search } },
      { email: { contains: search } },
      { address: { contains: search } },
    ]
  }

  const customers = await db.customer.findMany({
    where,
    include: { product: { select: { id: true, name: true, slug: true, price: true } } },
    orderBy: { createdAt: 'desc' },
    take: limit,
  })
  return NextResponse.json({ customers })
}

export async function POST(req: NextRequest) {
  // Public endpoint - customers can self-submit via contact form
  const body = await req.json()
  const { name, phone, whatsapp, email, address, productLink, productId, message, source } = body

  if (!name) return NextResponse.json({ error: 'Nama wajib diisi' }, { status: 400 })

  const customer = await db.customer.create({
    data: {
      name,
      phone,
      whatsapp: whatsapp || phone,
      email,
      address,
      productLink,
      productId: productId || null,
      message,
      source: source || 'web',
      status: 'new',
    },
    include: { product: true },
  })
  return NextResponse.json(customer)
}
