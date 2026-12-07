import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET() {
  const [
    totalProducts,
    activeProducts,
    totalCategories,
    featuredProducts,
    pendingBroadcasts,
    sentBroadcasts,
    failedBroadcasts,
    activeChats,
    escalatedChats,
    totalSold,
  ] = await Promise.all([
    db.product.count(),
    db.product.count({ where: { isActive: true } }),
    db.category.count({ where: { isActive: true } }),
    db.product.count({ where: { isFeatured: true, isActive: true } }),
    db.broadcast.count({ where: { status: 'pending' } }),
    db.broadcast.count({ where: { status: 'sent' } }),
    db.broadcast.count({ where: { status: 'failed' } }),
    db.chatSession.count({ where: { status: 'active' } }),
    db.chatSession.count({ where: { status: 'escalated' } }),
    db.product.aggregate({ _sum: { soldCount: true } }),
  ])

  // Recent broadcasts
  const recentBroadcasts = await db.broadcast.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    include: { product: { select: { name: true, slug: true } } },
  })

  // Top products
  const topProducts = await db.product.findMany({
    where: { isActive: true },
    orderBy: { soldCount: 'desc' },
    take: 5,
    select: { id: true, name: true, slug: true, price: true, soldCount: true, imageUrl: true },
  })

  // Category distribution
  const categoryCounts = await db.category.findMany({
    where: { isActive: true },
    include: { _count: { select: { products: { where: { isActive: true } } } } },
    orderBy: { order: 'asc' },
    take: 10,
  })

  return NextResponse.json({
    counts: {
      totalProducts, activeProducts, totalCategories, featuredProducts,
      pendingBroadcasts, sentBroadcasts, failedBroadcasts,
      activeChats, escalatedChats,
      totalSold: totalSold._sum.soldCount || 0,
    },
    recentBroadcasts,
    topProducts,
    categoryCounts: categoryCounts.map(c => ({ name: c.name, count: c._count.products })),
  })
}
