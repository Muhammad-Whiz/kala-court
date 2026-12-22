# Changelog

All notable changes to Kala Court. Dates use the build cycle convention.

## [1.0.0] 2026-11-16

### Added

- Complete public website: homepage with the Kala Court design system, about, vision, how it works, four audience pages, practice areas, live pricing, Kala Intelligence and Kala Vault product pages, resources, public knowledge library, contact intake, FAQ, privacy, terms, security.
- Custom authentication: registration with client and lawyer tracks, login, email verification token flow, password reset and change, TOTP multi-factor authentication, device session management with revocation, middleware route protection.
- Role-aware application shell: client workspace, lawyer workspace and admin console with contextual navigation.
- Kala Matters: matter rooms with reference numbers, six workspaces (overview, timeline, hearings, deadlines, tasks, participants), stage tracking, closure and archival, plan quota enforcement.
- Kala Vault: document and evidence storage with SHA-256 integrity hashing, verification, version history, nested folders, chain-of-custody events, lock status, export reports and expiring share links with view limits.
- Kala Intelligence: provider-independent legal AI with seven working modes, plan quota enforcement, sources and limitations discipline and anti-fabrication instructions.
- Kala Network: public verified-only lawyer directory, public profiles with credentials and moderated reviews, consultation lifecycle, engagement workflow with automatic matter creation, client CRM for lawyers.
- Messaging: relationship-gated conversations, short-polling sync, read receipts, unread counts, document attachments.
- Calendar: unified month view across hearings, appointments and deadlines with appointment confirmation flow.
- Billing: five subscription plans with official PKR pricing, entitlement system enforcing matter, document, storage and AI quotas, invoice generation, honest pending-payment state with manual admin activation, time tracking for lawyers.
- Admin console: platform overview, user suspension, verification queue with approval workflow, matter oversight, subscription activation, payments view, audit log viewer, contact inbox, review moderation.
- Research library: factual procedure guides, statute references using real statute names, legal dictionary, saved collections.
- Database: 38 model schema on libSQL (Turso production, local file development) with seeds for plans, practice areas, courts and research entries.
- Documentation suite in docs/ with the 200 feature registry and the working todo registry.

### Honesty notes

- Email delivery is not connected; verification and reset flows are fully built and their links are logged server side, with the state communicated honestly in the interface.
- Payment provider is not connected; invoices are issued and subscriptions stay awaiting-payment until an administrator confirms payment received outside the platform.
- 89 of the 200 specified features shipped in this release; the rest are tracked in the registry with scheduled build stages.

### Security

- bcrypt password hashing, HttpOnly session cookies with server-side revocation, TOTP second factor, audit logging of authentication and mutation events, least-privilege matter access enforced server side, upload size and MIME validation, enumeration-safe password reset.
