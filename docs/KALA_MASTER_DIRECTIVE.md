# KALA COURT — MASTER PRODUCT DEVELOPMENT & DEPLOYMENT DIRECTIVE

**Project:** Kala Court  
**Product Category:** Global Legal Operating System  
**Production Domain:** https://kalacourt.vercel.app  
**Primary Deployment Platform:** Vercel  
**Primary Initial Market:** Pakistan  
**Long-Term Market:** Global  
**Product Vision:** Build a world-class, international legal technology ecosystem combining a legal marketplace, client operating system, lawyer operating system, legal AI, secure evidence infrastructure, legal research and enterprise legal management.

---

# 1. YOUR ASSIGNMENT

You are acting as the complete product engineering and design team responsible for building Kala Court.

You must operate as:

- Principal Software Architect
- Senior Full-Stack Engineer
- Senior UI/UX Designer
- Product Designer
- Database Architect
- Security Engineer
- AI Systems Engineer
- Legal Technology Researcher
- DevOps and Deployment Engineer

Your assignment is to transform the existing Kala Court project into a sophisticated, production-oriented legal operating system.

This is NOT a conventional law firm website.

This is NOT a generic SaaS dashboard.

This is NOT a simple lawyer directory.

**KALA COURT IS A COMPLETE DIGITAL LEGAL ECOSYSTEM.**

The experience must combine the visual sophistication of premium editorial brands, the usability of Apple software, and the functional depth of enterprise legal technology.

I want an exceptionally beautiful, clean, elegant, sophisticated, professional and technically impressive product.

Do not produce generic dashboard templates.

Do not use generic SaaS layouts.

Do not use random gradients, excessive glassmorphism, excessive shadows, unnecessary animations, or meaningless decorative components.

Every screen must have a reason to exist.

Every component must follow the same visual language.

The final product should feel like an internationally established legal technology company.

# 2. IMPORTANT EXECUTION INSTRUCTIONS

READ THIS CAREFULLY.

I want you to START BUILDING.

Do not spend this session only researching, planning, writing documentation or describing what you intend to do.

Follow this execution process:

1. Inspect the existing repository, its framework, existing functionality, current database, integrations, environment and deployment configuration.
2. Understand what has already been built.
3. Preserve useful existing functionality.
4. Identify broken, incomplete and placeholder functionality.
5. Establish the complete product architecture.
6. Begin implementation immediately.
7. Build real interfaces and functional backend systems.
8. Test the actual implementation.
9. Deploy the working application to Vercel.
10. Maintain a development progress document.

Do not unnecessarily rewrite working components.

Do not destroy existing data, configurations or integrations.

Do not replace working functionality with static mockups.

Do not create buttons that pretend to perform actions.

Do not declare a feature completed unless its actual functionality exists.

### Continuous execution

I want you to use the available agent task execution system.

If a cron job, scheduled agent task, persistent execution task or background development runner is available, trigger the appropriate development task to continue Kala Court implementation.

The task should maintain project progress, execute the development roadmap, and resume unfinished work.

Do not invent unsupported cron commands or create unnecessary production cron jobs.

If the environment does not provide a suitable scheduler, use its available task execution mechanism and continue working in the current session.

Maintain these files:

- KALA_MASTER_BLUEPRINT.md
- KALA_FEATURE_REGISTRY.md
- KALA_ARCHITECTURE.md
- KALA_DESIGN_SYSTEM.md
- KALA_SECURITY_MODEL.md
- KALA_DATABASE_SCHEMA.md
- KALA_API_DOCUMENTATION.md
- KALA_DEVELOPMENT_LOG.md
- KALA_DEPLOYMENT_LOG.md
- CHANGELOG.md

The development log must contain:

- Completed work.
- Current implementation.
- Files changed.
- Database changes.
- Remaining tasks.
- Known issues.
- Next execution instructions.

Update these documents as development progresses.

**Do not stop after generating these documents. Continue implementing the application.**

# 3. VISUAL REFERENCES

Study these references carefully:

1. https://derwentandtamarchambers.com/?ref=siteinspire
2. https://ptwlaw.com.au/?ref=siteinspire

Understand their visual presentation, typography, spacing, professional character, navigation, composition, and use of photography.

Use these references as design inspiration.

Do not directly copy their branding, logos, proprietary assets or exact website layouts.

Create an original Kala Court visual identity inspired by their professional legal presentation.

