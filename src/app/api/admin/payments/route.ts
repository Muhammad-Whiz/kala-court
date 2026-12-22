import { ok, withRole } from '@/lib/api'
import { db } from '@/lib/db'

// Honest constant: no payment provider is connected to the platform yet.
export const PAYMENT_PROVIDER_STATUS = 'none' as const

export async function GET() {
  return withRole(['ADMIN'], async () => {
    const [invoices, payments, invoiceCount, paymentCount] = await Promise.all([
      db.invoice.findMany({
        take: 100,
        orderBy: { issuedAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          subscription: { select: { plan: { select: { key: true, name: true } } } },
          matter: { select: { reference: true, title: true } },
          payments: { orderBy: { createdAt: 'desc' } },
        },
      }),
      db.payment.findMany({
        take: 100,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          invoice: { select: { id: true, number: true, status: true } },
        },
      }),
      db.invoice.count(),
      db.payment.count(),
    ])

    return ok({
      paymentProvider: PAYMENT_PROVIDER_STATUS,
      invoices,
      payments,
      totals: {
        invoices: invoiceCount,
        payments: paymentCount,
      },
    })
  })
}
