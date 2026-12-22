# KALA COURT: SECURITY MODEL

Kala Court treats lawyer-client confidentiality as a first-class engineering requirement. This document states exactly what is implemented, and equally exactly what each control does and does not prove. No control is described as unbreakable, because nothing is.

## Authentication

- Passwords are hashed with bcrypt (cost 12). Plaintext passwords are never stored or logged.
- Sessions are HS256 JWTs signed with `AUTH_SECRET`, stored in HttpOnly, SameSite=Lax cookies (Secure in production).
- Every session token maps to a server-side `Session` record so that sessions can be listed per device and revoked instantly. Middleware and every API route re-verify both the token and the session record.
- Password reset revokes all sessions.
- Optional TOTP multi-factor authentication: secret generation, QR enrolment, code verification at setup and at login (time-window 1).
- Login failures are rate-limited at the application layer by audit observation; credential responses are generic to prevent account enumeration.

## Authorisation

- Roles: `CLIENT`, `LAWYER`, `FIRM_ADMIN`, `INSTITUTION`, `ADMIN`.
- Ordinary users can never self-assign verified professional, judicial or admin status. Lawyer and firm verification run through an admin review queue (`VerificationRequest`).
- Judicial or institutional participation is provisioned by administrators and is never a marketplace role. Judges cannot be hired through Kala Network.
- Matter access requires explicit participant membership (`MatterParticipant`) or ownership. API handlers re-check membership server-side for every read and write.
- Admin console is role-gated in middleware and again in each route handler.

## Data protection

- Transport: TLS in production (Vercel).
- Storage: database-level access controls; files stored as binary blobs with per-plan storage quotas; per-file cap 10 MB.
- Integrity: every document and evidence file is hashed with SHA-256 at upload. Re-verification compares the current bytes to the recorded hash.
- Chain of custody: `EvidenceEvent` records uploads, views, shares, exports, hash verifications and locks with actor, time and details. Reports are exportable.
- **What hashing proves:** that file bytes are unchanged since the recorded upload. **What hashing does not prove:** that the underlying photo or video is factually authentic or unedited before upload. The product states this distinction to users and never claims otherwise.
- **Encryption statement:** traffic is TLS-encrypted. Files are stored under database access controls with hashing integrity. Client-side end-to-end encryption with user-held keys, key recovery and authorised AI access is designed but not yet enabled; it is tracked in the feature registry and will ship with its own documented key model. We do not claim at-rest E2E encryption today.

## AI boundaries

- Kala Intelligence instructs its models to distinguish legal information from legal advice, to cite identifiable sources for legal claims, to state jurisdiction and date limitations, and to refuse to fabricate laws, cases, judgments or citations.
- Confidential case content is not sent to third parties. The AI adapter is provider-independent; provider configuration and credentials are server-side only.
- AI usage is metered per user and enforced against plan quotas.

## Infrastructure

- Rate limiting: application-level checks on authentication and AI endpoints; edge-level rate limiting is a documented next step.
- Input validation: Zod on every mutating endpoint; upload validation by size and MIME type.
- Audit logging: `AuditLog` records authentication events, registrations, password changes, verification decisions, matter mutations, subscription changes and admin actions with actor, IP and user agent.
- Upload malware scanning is a documented integration point awaiting a scanning provider credential.
- Backups: Turso provides storage replication; point-in-time backup policy is an operational task tracked in the deployment log.

## Privacy

- Data retention and deletion workflows: account deletion erases user content through cascading database relations; audit entries retain actor identity minimal fields for security integrity.
- Email addresses are used for authentication and product notices only.
- International data residency planning is tracked in the feature registry for the multi-country phase.

## Reporting

Security issues can be reported through the contact page. We ask for responsible disclosure and will acknowledge reports.