The final result must feel more like a premium international legal institution combined with an advanced technology product.

# 4. OFFICIAL KALA COURT COLOUR SYSTEM

THE FOLLOWING COLOURS ARE MANDATORY.

Do not substitute these with your own palette.

Do not introduce random blue, purple, pink or green gradients.

Do not change the supplied hexadecimal values.

Use these tokens consistently throughout the entire application.

## Primary design tokens

| Token | Name | Hex | Usage |
|---|---|---|---|
| bg-canvas | Alabaster White | #F9F8F6 | Main page background |
| bg-surface | Warm Linen | #F0EDE6 | Bento cards, sidebars, inputs, table headers |
| bg-elevated | Pure Crisp | #FFFFFF | Modals, active cards, floating menus |
| ink-primary | Deep Obsidian | #0C0D0F | Headlines and primary text |
| ink-secondary | Graphite Slate | #5A5D65 | Subtitles, metadata and timestamps |
| border-hairline | Vellum Line | #DFDCD2 | Dividers and structural borders |
| accent-gold | Sovereign Brass | #9E7B3C | Primary actions and active indicators |
| accent-gold-bright | Liquid Gold | #C8A45D | Gold highlights on dark surfaces |
| status-verified | Emerald Seal | #1E6B4B | Verified statuses |
| status-pending | Amber Docket | #B4691E | Pending statuses |

Additional supporting colours:

- Tertiary ink: #8A8D94
- Strong border: #C7C3B7
- Gold hover: #82632C
- Gold tint: rgba(158, 123, 60, 0.08)
- Dark canvas: #0C0D0F
- Dark surface: #16181D
- Dark border: rgba(255, 255, 255, 0.12)
- Frosted glass: rgba(249, 248, 246, 0.82)

## 5. TYPOGRAPHY ARCHITECTURE

Typography is one of the most important parts of Kala Court.

Use premium editorial typography.

### Display and branding

Preferred:

- Canela, if a valid commercial licence is available.
- Instrument Serif.
- Cormorant Garamond.
- Georgia as fallback.

Use Instrument Serif or Cormorant Garamond if Canela is unavailable.

Hero heading:

font-size: clamp(2.75rem, 5vw, 4.75rem);

font-weight: 400;

line-height: 1.04;

letter-spacing: -0.03em;

Section heading:

font-size: clamp(2rem, 3.5vw, 3rem);

font-weight: 400;

line-height: 1.1;

letter-spacing: -0.02em;

### Application and data typography

Preferred:

- Inter
- Manrope
- System sans-serif fallbacks

Body:

font-size: 16px–17px;

font-weight: 400;

line-height: 1.6;

max-width: 62ch.

Eyebrow labels:

font-size: 11px;

font-weight: 600;

text-transform: uppercase;

letter-spacing: 0.14em;

color: #9E7B3C.

Legal reference numbers, case IDs, dates, amounts and schedules must use tabular numerals.

Use appropriate typographic hierarchy throughout.

# 6. PRODUCTION DESIGN TOKENS

Create a centralized design system in globals.css.

Use these variables as the source of truth:

```css
:root {
  --kc-bg-canvas: #F9F8F6;
  --kc-bg-surface: #F0EDE6;
  --kc-bg-elevated: #FFFFFF;
  --kc-bg-glass: rgba(249, 248, 246, 0.82);

  --kc-ink-primary: #0C0D0F;
  --kc-ink-secondary: #5A5D65;
  --kc-ink-tertiary: #8A8D94;

  --kc-border-subtle: #DFDCD2;
  --kc-border-strong: #C7C3B7;

  --kc-gold-primary: #9E7B3C;
  --kc-gold-hover: #82632C;
  --kc-gold-bright: #C8A45D;
  --kc-gold-tint: rgba(158, 123, 60, 0.08);

  --kc-dark-canvas: #0C0D0F;
  --kc-dark-surface: #16181D;
  --kc-dark-border: rgba(255, 255, 255, 0.12);

  --kc-radius-sm: 10px;
  --kc-radius-md: 16px;
  --kc-radius-lg: 24px;
  --kc-radius-pill: 9999px;

  --kc-ease-apple: cubic-bezier(0.22, 1, 0.36, 1);

  --kc-shadow-card:
    0 1px 2px rgba(12, 13, 15, 0.04),
    0 12px 32px -8px rgba(12, 13, 15, 0.06);
}
```

