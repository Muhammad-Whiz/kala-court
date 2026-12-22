import { NextResponse } from 'next/server'
import { ZodError, ZodSchema } from 'zod'
import { AuthError, getSessionUser, type AuthUser } from './auth'
import type { Role } from './constants'

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ data }, { status })
}

export function fail(
  message: string,
  status = 400,
  code = 'BAD_REQUEST'
): NextResponse {
  return NextResponse.json({ error: { code, message } }, { status })
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof AuthError) {
    return fail(error.message, error.statusCode, error.statusCode === 401 ? 'UNAUTHORIZED' : 'FORBIDDEN')
  }
  if (error instanceof ZodError) {
    const first = error.issues[0]
    return fail(
      first ? `${first.path.join('.') || 'input'}: ${first.message}` : 'Invalid input',
      422,
      'VALIDATION_ERROR'
    )
  }
  console.error('[api-error]', error)
  const message =
    error instanceof Error ? error.message : 'Internal server error'
  return fail(message, 500, 'INTERNAL_ERROR')
}

export async function withUser(
  handler: (user: AuthUser) => Promise<NextResponse>
): Promise<NextResponse> {
  try {
    const user = await getSessionUser()
    if (!user) return fail('Authentication required', 401, 'UNAUTHORIZED')
    return await handler(user)
  } catch (error) {
    return handleApiError(error)
  }
}

export async function withRole(
  roles: Role[],
  handler: (user: AuthUser) => Promise<NextResponse>
): Promise<NextResponse> {
  try {
    const user = await getSessionUser()
    if (!user) return fail('Authentication required', 401, 'UNAUTHORIZED')
    if (!roles.includes(user.role)) {
      return fail('Insufficient permissions', 403, 'FORBIDDEN')
    }
    return await handler(user)
  } catch (error) {
    return handleApiError(error)
  }
}

export async function parseBody<T>(
  request: Request,
  schema: ZodSchema<T>
): Promise<T> {
  let json: unknown
  try {
    json = await request.json()
  } catch {
    throw new AuthError('Request body must be valid JSON', 400)
  }
  return schema.parse(json)
}

export function clientMeta(request: Request): { ip?: string; userAgent?: string } {
  const forwarded = request.headers.get('x-forwarded-for')
  const ip = forwarded ? forwarded.split(',')[0].trim() : undefined
  const userAgent = request.headers.get('user-agent') ?? undefined
  return { ip, userAgent }
}
