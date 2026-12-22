# KALA COURT: DATABASE SCHEMA

Prisma schema at `prisma/schema.prisma`, SQLite dialect over libSQL (Turso in production, local file in development). 38 models. Statuses are strings; canonical constants live in `src/lib/constants.ts`.

## Identity and access

| Model | Purpose |
|---|---|
| User | Account, role (CLIENT, LAWYER, FIRM_ADMIN, INSTITUTION, ADMIN), status, MFA secret, country/city |
| Session | Server-side device session records; tokenId matches the JWT jti; revocable |
| VerificationToken | Hashed email verification and password reset tokens with expiry |
| ClientProfile | Nationality, second nationality, address, emergency contacts, KYC status |
| LawyerProfile | Public professional profile: slug, headline, bio, bar details, fees, languages, specializations, availability, verification status, rating |
| LawFirm | Firm accounts with owner and verification status |
| FirmMember | Firm membership with OWNER, PARTNER, ASSOCIATE, PARALEGAL, STAFF roles |
| ProfessionalCredential | Bar licences, degrees, memberships with per-credential verification and reviewer |
| VerificationRequest | Admin review queue for lawyer and firm verification |

## Taxonomy

| Model | Purpose |
|---|---|
| PracticeArea | 12 seeded practice areas with keys, descriptions, icons |
| Court | Real Pakistani courts with level, province, city, jurisdiction notes |

## Matters and work

| Model | Purpose |
|---|---|
| Matter | Case rooms: reference (KC-YY-XXXXXX), client, lawyer, practice area, status, priority, court fields, opposing party |
| MatterParticipant | Per-matter access with CLIENT, LEAD_LAWYER, SUPPORTING_LAWYER, PARALEGAL, OBSERVER roles |
| CaseEvent | Timeline entries: NOTE, FILING, HEARING, DECISION, STATUS_CHANGE, DOCUMENT, PAYMENT |
| Hearing | Court dates with SCHEDULED, HELD, ADJOURNED, CANCELLED plus outcome |
| Deadline | LIMITATION, FILING, COURT_ORDERED, INTERNAL deadlines with reminderDays and missed detection |
| Task | Owner and assignee tasks linked to matters with status and priority |

## Consultations, engagements, appointments

| Model | Purpose |
|---|---|
| Consultation | Client to lawyer requests with fee copied from profile, status flow and response notes |
| Engagement | Hiring proposals with fee type and amount, lifecycle to ACTIVE/COMPLETED/TERMINATED, optional linked matter |
| Appointment | Meetings with mode, status and counterparty confirm flow |

## Vault

| Model | Purpose |
|---|---|
| Folder | Nested folders per owner, optionally bound to a matter |
| Document | Binary content with SHA-256, category, current version, archive status |
| DocumentVersion | Immutable versions with hash, size and note |
| Evidence | Exhibits (PHOTO, VIDEO, AUDIO, DOCUMENT, OTHER) with hash, source, location, lock status |
| EvidenceEvent | Chain of custody: UPLOADED, VIEWED, SHARED, EXPORTED, HASH_VERIFIED, LOCKED, NOTE with actor |
| ShareLink | Expiring, view-limited public links with revocation |

## Messaging

| Model | Purpose |
|---|---|
| Conversation | Client-lawyer or matter-bound conversation with lastMessageAt |
| ConversationParticipant | Membership with lastReadAt powering read receipts |
| Message | Body plus optional document attachment |

## Intelligence and research

| Model | Purpose |
|---|---|
| AiConversation | Chat sessions with mode (ASSISTANT, SUMMARIZE, CLAUSES, COMPARE, CHRONOLOGY, ARGUMENTS) |
| AiMessage | Roles with citations and token counts |
| AiUsage | Per-query metering powering plan quotas |
| ResearchSource | Library entries: STATUTE, CASE_LAW, GUIDE, ARTICLE, DICTIONARY, PROCEDURE with jurisdiction and verification notes |
| ResearchCollection, ResearchCollectionItem | Saved personal collections, optionally linked to matters |

## Billing

| Model | Purpose |
|---|---|
| SubscriptionPlan | Bronze PKR 2,000, Premium PKR 3,499, Elite PKR 5,999, Lawyer Professional PKR 4,500, Lawyer Elite PKR 9,000 with features and limits JSON |
| Subscription | Per-user subscription with status, period end, autoRenew |
| Invoice | Numbered invoices (INV-YYYYMM-XXXXX) with type, line items, status |
| Payment | Payment records; honest PENDING until a provider is connected |

## Platform

| Model | Purpose |
|---|---|
| Review | Moderated lawyer reviews with response |
| Notification | Per-user notification records |
| AuditLog | Security and mutation audit trail with actor, IP, user agent |
| Setting | Key-value platform settings |
| ContactMessage | Contact page intake with status |
| TimeEntry | Lawyer time tracking per matter with rate and billable flag |

## Integrity rules

- Every user-owned row cascades on account deletion; matter-linked rows use SetNull to preserve matter history.
- Unique constraints: user email, lawyer slug, session tokenId, matter reference, invoice number, plan key, collection membership pairs.
- Access is enforced in API handlers (owner, assigned lawyer, or matter participant), never only in the UI.