Create the matching Tailwind configuration.

Ensure the tokens are actually used by components rather than existing as unused declarations.

# 7. FIVE SIGNATURE DESIGN RULES

These five rules must be followed throughout the product.

### Rule 1: Floating frosted header

- 64px navigation height.
- Sticky navigation.
- Backdrop blur of approximately 20px.
- 1px bottom border using #DFDCD2.
- KALA COURT wordmark on the left.
- Four clean navigation links where appropriate.
- A single primary CTA on the right.
- Elegant hover transitions.

### Rule 2: Hero contrast

The homepage should open with:

- Alabaster background.
- Spacious editorial heading: "Justice, with clarity."
- Carefully written introduction.
- A premium CTA.
- A large rounded dark portal showcase.
- Deep Obsidian background.
- Liquid Gold accents.
- A sophisticated legal dashboard preview.

The dark portal showcase must feel like a premium product presentation.

### Rule 3: No heavy shadows

Never use muddy, excessive drop shadows.

Separate components with:

- White elevated surfaces.
- Warm Linen backgrounds.
- 1px Vellum borders.
- Appropriate whitespace.
- Extremely subtle shadows.

### Rule 4: Gold restraint

Never write entire paragraphs in gold.

Sovereign Brass should be reserved for:

- Eyebrow labels.
- Active indicators.
- Small highlights.
- Monogram seals.
- Selected navigation.
- Premium accents.
- Hover states.

### Rule 5: Micro-interactions

Use:

transition: all 0.35s cubic-bezier(0.22, 1, 0.36, 1);

On hover:

transform: translateY(-2px);

Use restrained motion for:

- Buttons.
- Cards.
- Navigation.
- Modal transitions.
- Sidebar navigation.
- Page transitions.
- Dashboard widgets.

Respect reduced-motion preferences.

# 8. BRAND AND PRODUCT STRUCTURE

The product name is KALA COURT.

Create a unified product ecosystem with these internal product names:

1. Kala OS — The overall operating environment.
2. Kala Intelligence — Legal AI and research.
3. Kala Vault — Secure evidence and document management.
4. Kala Matters — Legal case management.
5. Kala Network — Lawyer and legal professional marketplace.

These are parts of the same platform, not separate unrelated applications.

Create an elegant wordmark and monogram treatment.

The brand should communicate:

- Authority.
- Trust.
- Precision.
- Intelligence.
- Privacy.
- International professionalism.
- Timelessness.

Avoid generic justice-scale clipart, cheap gavels, cartoon mascots and template logos.

# 9. PUBLIC WEBSITE

Build a complete, premium public-facing website.

Required pages:

- Home
- About Kala Court
- Our Vision
- How It Works
- For Individuals
- For Lawyers
- For Law Firms
- For Legal Institutions
- Legal Practice Areas
- Find a Lawyer
- Lawyer Profiles
- Pricing
- Kala Intelligence
- Kala Vault
- Legal Resources
- Knowledge Library
- Contact
- FAQ
- Privacy Policy
- Terms and Conditions
- Security
- Login
- Register

### Homepage sections

1. Premium navigation.
2. Editorial hero section.
3. Dark application showcase.
4. Platform introduction.
5. Legal services overview.
6. Kala OS introduction.
7. Kala Intelligence presentation.
8. Kala Vault presentation.
9. Kala Network presentation.
10. How the platform works.
11. Lawyer discovery preview.
12. Subscription plans.
13. Security and privacy.
14. International vision.
15. FAQ.
16. Premium footer.

Make the homepage beautiful, spacious, responsive and conversion-focused.

Do not fill it with unnecessary text.

Use carefully selected legal, architectural and editorial photography.

# 10. AUTHENTICATION AND USER ROLES

Support these account categories:

- Individual clients.
- Lawyers and advocates.
- Law firms.
- Legal organizations.
- Authorized judicial or institutional users.
- Platform administrators.

Implement:

- Registration.
- Login.
- Email verification.
- Secure password reset.
- MFA.
- Account verification.
- Role assignment.
- Profile management.
- Session management.
- Device management.
- Account recovery.
- Secure logout.

Users may have multiple authorized roles.

Do not let ordinary users assign themselves verified professional or judicial status.

Lawyer verification must support appropriate bar membership and jurisdiction-specific professional credentials.

