# KALA COURT: DEVELOPMENT LOG

## Build cycle 001: v1.0 foundation build

**Date:** 16 November 2026
**Objective:** Transform the Kala Court project from scaffold to production legal operating system and deploy to Vercel with Turso.

### Completed work

1. **Foundation.** Inspected the repository, installed the libSQL client and Prisma driver adapter, designed the complete 38 model relational schema, implemented the Turso-aware database client, and pushed the schema to both the local development database and the Turso production database.
2. **Design system.** Implemented the official colour tokens (Alabaster White, Warm Linen, Deep Obsidian, Sovereign Brass), the Instrument Serif and Inter typography stack self-hosted as woff2, the five signature rules, and the full component vocabulary including brand photography generated for the homepage.
3. **Authentication.** Built registration with role restrictions, login with generic failure responses, hashed email verification and password reset tokens, TOTP multi-factor enrolment and login challenge, device session listing and revocation, password change with global sign-out, and middleware route protection. An admin account is provisioned directly in the database; ordinary users cannot self-assign elevated roles.
4. **Client OS.** Dashboard overview with live counts and entitlements, matters list and matter rooms with six tabs (overview, timeline, hearings, deadlines, tasks, participants), personal task board, calendar with unified hearings, appointments and deadlines, documents and evidence vault, messaging, billing, research library.
5. **Lawyer OS.** Practice overview, matters portfolio, client relationship list, consultation inbox with accept, decline and complete, engagement proposals with automatic matter creation, tasks, documents, evidence review, availability editor, professional profile editor with verification submission, invoice generation, time tracking, practice analytics.
6. **Kala Network.** Public directory with filters, public profiles with credentials and moderated reviews, consultation booking with published fees, hiring workflow with engagements, review submission restricted to completed relationships.
7. **Kala Vault.** Upload with 10 MB cap and MIME validation, SHA-256 hashing with re-verification, version history, nested folders, evidence with chain of custody events, lock status, export reports, expiring share links with view limits.
8. **Kala Intelligence.** Provider-independent AI layer with the Z.ai provider, seven modes (assistant, summarise, clause detection, comparison, chronology, arguments, notice drafting), quota enforcement from plan entitlements, sources and limitations discipline in every system prompt, anti-fabrication rules.
9. **Billing.** Five seeded plans with official pricing, subscription lifecycle with honest pending payment state, invoice generation, payment records, plan change and cancellation with period end handling, entitlements that apply plan limits only while a subscription is active.
10. **Admin console.** Platform overview with live counts, user management with suspension, lawyer directory, verification queue with approval that publishes credentials and seals, matter oversight, subscription activation after manual payment confirmation, payments view with honest provider status, audit log viewer, contact inbox, review moderation.
11. **Public website.** Homepage with all sixteen sections, about, vision, how it works, four audience pages, practice areas, pricing from live plans, Intelligence and Vault product pages, resources, public knowledge library, contact with database intake, FAQ, privacy, terms, security, forty and error pages.
12. **Research content.** Twenty five factual entries: eleven procedure guides and statute references using real statute names with verification notes, fourteen legal dictionary entries, eight real Pakistani courts, twelve practice areas, five subscription plans.

### Files changed

The full tree under `src/`, `prisma/schema.prisma`, `scripts/seed.ts`, `docs/`, `public/`. See the repository history for the complete diff.

### Database changes

- Schema: 38 models pushed to local and Turso databases.
- Seeds: plans, practice areas, courts, research sources applied to both.
- Production state: zero user accounts, zero test data, reference data only.

### Verified in this cycle

- ESLint passes with zero errors and zero warnings.
- End to end API flows: register, login, MFA, matter creation with quota rejection, document upload with hashing, hash verification, evidence with custody events, share links, hearings, deadlines, tasks, unified calendar, AI chat with correct real statute references, clause detection, subscription with pending payment, lawyer registration, verification submission, admin approval, directory listing, consultation lifecycle, engagement with matter creation, messaging with relationship rules, review moderation.
- Browser verification: homepage, login, dashboard, matter room, Intelligence workspace, evidence vault, settings and security, admin console, mobile layouts.
- Production deployment verified: homepage, auth, public data APIs, registration.

### Known issues

- Email delivery is not connected: verification and reset links are logged server side and surfaced honestly in the UI. Awaiting provider credentials.
- Payment provider not connected: subscriptions activate only after manual admin confirmation of payment received outside the platform.
- AI usage requires the configured provider to be reachable; failures surface honest error messages.

### Next execution instructions

1. Connect an email provider (Resend recommended) and set EMAIL_PROVIDER plus RESEND_API_KEY.
2. Connect a payment provider for Pakistan (JazzCash or EasyPaisa first, Stripe for cards) and wire webhooks to flip invoices and subscriptions automatically.
3. Build the in-app notification centre (Notification model already exists).
4. Ship remaining SYSTEM 13 and SYSTEM 16 items starting with the public court directory using the seeded court data.
5. Begin the Urdu translation layer.

