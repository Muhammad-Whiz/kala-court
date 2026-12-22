# KALA COURT: ARCHITECTURE

## Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript 5.
- **Styling:** Tailwind CSS 4 with a token-driven design system in `src/app/globals.css`.
- **Components:** shadcn/ui (New York) on Radix primitives, Lucide icons.
- **Database:** libSQL (Turso in production, local file in development) through Prisma 6 with the `@prisma/adapter-libsql` driver adapter.
- **Auth:** Custom session auth. bcryptjs password hashing, HS256 JWT session tokens (`jose`) in HttpOnly cookies, server-side session records for device management and revocation, TOTP MFA (`otpauth`).
- **AI:** Provider-independent adapter in `src/lib/ai/` with the Z.ai SDK as the first configured provider.
- **Files:** Stored in the database as binary blobs with SHA-256 integrity hashing. Per-file cap 10 MB. Plan-level storage entitlements enforced server-side.

## Why this shape

Vercel serverless functions cannot host persistent WebSocket servers, so real-time messaging uses short-interval polling over standard REST. The libSQL driver adapter keeps a single Prisma schema for both the local file database and Turso, so development and production run identical code paths.

## Directory map

```
src/
  app/
    page.tsx                  Homepage
    (public)/                 Public marketing pages (shared SiteShell)
    login, register, ...      Auth pages
    dashboard/                Client OS and Lawyer OS (AppShell)
    admin/                    Admin console (AdminShell)
    api/                      REST API routes (Node runtime)
  components/
    ui/                       shadcn/ui primitives
    kala/                     Brand and shell components
    <module>/                 Feature components per module
  lib/
    db.ts                     Prisma client over libSQL adapter
    auth.ts, jwt.ts           Session auth core
    api.ts                    API helpers (ok/fail/withUser/withRole)
    entitlements.ts           Plan limits and quota checks
    constants.ts              Canonical status strings
    audit.ts                  Audit log writer
    totp.ts                   MFA helpers
    mailer.ts                 Email interface (provider awaiting connection)
    ai/                       AI provider abstraction
    api-client.ts             Typed fetch helpers for the frontend
  middleware.ts               Route protection for /dashboard and /admin
prisma/schema.prisma          Full database schema
scripts/seed.ts               Idempotent seed (plans, areas, courts, research)
docs/                         KALA document suite
```

## API conventions

- Success: `{ "data": ... }`. Error: `{ "error": { "code", "message" } }`.
- Auth helpers: `withUser(handler)` and `withRole([...roles], handler)`.
- Input validation with Zod in every mutating route.
- Mutation routes write audit entries through `src/lib/audit.ts`.
- Ownership checks are always server-side. Client role claims are never trusted from the request body.
- All datetime values are ISO strings. Case references, invoice numbers, dates and amounts render with tabular numerals.

## Status values

Statuses are strings stored in SQLite. The canonical constants live in `src/lib/constants.ts`. Prisma enums are not used because SQLite dialect does not support them.

## Data flow for sensitive operations

1. Frontend calls the REST API with same-origin credentials.
2. Route handler verifies the session (JWT + server session record, not revoked).
3. Zod validates the payload.
4. Entitlement checks enforce plan limits (matters, storage, AI queries, documents).
5. Ownership or participant membership is verified against the database.
6. Mutation executes and an audit entry is written.
