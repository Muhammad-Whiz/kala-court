# KALA COURT: MASTER BLUEPRINT

**Product:** Kala Court
**Category:** Global legal operating system
**Production domain:** https://kalacourt.vercel.app
**Deployment:** Vercel (application) + Turso libSQL (database)
**First market:** Pakistan
**Status document set:** This file is part of the KALA document suite listed in `docs/`.

## What Kala Court is

Kala Court is a complete digital legal ecosystem. It is not a law firm website, not a generic SaaS dashboard, and not a simple lawyer directory. It combines:

1. **Kala OS.** The overall operating environment: role-aware workspaces for clients, lawyers, firms, institutions and administrators.
2. **Kala Matters.** Legal case management: matter rooms, stages, hearings, deadlines, tasks and timelines.
3. **Kala Vault.** Secure evidence and document management: hashed files, versions, expiring share links and chain-of-custody records.
4. **Kala Intelligence.** Legal AI with jurisdiction awareness, source discipline and explicit limitations.
5. **Kala Network.** The lawyer and law firm marketplace with verification, consultations, engagements and reviews.

## Guiding principles

- Real functionality over mockups. Every button does something.
- No fabricated data. No invented lawyers, judgments, reviews or statistics.
- Honest limitations. The product states what hashing proves, what AI cannot do, and which integrations await credentials.
- Confidentiality as a first-class requirement.
- Pakistan first, globally ready. Jurisdiction, currency and verification are configured per country.

## Module map

| Module | Public entry | Application entry |
|---|---|---|
| Public website | `/` and marketing routes | n/a |
| Authentication | `/login`, `/register` | `/dashboard`, `/admin` |
| Client OS | `/find-a-lawyer` | `/dashboard` |
| Lawyer OS | `/for-lawyers`, `/lawyers/[slug]` | `/dashboard` |
| Admin console | n/a | `/admin` |
| Kala Intelligence | `/intelligence` | `/dashboard/intelligence` |
| Kala Vault | `/vault` | `/dashboard/vault`, `/dashboard/documents` |
| Kala Network | `/find-a-lawyer`, `/lawyers/[slug]` | `/dashboard/find-lawyer`, `/dashboard/consultations` |
| Research | `/resources`, `/library` | `/dashboard/research` |
| Billing | `/pricing` | `/dashboard/billing` |

See `KALA_FEATURE_REGISTRY.md` for the complete 200 feature specification with implementation status, and `KALA_TODO_REGISTRY.md` for the working task list.