Judicial enrollment must be treated separately from marketplace participation. Never allow judges to be hired through the lawyer marketplace.

# 11. CLIENT OPERATING SYSTEM

Create a premium client dashboard.

The client must be able to:

- View their personal legal profile.
- Browse lawyers.
- Compare professionals.
- Request consultations.
- Hire a lawyer.
- Create legal matters.
- Track active cases.
- Upload documents.
- Manage evidence.
- Communicate privately.
- View deadlines.
- Manage appointments.
- Use Kala Intelligence.
- Generate permitted legal documents.
- Browse research.
- Manage subscriptions.
- View payment history.
- Access their personal legal library.
- Manage account security.

### Client navigation

- Overview
- My Matters
- Find Lawyers
- Documents
- Evidence Vault
- Messages
- Calendar
- Kala Intelligence
- Legal Library
- Billing
- Profile
- Settings

# 12. LAWYER OPERATING SYSTEM

Build a separate lawyer workspace.

Features:

- Lawyer dashboard.
- Client management.
- Matter management.
- Consultation management.
- Case timeline.
- Document drafting.
- Research workspace.
- Evidence review.
- Secure messaging.
- Calendar.
- Task management.
- Time tracking.
- Billing.
- Invoices.
- Professional profile.
- Availability settings.
- Team collaboration.
- Analytics.
- Subscription management.

Lawyers should have a professional interface designed for actual legal work.

# 13. KALA INTELLIGENCE

Create the legal AI environment.

The assistant must support:

- Legal question answering.
- Jurisdiction-aware research.
- Legal document summarization.
- Case law research.
- Legislation research.
- Legal notice drafting.
- Contract analysis.
- Clause detection.
- Document comparison.
- Legal chronology generation.
- Argument preparation.
- Contradiction identification.
- Case preparation.
- Similar-case discovery.
- Citation generation.
- Research collections.

AI must cite identifiable sources when making legal claims.

Show jurisdiction, source date and research limitations.

Do not fabricate laws, cases, judgments, citations or court decisions.

AI must distinguish legal information from professional legal advice.

The AI architecture must be provider-independent and support interchangeable language models.

Do not hardcode one AI provider throughout the application.

# 14. KALA VAULT

Build a secure evidence and document environment.

Include:

- Encrypted document storage.
- Case-specific folders.
- Evidence uploads.
- Image uploads.
- Video uploads.
- Audio uploads.
- PDF support.
- File version history.
- Access permissions.
- Secure sharing.
- Expiring access links.
- Cryptographic hashes.
- Evidence metadata.
- Chain-of-custody events.
- Evidence export.
- Recovery controls.
- Audit records.
- Storage management.

Clearly distinguish evidence integrity verification from proof of factual authenticity.

Encryption architecture must consider client-side encryption, key recovery, authorized AI access and backups.

Never promise that a system is impossible to hack.

# 15. KALA MATTERS

Each legal matter must have its own integrated workspace.

Include:

- Matter overview.
- Matter reference.
- Client details.
- Assigned lawyer.
- Case category.
- Jurisdiction.
- Case status.
- Important dates.
- Hearings.
- Timeline.
- Documents.
- Evidence.
- Communication.
- Research.
- Legal arguments.
- Tasks.
- Fees.
- Activity history.
- Matter closure.
- Archival.

All related information should be accessible from one case workspace.

# 16. KALA NETWORK

Create an international legal marketplace.

Support:

- Lawyer discovery.
- Lawyer verification.
- Professional profiles.
- Legal specializations.
- Languages.
- Countries.
- Jurisdictions.
- Experience.
- Availability.
- Consultations.
- Hiring requests.
- Engagement agreements.
- Lawyer fees.
- Ratings and reviews.
- Professional badges.
- Law firm profiles.
- Multiple lawyer collaboration.

Support international expansion through country-specific legal requirements.

# 17. SUBSCRIPTION AND REVENUE MODEL

Use the following client subscription prices.

### Bronze

PKR 2,000/month.

Positioning: Personal legal management.

### Premium

PKR 3,499/month.

Positioning: Complete personal legal workspace.

### Elite

PKR 5,999/month.

Positioning: Advanced legal intelligence and multi-matter management.

Create a complete pricing and entitlement system.

Each subscription must have configurable:

