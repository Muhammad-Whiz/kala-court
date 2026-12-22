<p align="center">
  <img src="public/kala-monogram.svg" width="72" alt="Kala Court seal" />
</p>

<h1 align="center">Kala Court</h1>

<p align="center">
  A global legal operating system. Matters, secure evidence, legal intelligence, research and a verified lawyer network, built first for Pakistan.
</p>

<p align="center">
  <a href="https://kalacourt.vercel.app">Production</a> ·
  <a href="#modules">Modules</a> ·
  <a href="#stack">Stack</a> ·
  <a href="#setup">Setup</a> ·
  <a href="#documentation">Documentation</a>
</p>

---

## What this is

Kala Court is a complete digital legal ecosystem, not a law firm website and not a generic dashboard:

- **Kala OS.** Role-aware workspaces for clients, lawyers and platform administrators.
- **Kala Matters.** Case rooms with reference numbers, stages, hearings, deadlines, tasks and a full activity timeline.
- **Kala Vault.** Documents and evidence with SHA-256 integrity hashing, version history, expiring share links and chain-of-custody records.
- **Kala Intelligence.** Legal AI that states its jurisdiction, cites its sources and refuses to invent the law.
- **Kala Network.** A lawyer marketplace where only bar-verified advocates are publicly listed, with consultations, engagements and moderated reviews.

Two principles run through every feature. Nothing is faked: empty states are honest, dashboards show live data, and payments stay pending until a provider is actually connected. And every claim states its limits: hashing proves a file has not changed since upload, it does not prove factual authenticity, and the product says so.

## Modules

| Area | Routes |
|---|---|
| Public website | `/`, `/about`, `/vision`, `/how-it-works`, `/pricing`, `/security` and more |
| Lawyer marketplace | `/find-a-lawyer`, `/lawyers/[slug]` |
| Client workspace | `/dashboard` (matters, documents, vault, messages, calendar, billing, settings) |
| Lawyer workspace | `/dashboard` (practice overview, consultations, clients, tasks, profile, verification) |
| Admin console | `/admin` (users, verification, matters, subscriptions, payments, audit) |
| Legal AI | `/dashboard/intelligence` |
| Research library | `/library`, `/dashboard/research` |

## Stack

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS 4 with a token-driven design system (Alabaster, Warm Linen, Deep Obsidian, Sovereign Brass)
- shadcn/ui components, Lucide icons
- Prisma 6 over libSQL: Turso in production, local file in development
- Custom session auth: bcrypt passwords, HttpOnly JWT sessions with server-side revocation, TOTP multi-factor
- Self-hosted Instrument Serif and Inter

## Setup

```bash
bun install

# Configure environment (see .env.example)
#   USE_TURSO=false          local file database
#   USE_TURSO=true           Turso production database
cp .env.example .env

bun run db:push       # create schema
bun run seed          # seed plans, practice areas, courts, research entries
bun run dev
```

Environment variables are documented in `.env.example`. Secrets never live in the repository; they are configured per environment.

## Documentation

The complete document suite lives in `docs/`:

- `KALA_MASTER_BLUEPRINT.md` product definition and module map
- `KALA_ARCHITECTURE.md` stack, structure and API conventions
- `KALA_DESIGN_SYSTEM.md` official colour and typography system
- `KALA_SECURITY_MODEL.md` what is protected and what each control proves
- `KALA_DATABASE_SCHEMA.md` data model
- `KALA_API_DOCUMENTATION.md` endpoint reference
- `KALA_FEATURE_REGISTRY.md` the 200 feature specification with status
- `KALA_TODO_REGISTRY.md` working task list
- `KALA_DEVELOPMENT_LOG.md` and `KALA_DEPLOYMENT_LOG.md` build history
- `CHANGELOG.md` release notes

## Licence

Proprietary. All rights reserved, Kala Court.
