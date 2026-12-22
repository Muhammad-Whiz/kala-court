# KALA COURT: API DOCUMENTATION

## Conventions

- Base path `/api`. Node runtime. Same-origin cookie auth.
- Success: `200/201` with `{ "data": ... }`.
- Error: `4xx/5xx` with `{ "error": { "code": string, "message": string } }`.
- Auth helpers from `@/lib/api`: `ok(data, status)`, `fail(message, status, code)`, `withUser(h)`, `withRole([roles], h)`, `parseBody(request, zodSchema)`, `clientMeta(request)`.
- Audit mutations with `audit({...})` from `@/lib/audit`.
- Entitlement checks with `getEntitlements(userId)` and `checkQuota(entitlements, resource, requested)` from `@/lib/entitlements`.
- Statuses are string constants from `@/lib/constants`. IDs generated with `referenceNumber()` and `invoiceNumber()` from `@/lib/ids`.
- Never trust `role` or ownership from the request body; verify against the database.

## Auth endpoints (implemented)

| Method | Path | Notes |
|---|---|---|
| POST | `/api/auth/register` | `CLIENT` or `LAWYER` only |
| POST | `/api/auth/login` | Returns `mfaRequired` + `challengeToken` when MFA on |
| POST | `/api/auth/mfa/verify-login` | Completes MFA login |
| POST | `/api/auth/logout` | Revokes current session |
| GET | `/api/auth/me` | User + entitlements + email provider status |
| POST | `/api/auth/verify-email` | `{token}` |
| POST | `/api/auth/resend-verification` | Authed |
| POST | `/api/auth/password/forgot` | Enumeration-safe |
| POST | `/api/auth/password/reset` | `{token, password}` |
| POST | `/api/auth/password/change` | Authed |
| POST | `/api/auth/mfa/setup` | Returns QR (POST) and enables (PUT) |
| POST | `/api/auth/mfa/disable` | Password confirmed |
| GET/POST | `/api/auth/sessions` | List / revoke device sessions |

## Module endpoints

| Module | Prefix | Owner routes |
|---|---|---|
| Matters | `/api/matters`, `/api/tasks`, `/api/hearings`, `/api/deadlines`, `/api/timeline` | Matters module |
| Vault | `/api/documents`, `/api/folders`, `/api/evidence`, `/api/share` | Vault module |
| Network | `/api/lawyers`, `/api/consultations`, `/api/engagements`, `/api/reviews`, `/api/verification`, `/api/clients`, `/api/profile` | Network module |
| Intelligence | `/api/ai`, `/api/research` | Intelligence module |
| Communication | `/api/conversations`, `/api/messages` | Messaging module |
| Calendar | `/api/appointments`, `/api/calendar` | Calendar module |
| Billing | `/api/billing`, `/api/subscriptions` | Billing module |
| Notifications | `/api/notifications` | Notification centre (see below) |
| Admin | `/api/admin` | Admin module |
| Contact | `/api/contact` | Public site |
| Public data | `/api/public`, `/api/courts`, `/api/locale` | Public site read-only data and locale |

## Notification endpoints (build cycle 002)

| Method | Path | Notes |
|---|---|---|
| GET | `/api/notifications` | Authed. Latest 100 for the signed-in user with `unreadCount`; `?unread=true` filters unread |
| GET | `/api/notifications/unread-count` | Authed. Cheap counter polled by the header bell |
| PATCH | `/api/notifications/[id]` | Authed. Marks one owned notification read; 404 for rows belonging to other users |
| POST | `/api/notifications/read-all` | Authed. Marks every unread notification read for the caller |

Notification rows are written server-side by `notify()` / `notifyMany()` from `@/lib/notifications`. A failed write is logged and never breaks the triggering request. Types: `CONSULTATION_REQUESTED/ACCEPTED/DECLINED/COMPLETED/CANCELLED`, `ENGAGEMENT_PROPOSED/ACCEPTED/DECLINED/ACTIVE/COMPLETED/TERMINATED`, `MESSAGE_RECEIVED`, `HEARING_SCHEDULED`, `DEADLINE_ADDED`, `VERIFICATION_APPROVED/REJECTED`, `SUBSCRIPTION_ACTIVATED`.

## Public read endpoints (build cycle 002)

| Method | Path | Notes |
|---|---|---|
| GET | `/api/courts` | No auth. Active courts with jurisdiction notes; `?level=` and `?province=` filters |
| POST | `/api/locale` | Stores the public site language (`en` or `ur`) in the `kala_locale` first-party cookie |

Ownership rules highlights:

- Matters: access limited to `clientId`, assigned `lawyerId`, or `MatterParticipant` membership. Lawyers create matters for themselves when accepting an engagement; clients create their own.
- Documents/Evidence: owner or matter participants. Share links verify `expiresAt`, `maxViews`, `revokedAt` and log evidence access events.
- Consultations: client creates; target lawyer updates status. Fees copy from `LawyerProfile.consultationFee` server-side.
- Admin: `ADMIN` role only, re-checked per route.