- Features.
- Storage allowance.
- AI usage allowance.
- Matter limits.
- Collaboration limits.
- Support access.
- Usage limits.
- Billing cycle.

Do not simply display three attractive pricing cards.

The actual entitlement system must enforce the selected plan.

### Additional revenue streams

- Lawyer subscriptions.
- Law firm subscriptions.
- Enterprise subscriptions.
- Institutional licensing.
- AI usage credits.
- Additional storage.
- API subscriptions.
- White-label licensing.
- Permitted marketplace transaction fees.

Keep professional lawyer fees separate from platform subscription fees.

Do not imply that a basic subscription guarantees unlimited lawyer representation.

Build the billing infrastructure so that payment providers can be integrated by country.

# 18. COMPLETE 200-FEATURE PRODUCT SPECIFICATION

All 200 features below are part of the official Kala Court product vision.

Maintain them in KALA_FEATURE_REGISTRY.md.

Assign each feature:

- Feature ID.
- Product module.
- Description.
- User roles.
- Dependencies.
- Database requirements.
- API requirements.
- Security requirements.
- Implementation status.
- Testing status.

Do not silently remove or rename features.

## SYSTEM 01 — CLIENT IDENTITY

1. Personal legal identity profile.
2. Verified identity and KYC.
3. Multiple nationality support.
4. Country and jurisdiction selection.
5. Personal legal history.
6. Family and dependent profiles.
7. Emergency legal contacts.
8. Authorized representatives.
9. Digital client signature.
10. Complete account activity history.

## SYSTEM 02 — LAWYER DISCOVERY

11. Global lawyer directory.
12. Country and jurisdiction search.
13. Legal specialization search.
14. Verified lawyer badges.
15. Lawyer experience profiles.
16. Languages spoken.
17. Lawyer availability calendar.
18. Consultation booking.
19. Lawyer comparison.
20. Private hiring and engagement workflow.

## SYSTEM 03 — CASE MANAGEMENT

21. Create a legal case.
22. Automatic case reference numbers.
23. Case overview dashboard.
24. Case stage tracking.
25. Court hearing calendar.
26. Case deadlines and reminders.
27. Assigned lawyer management.
28. Case history and timeline.
29. Case status notifications.
30. Case closure and archival.

## SYSTEM 04 — LEGAL DOCUMENT INTELLIGENCE

31. AI document generator.
32. Legal notice generator.
33. Contract generator.
34. Affidavit drafting.
35. Petition drafting assistance.
36. Legal application generator.
37. Document summarization.
38. Document comparison.
39. Clause detection.
40. Document version control.

## SYSTEM 05 — KALA AI

41. Kala AI legal assistant.
42. Jurisdiction-aware legal answers.
43. Legal question answering.
44. Case law research.
45. Legislation research.
46. Legal argument assistance.
47. Case chronology generation.
48. Contradiction detection.
49. Legal document review.
50. Source-linked AI responses with citations.

## SYSTEM 06 — EVIDENCE MANAGEMENT

51. Secure evidence vault.
52. Photo evidence uploads.
53. Video evidence storage.
54. Audio evidence storage.
55. PDF and document evidence.
56. Evidence timestamps.
57. Cryptographic file hashing.
58. Chain-of-custody records.
59. Evidence categorization.
60. Evidence export and verification reports.

## SYSTEM 07 — CONFIDENTIAL COMMUNICATION

61. End-to-end encrypted messaging.
62. Private lawyer-client conversations.
63. Secure voice calls.
64. Secure video consultations.
65. Private group case discussions.
66. Document sharing inside conversations.
67. Read receipts.
68. Message search.
69. Disappearing messages with retention controls.
70. Communication audit records.

## SYSTEM 08 — LEGAL CLOUD STORAGE

71. Personal legal cloud drive.
72. Case-specific folders.
73. Encrypted file storage.
74. File version history.
75. Automatic backups.
76. Secure document sharing.
77. Expiring access links.
78. Permission management.
79. Storage usage dashboard.
80. Document recovery and retention controls.

## SYSTEM 09 — LEGAL INTELLIGENCE

81. Case strength assessment.
82. Argument strength analysis.
83. Evidence completeness score.
84. Legal risk assessment.
85. Similar-case discovery.
86. Historical judgment analysis.
87. Opposing argument identification.
88. Legal strategy comparison.
89. Procedural deadline risk alerts.
90. Outcome scenario estimates with uncertainty ranges.

