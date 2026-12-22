import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { handleApiError } from '@/lib/api'
import { LOCALES, LOCALE_COOKIE } from '@/lib/i18n/config'

const bodySchema = z.object({ locale: z.enum(LOCALES) })

const COOKIE_MAX_AGE = 60 * 60 * 24 * 365

// Store the public website language preference in a first-party cookie.
// Server components read it through getPreferredLocale().
export async function POST(request: NextRequest) {
  try {
    const body = bodySchema.parse(await request.json())

    const response = NextResponse.json({ data: { locale: body.locale } })
    response.cookies.set(LOCALE_COOKIE, body.locale, {
      path: '/',
      maxAge: COOKIE_MAX_AGE,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    })
    return response
  } catch (error) {
    return handleApiError(error)
  }
}
