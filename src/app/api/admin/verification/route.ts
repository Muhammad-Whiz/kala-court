import { NextRequest } from 'next/server'
import { ok, withRole } from '@/lib/api'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  return withRole(['ADMIN'], async () => {
    const url = new URL(request.url)
    const status = url.searchParams.get('status')?.trim() ?? ''
    const page = Math.max(1, Number(url.searchParams.get('page') ?? '1') || 1)
    const pageSize = Math.min(50, Math.max(1, Number(url.searchParams.get('pageSize') ?? '20') || 20))

    const where = status ? { status } : {}

    const [total, requests] = await Promise.all([
      db.verificationRequest.count({ where }),
      db.verificationRequest.findMany({
        where,
        orderBy: { submittedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          requestor: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              status: true,
              city: true,
              createdAt: true,
              lawyerProfile: {
                select: {
                  id: true,
                  verificationStatus: true,
                  barCouncil: true,
                  barNumber: true,
                  licenseCountry: true,
                  licenseJurisdiction: true,
                  city: true,
                  yearsExperience: true,
                  firmName: true,
                  specializations: true,
                  credentials: {
                    orderBy: { createdAt: 'asc' },
                    select: {
                      id: true,
                      type: true,
                      authority: true,
                      number: true,
                      issuedDate: true,
                      expiresAt: true,
                      verificationStatus: true,
                      notes: true,
                    },
                  },
                },
              },
            },
          },
          reviewedBy: { select: { name: true, email: true } },
        },
      }),
    ])

    return ok({
      items: requests,
      total,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize)),
    })
  })
}