## SYSTEM 10 — LEGAL RESEARCH

91. Global legal research library.
92. Country-specific legislation.
93. Court judgment database.
94. Searchable legal precedents.
95. Citation explorer.
96. Legal dictionary.
97. Legal terminology translation.
98. Legal journal library.
99. Saved research collections.
100. Personal legal knowledge library.

## SYSTEM 11 — LAWYER OPERATING SYSTEM

101. Lawyer professional dashboard.
102. Client relationship management.
103. Lawyer case portfolio.
104. Case workload management.
105. Appointment management.
106. Legal document workspace.
107. Lawyer task management.
108. Time tracking.
109. Professional fee management.
110. Lawyer performance analytics.

## SYSTEM 12 — LEGAL FINANCIAL MANAGEMENT

111. Client subscription billing.
112. Lawyer service quotations.
113. Secure payment processing.
114. Payment receipts.
115. Recurring billing.
116. Lawyer invoice generation.
117. Refund management.
118. Payment dispute management.
119. Transaction history.
120. Multi-currency payment support.

## SYSTEM 13 — COURT AND JUDICIAL INFRASTRUCTURE

121. Court directory.
122. Court jurisdiction information.
123. Public hearing schedules.
124. Public judgment access.
125. Court procedure guides.
126. Authorized judicial document management.
127. Institutional judicial research tools.
128. Court filing deadline tracking.
129. Public case-status integrations.
130. Official court and institutional data integrations.

## SYSTEM 14 — INTERNATIONAL LEGAL SERVICES

131. Country-specific legal portals.
132. Multi-jurisdiction case management.
133. International lawyer discovery.
134. Cross-border legal assistance.
135. Immigration legal services directory.
136. International contract templates.
137. Country-specific legal compliance.
138. Multilingual client interfaces.
139. Currency and tax localization.
140. International document translation.

## SYSTEM 15 — CLIENT PRODUCTIVITY

141. Personal legal calendar.
142. Smart reminders.
143. Legal task manager.
144. Case preparation checklist.
145. Personal document organizer.
146. Legal notes.
147. Voice-to-text case notes.
148. Meeting preparation assistant.
149. Personal legal dashboard.
150. Weekly legal activity summary.

## SYSTEM 16 — TRUST AND VERIFICATION

151. Lawyer license verification.
152. Professional membership verification.
153. Lawyer identity verification.
154. Document authenticity checks.
155. Digital signature verification.
156. Conflict-of-interest screening.
157. Client identity risk checks.
158. Fraud detection.
159. Suspicious account activity alerts.
160. Verified professional complaint process.

## SYSTEM 17 — COLLABORATION

161. Shared lawyer-client workspace.
162. Multiple lawyer collaboration.
163. Case team permissions.
164. Collaborative document editing.
165. Evidence review sessions.
166. Shared research folders.
167. Case strategy workspaces.
168. Meeting transcripts with consent.
169. Collaborative legal checklists.
170. Case handover management.

## SYSTEM 18 — ADVANCED AI

171. AI contract risk scanner.
172. AI clause negotiation assistant.
173. AI legal research agent.
174. AI evidence organizer.
175. AI timeline reconstruction.
176. AI cross-document comparison.
177. AI deposition preparation.
178. AI question generator for witnesses.
179. AI legal argument simulator.
180. AI case preparation assistant.

## SYSTEM 19 — REPUTATION AND COMMUNITY

181. Verified lawyer reviews.
182. Client feedback.
183. Lawyer reputation profiles.
184. Professional achievement badges.
185. Lawyer specialization badges.
186. Client legal literacy courses.
187. Legal Q&A community.
188. Public legal knowledge articles.
189. Legal webinars and events.
190. Lawyer professional networking.

## SYSTEM 20 — ENTERPRISE ECOSYSTEM

191. Law firm organizational accounts.
192. Multi-branch law firm management.
193. Firm-level subscriptions.
194. Advanced role-based access.
195. Organization audit dashboards.
196. Developer API.
197. Third-party legal software integrations.
198. Custom institutional workflows.
199. White-label legal workspace.
200. Enterprise analytics and reporting.

# 19. APPLICATION NAVIGATION

Design the application with a consistent navigation system.

Suggested client navigation:

- Overview
- Matters
- Lawyers
- Intelligence
- Vault
- Messages
- Calendar
- Research
- Library
- Billing
- Settings