## Build cycle 002: court directory, notification centre, Urdu layer

**Date:** 17 November 2026
**Objective:** Ship the next three priority features from the registry: the public court directory with jurisdiction information (SYSTEM 13 items 121 and 122), the in-app notification centre on the existing Notification model, and the first slice of the Urdu translation layer for the public website.

### Completed work

1. **Public court directory.** New `/courts` page in the public group serving the eight seeded Pakistani courts from the database: grouped by court level (apex, special, high court), each card carrying the factual jurisdiction notes, city, province and address from the reference data, plus a province coverage strip computed from the rows. A public `/api/courts` endpoint with `?level=` and `?province=` filters mirrors `/api/lawyers`. Courts link added to the public header navigation and the footer Resources column.
2. **Notification centre.** `notify()` and `notifyMany()` in `src/lib/notifications.ts` persist rows and swallow failures so the triggering request never breaks. Four API routes: list with unread count, per-item mark read with ownership check, mark all read, and a cheap unread counter. The dashboard header gained a bell with an unread badge that polls every sixty seconds and on focus, a dropdown of the latest ten entries with per-type icons, and a full centre page at `/dashboard/notifications` with All and Unread tabs, added to both client and lawyer navigation. Notifications are wired into nine flows: consultation requested, accepted, declined, completed and cancelled; engagement proposed, accepted, declined, started, completed and terminated; message received; hearing scheduled; deadline added; verification approved and rejected; subscription activation. The actor never receives a notification for their own action.
3. **Urdu translation layer.** Cookie-based locale (`kala_locale`, set through `POST /api/locale`), an EN/اردو segmented toggle in the public header (desktop and mobile), and typed English and Urdu dictionaries with English fallback per key. The public shell carries `lang`, `dir` and the `locale-ur` class when Urdu is selected, mirroring the layout for RTL. Noto Nastaliq Urdu is self-hosted (Arabic subset woff2 with an explicit unicode-range) so Urdu glyphs render in Nastaliq while Latin court names, addresses and numbers keep the Inter app font. Translated this cycle: full header navigation, full footer, and the entire court directory page including level labels and calls to action. Untranslated pages stay English and remain fully readable.
4. **Maintenance fix.** `/api/auth/resend-verification` called `audit()` without importing it, so the route always returned 500 after creating the token. Import restored and verified by type check.

### Files changed

- Added: `src/app/(public)/courts/page.tsx`, `src/app/api/courts/route.ts`, `src/lib/notifications.ts`, `src/lib/i18n/` (config, dictionaries, server), `src/app/api/notifications/` (list, `[id]`, read-all, unread-count), `src/app/api/locale/route.ts`, `src/components/notifications/notification-bell.tsx`, `src/components/notifications/notifications-center.tsx`, `src/app/dashboard/notifications/page.tsx`, `src/components/public/locale-toggle.tsx`, `src/fonts/NotoNastaliqUrdu-Arabic.woff2`.
- Modified: `src/lib/i18n/*`, `src/components/kala/site-shell.tsx`, `public-header.tsx`, `public-footer.tsx`, `dashboard-shell.tsx`, `navigation.ts`, `src/app/globals.css`, and nine API routes that now emit notifications (consultations, engagements, messages, matters hearings and deadlines, admin verification, admin subscriptions). Docs registries updated.

### Database changes

- None. The Court and Notification models already existed in the schema pushed in cycle 001. Turso production verified read-only: 8 courts present, Notification table ready, zero user rows. Reference seeds unchanged.

### Verified in this cycle

- ESLint passes with zero errors and zero warnings.
- End to end API flows on a local test database with three fresh accounts: lawyer verification approval, consultation booking and acceptance, engagement proposal and acceptance with automatic matter creation, hearing scheduling, deadline addition, direct message delivery, subscription activation. Nine distinct notification types observed with correct recipient targeting and no self-notifications.
- Read state: single mark read, mark all read, unread counts scoped per user.
- Browser verification: `/courts` in English and Urdu (desktop and 390px mobile), language toggle persistence across pages, RTL mirroring of the public shell, Nastaliq rendering of Urdu chrome with Inter fallback on Latin data, bell badge with unread count, dropdown open, click-through navigation with read-state update, notifications centre page.

### Known issues

- Unchanged from cycle 001: email delivery and online payment remain unconnected; notifications are in-app only until the email provider lands.
- The Urdu layer covers public chrome and the court page; remaining public pages translate key by key in upcoming cycles. Dashboard translations are not started.
- Pre-existing TypeScript strictness warnings in `src/middleware.ts`, `src/lib/api-client.ts` and the library search page remain (build ignores them by config); no new type errors were introduced in this cycle.

### Next execution instructions

1. Translate the remaining public pages (how it works, pricing, about, audience pages) key by key and extend the dictionary.
2. Notification preferences and email notification digests once the email provider is connected.
3. Continue SYSTEM 13: public hearing schedules and court filing deadline presets per forum.
4. Extend court reference data with district judiciary and tribunals; wire matter rooms to pick courts from the directory.
