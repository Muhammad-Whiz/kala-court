import { ok, withUser } from '@/lib/api'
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

export async function GET() {
  return withUser(async (user) => {
    const invoices = await db.invoice.findMany({
      where: { userId: user.id },
      orderBy: { issuedAt: 'desc' },
      take: 100,
      include: { payments: { orderBy: { createdAt: 'desc' } } },
    })

    return ok({
      items: invoices.map((invoice) => ({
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
        payments: invoice.payments.map((payment) => ({
          id: payment.id,
          amount: payment.amount,
          currency: payment.currency,
          method: payment.method,
          status: payment.status,
          reference: payment.reference,
          createdAt: payment.createdAt,
        })),
      })),
    })
  })
}
