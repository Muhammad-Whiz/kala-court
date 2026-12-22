import { NextRequest } from 'next/server'
import { z } from 'zod'
import { fail, ok, parseBody, withUser, clientMeta } from '@/lib/api'
import { db } from '@/lib/db'
import { audit } from '@/lib/audit'

const RECORD_NOTICE =
  'Payment recorded as pending. Payments are verified manually by the platform team until a payment provider is connected, so the invoice remains issued for now.'

const bodySchema = z.object({
  invoiceId: z.string().trim().min(1, 'Invoice is required'),
  method: z.enum(['BANK_TRANSFER', 'CARD', 'WALLET', 'OTHER']),
  reference: z.string().trim().max(120).optional(),
})

export async function POST(request: NextRequest) {
  return withUser(async (user) => {
    const body = await parseBody(request, bodySchema)

    const invoice = await db.invoice.findUnique({ where: { id: body.invoiceId } })

    // Ownership check first: never reveal other users' invoices.
    if (!invoice || invoice.userId !== user.id) {
      return fail('Invoice not found', 404, 'NOT_FOUND')
    }

    if (invoice.status === 'PAID') {
      return fail('This invoice is already marked as paid', 409, 'CONFLICT')
    }
    if (invoice.status === 'CANCELLED' || invoice.status === 'REFUNDED') {
      return fail('This invoice can no longer be paid', 409, 'CONFLICT')
    }

    // Honest billing: payments are never auto completed. They stay PENDING
    // until platform staff verify them, and the invoice stays ISSUED.
    const payment = await db.payment.create({
      data: {
        invoiceId: invoice.id,
        userId: user.id,
        amount: invoice.amount,
        currency: invoice.currency,
        method: body.method,
        status: 'PENDING',
        reference: body.reference && body.reference.length > 0 ? body.reference : null,
      },
    })

    const meta = clientMeta(request)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'BILLING_PAYMENT_RECORDED',
      entity: 'Payment',
      entityId: payment.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
      metadata: {
        invoiceNumber: invoice.number,
        method: body.method,
        reference: body.reference ?? null,
        amount: invoice.amount,
        currency: invoice.currency,
        status: 'PENDING',
      },
    })

    return ok({
      payment: {
        id: payment.id,
        invoiceId: payment.invoiceId,
        amount: payment.amount,
        currency: payment.currency,
        method: payment.method,
        status: payment.status,
        reference: payment.reference,
        createdAt: payment.createdAt,
      },
      honestNotice: RECORD_NOTICE,
    })
  })
}
