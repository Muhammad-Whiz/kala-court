import { NextRequest } from 'next/server'
import { fail, ok, withUser } from '@/lib/api'
import { db } from '@/lib/db'

function parseStringArray(raw: string | null | undefined): string[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.map((item) => String(item)) : []
  } catch {
    return []
  }
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withUser(async (user) => {
    const { id } = await params

    const invoice = await db.invoice.findUnique({
      where: { id },
      include: { payments: { orderBy: { createdAt: 'desc' } } },
    })

    // Ownership check: a user may only read their own invoices.
    if (!invoice || invoice.userId !== user.id) {
      return fail('Invoice not found', 404, 'NOT_FOUND')
    }

    return ok({
      invoice: {
        id: invoice.id,
        number: invoice.number,
        type: invoice.type,
        amount: invoice.amount,
        currency: invoice.currency,
        status: invoice.status,
        issuedAt: invoice.issuedAt,
        dueDate: invoice.dueDate,
        paidAt: invoice.paidAt,
        lineItems: parseStringArray(invoice.lineItems),
        notes: invoice.notes,
        subscriptionId: invoice.subscriptionId,
        matterId: invoice.matterId,
        payments: invoice.payments.map((payment) => ({
          id: payment.id,
          amount: payment.amount,
          currency: payment.currency,
          method: payment.method,
          status: payment.status,
          reference: payment.reference,
          createdAt: payment.createdAt,
        })),
      },
    })
  })
}
