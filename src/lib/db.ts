import { PrismaClient } from '@prisma/client'

// BigInt JSON serialization — harga/hargaCoret disimpan sebagai BigInt (Int overflow protection
// untuk harga > 2.1M like 400M). Serialize sebagai Number jika safe, else string.
;(BigInt.prototype as any).toJSON = function () {
  const n = Number(this)
  return Number.isSafeInteger(n) ? n : this.toString()
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ['error', 'warn'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db