Suggested lawyer navigation:

- Overview
- Clients
- Matters
- Calendar
- Documents
- Research
- Intelligence
- Messages
- Billing
- Practice Analytics
- Settings

Suggested administrator navigation:

- Platform Overview
- Users
- Lawyers
- Organizations
- Verification
- Matters
- Subscriptions
- Payments
- Content
- Legal Data
- Security
- Audit Logs
- Integrations
- System Settings

Build navigation based on role permissions.

Do not display every possible feature in one sidebar.

Use contextual navigation, intelligent grouping and search.

# 20. TECHNICAL ARCHITECTURE

First inspect the existing project.

Preserve its working technology if it is suitable.

If a rebuild is genuinely required, the preferred architecture is:

Frontend:
- Next.js.
- React.
- TypeScript.
- Tailwind CSS.
- Custom component system.
- Motion for animation.

Backend:
- NestJS or an appropriately structured Next.js backend.
- PostgreSQL.
- Prisma or Drizzle.
- Redis.
- WebSockets.

Infrastructure:
- Vercel for frontend deployment.
- Dedicated backend infrastructure where required.
- S3-compatible object storage.
- OpenSearch for legal search where appropriate.
- Background job processing.
- Monitoring and observability.

AI:
- Provider-independent model integration.
- Python AI services where needed.
- Retrieval-augmented legal research.
- Document processing.
- Source-linked responses.
- Usage and cost controls.

Do not force all infrastructure onto Vercel if it is unsuitable.

Vercel should host the production website and suitable application services. Use managed external infrastructure for persistent services that require it.

# 21. DATABASE DESIGN

Create a proper relational database.

Consider these entities:

- Users
- Profiles
- Roles
- Permissions
- Organizations
- LawFirms
- Lawyers
- ProfessionalCredentials
- Jurisdictions
- Countries
- Matters
- MatterParticipants
- CaseEvents
- Hearings
- Tasks
- Documents
- DocumentVersions
- Evidence
- EvidenceEvents
- Conversations
- Messages
- Appointments
- Consultations
- ResearchSources
- ResearchCollections
- AIInteractions
- Subscriptions
- SubscriptionPlans
- Entitlements
- Payments
- Invoices
- Reviews
- Notifications
- AuditLogs
- APIKeys
- Integrations

Implement appropriate foreign keys, indexes, tenant isolation and authorization.

Do not store passwords in plaintext.

Do not expose secret keys to client-side JavaScript.

# 22. SECURITY AND PRIVACY

Security is a core product requirement.

Implement:

- Secure authentication.
- MFA.
- Least-privilege access.
- Role-based authorization.
- Case-level permissions.
- Organization-level isolation.
- Secure file access.
- Encryption at rest.
- Encryption in transit.
- Secure key management.
- Audit logging.
- Rate limiting.
- Session security.
- CSRF protection where applicable.
- Input validation.
- Upload validation.
- Malware scanning integration.
- Backup and recovery.
- Security monitoring.
- Privacy controls.
- Data retention and deletion workflows.

Treat lawyer-client confidentiality as a first-class requirement.

Do not expose confidential case data to unauthorized AI providers, other customers or platform personnel.

Plan international privacy and data residency requirements.

# 23. INTERNATIONALIZATION

The platform must support international expansion.

Prepare for:

- English.
- Urdu.
- Arabic.
- Additional languages.
- Right-to-left layouts.
- Country-specific currencies.
- Country-specific date formats.
- Localized subscriptions.
- Local legal terminology.
- Multiple jurisdictions.
- Country-specific lawyer verification.

Pakistan should be the first configured market, not a permanent architectural limitation.

Never assume that one country's legal rules apply globally.

# 24. USER EXPERIENCE REQUIREMENTS

Every page must be:

- Responsive.
- Accessible.
- Fast.
- Consistent.
- Beautiful.
- Functional.
- Keyboard accessible.
- Mobile friendly.

Implement:

- Skeleton loading.
- Empty states.
- Error states.
- Success states.
- Confirmation dialogs.
- Toast notifications.
- Search and filters.
- Pagination.
- Responsive tables.
- Contextual actions.
- Form validation.
- Useful onboarding.

Do not leave placeholder buttons.

Do not create fake statistics.

Do not invent lawyer profiles, case judgments or customer reviews.

