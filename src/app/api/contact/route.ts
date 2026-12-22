import { z } from 'zod'
import { db } from '@/lib/db'
import { ok, fail, parseBody, clientMeta } from '@/lib/api'
import { audit } from '@/lib/audit'

export const dynamic = 'force-dynamic'

const SUBJECTS = [
  'General',
  'Sales',
  'Lawyer onboarding',
  'Institution',
  'Security',
  'Support',
] as const

const schema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().email('A valid email is required').max(160),
  subject: z.enum(SUBJECTS),
  message: z
    .string()
    .min(10, 'Message must be at least 10 characters')
    .max(2000, 'Message must be at most 2000 characters'),
  website: z.string().max(200).optional(),
})

// Basic in-memory rate limit: 3 messages per 10 minutes per IP.
const WINDOW_MS = 10 * 60 * 1000
const MAX_PER_WINDOW = 3
const hits = new Map<string, number[]>()

function isRateLimited(ip: string): boolean {
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((time) => now - time < WINDOW_MS)
  hits.set(ip, recent)
  if (recent.length >= MAX_PER_WINDOW) return true
  recent.push(now)
  if (hits.size > 5000) {
    // Keep the map bounded; oldest keys first.
    const cutoff = now - WINDOW_MS
    for (const [key, times] of hits) {
      if (times.every((time) => time < cutoff)) hits.delete(key)
    }
  }
  return false
}

export async function POST(request: Request) {
  try {
    const body = await parseBody(request, schema)
    const meta = clientMeta(request)
    const ip = meta.ip ?? 'unknown'

    // Honeypot: only bots fill the invisible website field. Accept quietly
    // and store nothing, so bots do not learn they were caught.
    if (body.website && body.website.trim() !== '') {
      return ok({ received: true }, 201)
    }

    if (isRateLimited(ip)) {
      return fail(
        'Too many messages from this connection. Try again later.',
        429,
        'RATE_LIMITED'
      )
    }

    const record = await db.contactMessage.create({
      data: {
        name: body.name.trim(),
        email: body.email.toLowerCase().trim(),
        subject: body.subject,
        message: body.message.trim(),
        status: 'NEW',
      },
    })

    await audit({
      actorEmail: body.email.toLowerCase().trim(),
      action: 'contact.message_created',
      entity: 'ContactMessage',
      entityId: record.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: { subject: body.subject },
    })

    return ok({ received: true, id: record.id }, 201)
  } catch (error) {
    if (error instanceof z.ZodError) {
      const first = error.issues[0]
      return fail(
        first ? `${first.path.join('.') || 'input'}: ${first.message}` : 'Invalid input',
        422,
        'VALIDATION_ERROR'
      )
    }
    console.error('[contact]', error)
    return fail('The message could not be recorded. Try again in a moment.', 500, 'INTERNAL_ERROR')
  }
}
