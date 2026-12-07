import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export const dynamic = 'force-dynamic'

/** Get all category layouts. */
export async function GET() {
  const layouts = await db.categoryLayout.findMany()
  return NextResponse.json({ layouts })
}

/** Upsert a category layout. */
export async function POST(req: NextRequest) {
  const session = getSession(req.headers.get('cookie'))
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { categoryId, showImage, showName, imagePosition, namePosition, cardSize, columnsMobile, columnsDesktop } = body
  if (!categoryId) return NextResponse.json({ error: 'categoryId wajib diisi' }, { status: 400 })

  const layout = await db.categoryLayout.upsert({
    where: { categoryId },
    create: {
      id: categoryId,
      categoryId,
      showImage: showImage !== false,
      showName: showName !== false,
      imagePosition: imagePosition || 'top',
      namePosition: namePosition || 'bottom',
      cardSize: cardSize || 'medium',
      columnsMobile: columnsMobile || 2,
      columnsDesktop: columnsDesktop || 6,
    },
    update: {
      showImage: showImage !== false,
      showName: showName !== false,
      imagePosition: imagePosition || 'top',
      namePosition: namePosition || 'bottom',
      cardSize: cardSize || 'medium',
      columnsMobile: columnsMobile || 2,
      columnsDesktop: columnsDesktop || 6,
    },
  })
  return NextResponse.json(layout)
}
