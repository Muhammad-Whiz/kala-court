// Provision an administrator account directly in the database.
// Usage:
//   USE_TURSO=true bun run scripts/create-admin.ts admin@yourdomain.com "Strong Password 2026" "Your Name"
// Omit USE_TURSO to create the admin in the local development database.

import { config } from 'dotenv'
config()

import { PrismaClient } from '@prisma/client'
import { PrismaLibSQL } from '@prisma/adapter-libsql'
import bcrypt from 'bcryptjs'

const useTurso = process.env.USE_TURSO === 'true'
const cfg = useTurso
  ? { url: process.env.TURSO_DATABASE_URL!, authToken: process.env.TURSO_AUTH_TOKEN! }
  : { url: process.env.DATABASE_URL ?? 'file:./db/custom.db' }

const db = new PrismaClient({ adapter: new PrismaLibSQL(cfg) })

async function main() {
  const [email, password, name] = process.argv.slice(2)

  if (!email || !password || !name) {
    console.error('Usage: USE_TURSO=true bun run scripts/create-admin.ts <email> <password> <name>')
    process.exit(1)
  }
  if (password.length < 10) {
    console.error('Password must be at least 10 characters.')
    process.exit(1)
  }

  const normalizedEmail = email.toLowerCase().trim()
  const existing = await db.user.findUnique({ where: { email: normalizedEmail } })
  if (existing) {
    console.error('An account with this email already exists.')
    process.exit(1)
  }

  const passwordHash = await bcrypt.hash(password, 12)
  const user = await db.user.create({
    data: {
      email: normalizedEmail,
      name,
      passwordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
      emailVerified: true,
    },
  })

  console.log(`Administrator created: ${user.email} (${user.id}) on ${useTurso ? 'TURSO production' : 'local'} database.`)
  console.log('Sign in at /login. This account was verified at creation because no email provider is connected yet.')
  await db.$disconnect()
}

main().catch((error) => {
  console.error('Failed:', error)
  process.exit(1)
})
