import { PrismaClient } from '@prisma/client'
import { PrismaLibSQL } from '@prisma/adapter-libsql'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

function createDbClient(): PrismaClient {
  const useTurso = process.env.USE_TURSO === 'true'

  const url = useTurso
    ? process.env.TURSO_DATABASE_URL!
    : process.env.DATABASE_URL ?? 'file:./db/custom.db'

  const config = useTurso
    ? { url, authToken: process.env.TURSO_AUTH_TOKEN! }
    : { url }

  const adapter = new PrismaLibSQL(config)

  return new PrismaClient({ adapter })
}

export const db: PrismaClient =
  globalForPrisma.prisma ?? createDbClient()

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = db
}

export default db