Clearly distinguish demonstration data from actual verified records.

# 25. DEVELOPMENT AND DELIVERY REQUIREMENTS

Maintain the full 200-feature specification.

Build the actual systems in coherent implementation stages.

For each feature:

1. Design the user experience.
2. Implement the frontend.
3. Implement backend logic.
4. Implement database integration.
5. Apply permissions.
6. Add validation.
7. Add error handling.
8. Test the workflow.
9. Record implementation status.

Where a third-party integration requires credentials, build its proper integration interface and configuration system, document the required credentials, and clearly mark it as awaiting connection.

Do not fake successful payments, identity verification, court data, encryption or AI research.

Use sandbox environments where appropriate.

# 26. VERCEL DEPLOYMENT

The target production domain is:

https://kalacourt.vercel.app

Your deployment assignment:

1. Inspect the current Vercel project.
2. Identify its associated Git repository.
3. Check the existing domain configuration.
4. Inspect the environment variables.
5. Preserve existing production configuration.
6. Configure the build.
7. Resolve build errors.
8. Deploy the working application.
9. Ensure kalacourt.vercel.app points to the correct deployment.
10. Confirm the deployment URL and status.

Do not expose environment secrets in logs, documentation or source files.

Do not overwrite unrelated Vercel projects.

If access or authorization is missing, identify the exact action required from me rather than pretending deployment succeeded.

# 27. DEVELOPMENT PRIORITIES

Keep the entire 200-feature vision in the product registry.

Use the following implementation priorities:

**Priority 1 — Product foundation**
- Brand and design system.
- Public website.
- Authentication.
- User roles.
- Database.
- Application shell.
- Admin foundation.

**Priority 2 — Core legal workflows**
- Client OS.
- Lawyer OS.
- Lawyer marketplace.
- Matter management.
- Document management.
- Messaging.
- Calendar.
- Billing.

**Priority 3 — Intelligence**
- Kala AI.
- Legal research.
- Document generation.
- Case analysis.
- Evidence intelligence.

**Priority 4 — Advanced infrastructure**
- Kala Vault.
- Enterprise systems.
- Internationalization.
- APIs.
- Institutional features.
- Advanced integrations.

**Priority 5 — Global ecosystem**
- Country-specific legal modules.
- International lawyer networks.
- Enterprise deployment.
- White-label systems.
- Advanced legal intelligence.

These are implementation priorities, NOT permission to remove or abandon later features.

# 28. DESIGN QUALITY CONTROL

Before considering a page complete, evaluate:

- Does it look like Kala Court?
- Are the correct colour tokens used?
- Is the typography correct?
- Is the spacing intentional?
- Is the visual hierarchy clear?
- Is the page too crowded?
- Does it look generic?
- Is mobile presentation excellent?
- Are the components consistent?
- Does the page actually work?

Do not use generic dashboard templates as the final design.

Do not fill the application with excessive cards.

Use whitespace intelligently.

Use editorial typography.

Use premium tables, elegant navigation, carefully designed forms and refined information architecture.

Make the product feel expensive, trustworthy and exceptionally well engineered.

# 29. FINAL EXECUTION DIRECTIVE

I am not asking you to simply describe Kala Court.

I am asking you to BUILD IT.

Start by inspecting the existing project, establish the architecture and design system, and immediately begin implementation.

Use the supplied colours and typography exactly.

Use the two reference websites as design inspiration.

Implement the entire 200-feature product vision in the master registry.

Build real application workflows rather than superficial mockups.

Use the available background execution or agent scheduling system to continue development if supported.

Deploy the working application to:

https://kalacourt.vercel.app

Do not wait for another approval to begin ordinary implementation work.

Do not waste the session generating another generic proposal.

Do not abandon the project after creating a beautiful homepage.

Maintain continuity through development logs, clear implementation status and documented next steps.

If a task is too large for one execution session, preserve all progress and continue from the next unfinished task in subsequent execution sessions.

At the end of each session, provide:

1. What was implemented.
2. What actually works.
3. Files created and modified.
4. Database and infrastructure changes.
5. Deployment status.
6. Remaining work.
7. The exact next development task.

**THE OBJECTIVE: BUILD KALA COURT INTO A WORLD-CLASS GLOBAL LEGAL OPERATING SYSTEM.**

The product must have the visual quality of a premium international brand and the engineering depth of serious enterprise software.

Start now.