// Kala Court seed data: subscription plans, practice areas, courts and the
// research library. Idempotent: safe to run against local and Turso databases.
// Run: bun run scripts/seed.ts
// Set USE_TURSO=true to target Turso, otherwise seeds the local database.

import { config } from 'dotenv'
config()

import { PrismaClient } from '@prisma/client'
import { PrismaLibSQL } from '@prisma/adapter-libsql'

const useTurso = process.env.USE_TURSO === 'true'
const cfg = useTurso
  ? { url: process.env.TURSO_DATABASE_URL!, authToken: process.env.TURSO_AUTH_TOKEN! }
  : { url: process.env.DATABASE_URL ?? 'file:./db/custom.db' }

const db = new PrismaClient({ adapter: new PrismaLibSQL(cfg) })

const PLANS = [
  {
    key: 'BRONZE',
    name: 'Bronze',
    audience: 'CLIENT',
    priceMonthly: 2000,
    tagline: 'Personal legal management',
    features: [
      '2 active matters',
      '50 Kala Intelligence queries per month',
      '2 GB secure vault storage',
      'Document vault with version history',
      'Full legal research library access',
      'Standard support',
    ],
    limits: { matters: 2, aiQueriesPerMonth: 50, storageMb: 2048, documents: 200, collaborators: 1 },
    sortOrder: 1,
  },
  {
    key: 'PREMIUM',
    name: 'Premium',
    audience: 'CLIENT',
    priceMonthly: 3499,
    tagline: 'Complete personal legal workspace',
    features: [
      '5 active matters',
      '150 Kala Intelligence queries per month',
      '10 GB secure vault storage',
      'Expiring share links for documents',
      'Evidence chain-of-custody records',
      'Deadline reminders',
      'Standard support',
    ],
    limits: { matters: 5, aiQueriesPerMonth: 150, storageMb: 10240, documents: 1000, collaborators: 2 },
    sortOrder: 2,
  },
  {
    key: 'ELITE',
    name: 'Elite',
    audience: 'CLIENT',
    priceMonthly: 5999,
    tagline: 'Advanced legal intelligence and multi-matter management',
    features: [
      '15 active matters',
      '400 Kala Intelligence queries per month',
      '50 GB secure vault storage',
      'Multi-lawyer collaboration on matters',
      'Evidence export reports',
      'Priority support',
    ],
    limits: { matters: 15, aiQueriesPerMonth: 400, storageMb: 51200, documents: 5000, collaborators: 5 },
    sortOrder: 3,
  },
  {
    key: 'LAWYER_PRO',
    name: 'Lawyer Professional',
    audience: 'LAWYER',
    priceMonthly: 4500,
    tagline: 'A complete practice operating system',
    features: [
      '20 active client matters',
      '200 Kala Intelligence queries per month',
      '20 GB secure vault storage',
      'Verified profile on Kala Network',
      'Consultation and engagement management',
      'Invoicing and fee tracking',
      'Task and deadline management',
    ],
    limits: { matters: 20, aiQueriesPerMonth: 200, storageMb: 20480, documents: 2000, collaborators: 2 },
    sortOrder: 10,
  },
  {
    key: 'LAWYER_ELITE',
    name: 'Lawyer Elite',
    audience: 'LAWYER',
    priceMonthly: 9000,
    tagline: 'For busy practices and chambers',
    features: [
      '60 active client matters',
      '600 Kala Intelligence queries per month',
      '100 GB secure vault storage',
      'Team collaboration seats',
      'Practice analytics',
      'Priority verification review',
      'Priority support',
    ],
    limits: { matters: 60, aiQueriesPerMonth: 600, storageMb: 102400, documents: 10000, collaborators: 8 },
    sortOrder: 11,
  },
]

const PRACTICE_AREAS = [
  { key: 'civil', name: 'Civil litigation', description: 'Suits, injunctions, recovery matters and civil appeals before civil courts and high courts.', icon: 'gavel', sortOrder: 1 },
  { key: 'criminal', name: 'Criminal defence', description: 'Bail applications, trials and criminal appeals across the criminal justice system.', icon: 'shield', sortOrder: 2 },
  { key: 'family', name: 'Family law', description: 'Marriage, divorce, custody, guardianship and maintenance under family law statutes.', icon: 'heart', sortOrder: 3 },
  { key: 'property', name: 'Property and land', description: 'Title disputes, transfers, tenancy, mutation and inheritance of immovable property.', icon: 'home', sortOrder: 4 },
  { key: 'corporate', name: 'Corporate and commercial', description: 'Company incorporation, SECP compliance, contracts and commercial documentation.', icon: 'building', sortOrder: 5 },
  { key: 'tax', name: 'Taxation', description: 'FBR registrations, income tax and sales tax matters, appeals before tax tribunals.', icon: 'landmark', sortOrder: 6 },
  { key: 'labor', name: 'Labour and employment', description: 'Terminations, workplace disputes, social security and labour court proceedings.', icon: 'briefcase', sortOrder: 7 },
  { key: 'immigration', name: 'Immigration', description: 'Visas, work permits, overseas employment and cross-border family matters.', icon: 'globe', sortOrder: 8 },
  { key: 'intellectual_property', name: 'Intellectual property', description: 'Trademark registration, copyright, patent filings and infringement enforcement.', icon: 'file-text', sortOrder: 9 },
  { key: 'constitutional', name: 'Constitutional and human rights', description: 'Writ petitions under Article 199 and fundamental rights litigation.', icon: 'scale', sortOrder: 10 },
  { key: 'banking', name: 'Banking and finance', description: 'Financing disputes, banking recovery and financial regulatory compliance.', icon: 'network', sortOrder: 11 },
  { key: 'cyber', name: 'Cyber and data', description: 'PECA matters, online fraud, electronic evidence and data protection advice.', icon: 'file-warning', sortOrder: 12 },
]

// Real Pakistani courts and benches. Factual entries only.
const COURTS = [
  { name: 'Supreme Court of Pakistan', level: 'SUPREME', province: 'Islamabad Capital Territory', city: 'Islamabad', jurisdictionNotes: 'Apex court. Appellate jurisdiction over high courts and original jurisdiction under Article 184(3) for matters of public importance.', address: 'Constitution Avenue, Islamabad' },
  { name: 'Federal Shariat Court', level: 'SPECIAL', province: 'Islamabad Capital Territory', city: 'Islamabad', jurisdictionNotes: 'Examines and decides whether laws conform with the injunctions of Islam.', address: 'Islamabad' },
  { name: 'Lahore High Court', level: 'HIGH', province: 'Punjab', city: 'Lahore', jurisdictionNotes: 'Principal high court for Punjab with benches at Rawalpindi, Multan and Bahawalpur.', address: 'The Mall, Lahore' },
  { name: 'Lahore High Court, Rawalpindi Bench', level: 'HIGH', province: 'Punjab', city: 'Rawalpindi', jurisdictionNotes: 'Bench of the Lahore High Court serving the Rawalpindi division and Islamabad region.', address: 'Rawalpindi' },
  { name: 'Sindh High Court', level: 'HIGH', province: 'Sindh', city: 'Karachi', jurisdictionNotes: 'High court for the province of Sindh with a bench at Sukkur.', address: 'Court Road, Karachi' },
  { name: 'Peshawar High Court', level: 'HIGH', province: 'Khyber Pakhtunkhwa', city: 'Peshawar', jurisdictionNotes: 'High court for Khyber Pakhtunkhwa with benches at Abbottabad, Mingora and Dera Ismail Khan.', address: 'Peshawar' },
  { name: 'Balochistan High Court', level: 'HIGH', province: 'Balochistan', city: 'Quetta', jurisdictionNotes: 'High court for the province of Balochistan with a bench at Sibi.', address: 'Quetta' },
  { name: 'Islamabad High Court', level: 'HIGH', province: 'Islamabad Capital Territory', city: 'Islamabad', jurisdictionNotes: 'High court for the Islamabad Capital Territory.', address: 'G-10/4, Islamabad' },
]

// Research library: factual, general legal information. Well-known statutes are
// referenced by their real names. Every entry instructs the reader to verify
// current text and positions with official sources. No invented case law.
const RESEARCH_SOURCES = [
  {
    title: 'How a civil suit proceeds in Pakistan: from plaint to decree',
    type: 'GUIDE',
    jurisdiction: 'Pakistan',
    tags: 'civil,procedure,plaint',
    summary: 'The ordinary stages of a civil suit in Pakistani civil courts, from filing the plaint to execution of a decree.',
    content: `A civil suit in Pakistan generally proceeds through the following stages under the Code of Civil Procedure 1908.

1. Filing the plaint. The plaintiff files a plaint stating facts, cause of action and relief sought, with the required court fee.
2. Scrutiny and summons. The court scrutinises the plaint and issues summons to the defendants.
3. Written statement. The defendant files a written statement, ordinarily within thirty days, which courts may extend for recorded reasons.
4. Framing of issues. The court frames the questions of fact and law that must be decided.
5. Evidence. Each side produces evidence through witnesses and documents, recorded on oath.
6. Arguments and judgment. After final arguments the court delivers judgment followed by a decree.
7. Execution. A decree-holder may initiate execution proceedings to enforce the decree.

Timelines vary widely by forum and complexity. Always confirm current procedural requirements and limitation periods with the court record and a licensed lawyer, because rules and court instructions are amended from time to time.`,
    publishedYear: 2026,
  },
  {
    title: 'The Constitution of Pakistan 1973: fundamental rights, Articles 8 to 28',
    type: 'STATUTE',
    jurisdiction: 'Pakistan',
    tags: 'constitutional,fundamental-rights',
    summary: 'The chapter of the Constitution that guarantees fundamental rights, including equality, freedom of speech, and due process.',
    content: `Part II, Chapter 1 of the Constitution of Pakistan 1973 (Articles 8 to 28) sets out fundamental rights. Highlights include:

- Article 8: laws inconsistent with fundamental rights are void to the extent of the inconsistency.
- Article 9: no person shall be deprived of life or liberty save in accordance with law.
- Article 10A: the right to a fair trial and due process.
- Article 10: safeguards relating to arrest and detention.
- Article 11: prohibition of slavery and forced labour.
- Article 13: protection against double jeopardy and self-incrimination.
- Article 14: inviolability of the dignity of man and privacy of home.
- Article 15: freedom of movement.
- Articles 16 to 19: freedoms of assembly, association, movement, speech and press, subject to reasonable restrictions.
- Article 25: equality of citizens before the law.

Writ petitions for enforcement of fundamental rights are commonly filed in the high courts under Article 199. Read the current consolidated text on official sources before relying on any article.`,
    publishedYear: 2026,
  },
  {
    title: 'First Information Report (FIR): what the law provides',
    type: 'GUIDE',
    jurisdiction: 'Pakistan',
    tags: 'criminal,fir,crpc',
    summary: 'How an FIR is registered under section 154 of the Code of Criminal Procedure 1898 and what it means for a complainant.',
    content: `Under section 154 of the Code of Criminal Procedure 1898, information about a cognizable offence given to the officer in charge of a police station is reduced to writing and is known as the First Information Report.

Key points for complainants:

- The information may be given in writing or orally; if orally, it is reduced to writing and read back to the informant.
- The FIR should state the occurrence, date, time, place, persons involved and witnesses.
- Once registered, the police investigate under the relevant provisions of the Code.
- A copy of the FIR is entitled to be provided to the informant free of cost.
- If the officer in charge refuses to record the information, the informant may send the substance in writing to the Superintendent of Police concerned.

An FIR is the starting point of investigation, not evidence of guilt. Consult a licensed lawyer for advice on a specific matter.`,
    publishedYear: 2026,
  },
  {
    title: 'Family courts in Pakistan: jurisdiction and procedure under the Family Courts Act 1964',
    type: 'PROCEDURE',
    jurisdiction: 'Pakistan',
    tags: 'family,procedure',
    summary: 'Which family matters go to family courts and how proceedings under the West Pakistan Family Courts Act 1964 are conducted.',
    content: `The West Pakistan Family Courts Act 1964 governs family litigation in Punjab and Islamabad Capital Territory, with parallel statutes in other provinces. Family courts decide matters including:

- Dissolution of marriage, including khula.
- Dower (haq mehr) and maintenance.
- Custody and guardianship of children.
- Visitation rights.

Procedure highlights:

- Proceedings begin with a plaint in the family court of the area where the defendant resides or the cause of action arises.
- Pre-trial proceedings are mandatory and aim at settlement or admission of facts.
- Family courts are not bound by the strict rules of evidence that apply to civil courts.
- Maintenance orders are enforceable through the court; wilful default in payment can attract consequences provided by law.

Confirm current timelines and forum requirements with the concerned family court and a licensed lawyer.`,
    publishedYear: 2026,
  },
  {
    title: 'Contracts Act 1872: fundamentals of enforceable agreements',
    type: 'STATUTE',
    jurisdiction: 'Pakistan',
    tags: 'contract,commercial',
    summary: 'Core concepts of contract law in Pakistan under the Contracts Act 1872: offer, acceptance, consideration and breach.',
    content: `The Contracts Act 1872 is the foundational statute for contract law in Pakistan. Core concepts:

- Proposal and acceptance (sections 2 to 9): an agreement arises when one party proposes and the other accepts, with acceptance absolute and unqualified.
- Consideration: subject to exceptions, an agreement without consideration is void.
- Competence to contract (section 11): parties must be of the age of majority, of sound mind and not disqualified by law.
- Free consent (sections 13 to 22): consent must be free of coercion, undue influence, fraud, misrepresentation and mistake.
- Void agreements (sections 23 to 30): agreements unlawful in object or against public policy are void.
- Breach and remedies: remedies include damages and, in appropriate cases, specific relief under the Specific Relief Act 1877.

This overview is general information. For drafting or disputes, verify the current text and consult a licensed lawyer.`,
    publishedYear: 2026,
  },
  {
    title: 'Limitation periods in Pakistani civil law: an overview',
    type: 'GUIDE',
    jurisdiction: 'Pakistan',
    tags: 'limitation,civil',
    summary: 'Why limitation matters, how the Limitation Act 1908 frames civil timelines, and why precise computation needs professional care.',
    content: `The Limitation Act 1908 prescribes periods within which suits, appeals and applications must be filed in Pakistan. General orientation:

- Suits for contracts: commonly three years from when the cause of action accrues.
- Suits relating to immovable property: commonly twelve years for possession based claims.
- Appeals and revisions: periods vary by forum and are often short, sometimes measured in days.

Important cautions:

- Limitation is computed with legally recognised exclusions, for example the period during which proceedings were stayed or the plaintiff was disabled.
- Acknowledgments and part payments can affect the running of limitation in defined circumstances.
- Missing limitation can be fatal to a claim regardless of merit.

This page is orientation only. Computation of limitation for an actual case must be done with the advice of a licensed lawyer using the current schedule of the Act.`,
    publishedYear: 2026,
  },
  {
    title: 'Registering property documents: stamp duty and registration in Pakistan',
    type: 'GUIDE',
    jurisdiction: 'Pakistan',
    tags: 'property,registration,stamp-duty',
    summary: 'How conveyances, mutations and registrations work for immovable property, and the documents commonly involved.',
    content: `Property transactions in Pakistan typically involve three linked processes: the deed, the stamp duty, and the registration or mutation.

- Deed: a sale deed, gift deed, mortgage deed or lease is drafted with the parties details, property description and consideration.
- Stamp duty: instruments are chargeable to stamp duty under provincial stamp legislation; rates vary by province and are revised periodically.
- Registration: deeds are registered with the sub-registrar of the district where the property is situated under the Registration Act 1908.
- Mutation: after registration, the revenue record is updated through mutation (intiqal) in the relevant revenue estate.

Practical cautions: verify title through the latest fard (record of rights), confirm there are no outstanding encumbrances, and confirm approved use. Always engage a licensed lawyer and confirm current provincial rates and procedures.`,
    publishedYear: 2026,
  },
  {
    title: 'Trade marks in Pakistan: registration under the Trade Marks Ordinance 2001',
    type: 'STATUTE',
    jurisdiction: 'Pakistan',
    tags: 'ip,trademark',
    summary: 'How trade mark registration works in Pakistan through the Intellectual Property Organisation and the Trade Marks Registry.',
    content: `The Trade Marks Ordinance 2001 governs registration of trade marks in Pakistan. The outline:

1. Search: check the register for identical or deceptively similar marks.
2. Application: file with the Trade Marks Registry in one or more classes of goods or services.
3. Examination: the registry examines form, distinctiveness and conflicts.
4. Publication: accepted applications are published in the trade marks journal for opposition.
5. Registration: if no opposition succeeds, the mark is registered for ten years and is renewable.

Enforcement options include civil infringement proceedings, remedies relating to passing off, and action against counterfeit goods. Current fees, forms and practice directions are published by the Intellectual Property Organisation of Pakistan. Verify them before filing.`,
    publishedYear: 2026,
  },
  {
    title: 'Labour disputes and labour courts: an overview for employers and employees',
    type: 'GUIDE',
    jurisdiction: 'Pakistan',
    tags: 'labour,employment',
    summary: 'Where workplace disputes are decided in Pakistan and the statutes that commonly apply.',
    content: `Employment disputes in Pakistan are decided in different forums depending on the nature of the claim.

- Industrial disputes between workmen and employers are generally dealt with under the Industrial Relations statutes and may be referred to a Labour Court.
- Claims for wages and benefits under labour statutes are filed before the concerned labour authorities or Labour Courts.
- Cases outside the industrial framework, for example contract-based claims by employees not covered by labour statutes, may lie in civil courts.
- Constitutional petitions in labour matters are filed in the high courts in defined circumstances.

Key statutes include the provincial Industrial Relations Acts, the Payment of Wages Act 1936, the Factories Act 1934 and provincial minimum wages legislation. Because provincial statutes have diverged after devolution, confirm the statute that applies in your province and consult a licensed lawyer.`,
    publishedYear: 2026,
  },
  {
    title: 'Writ petitions in the high courts: Article 199 of the Constitution',
    type: 'PROCEDURE',
    jurisdiction: 'Pakistan',
    tags: 'constitutional,writ,procedure',
    summary: 'What a writ petition is, when a high court may entertain it under Article 199, and practical filing notes.',
    content: `Article 199 of the Constitution of Pakistan empowers high courts to direct, prohibit or control public functionaries and to declare unlawful acts of public bodies.

Common grounds include:

- An order made by a person performing public functions without lawful authority.
- Enforcement of a fundamental right under Articles 8 to 28.
- Unlawful detention through a habeas corpus direction.

Practical notes:

- The petition must be filed in the high court having territorial competence.
- The high court may decline relief where an alternative statutory remedy exists and the petitioner has not exhausted it, subject to exceptions.
- Relief is discretionary; the court weighs conduct and delay.

This overview is general information. For an actual petition, obtain current filing requirements from the concerned high court registry and advice from a licensed lawyer.`,
    publishedYear: 2026,
  },
  {
    title: 'Bail in Pakistan: kinds of bail and the considerations courts weigh',
    type: 'GUIDE',
    jurisdiction: 'Pakistan',
    tags: 'criminal,bail',
    summary: 'The kinds of bail recognised in Pakistani criminal procedure and the considerations courts weigh when granting it.',
    content: `Pakistani criminal procedure recognises three broad kinds of bail.

- Bail before arrest (anticipatory bail) is exceptional and granted where the accusation appears to be grounded in mala fides or ulterior motives such as a property dispute.
- Bail after arrest is dealt with under sections 497 and 498 of the Code of Criminal Procedure 1898. Offences are classified as bailable and non-bailable.
- In bailable offences, bail is a matter of right on furnishing surety. In non-bailable offences, courts consider the nature of the accusation, the evidence, the possibility of flight and prior history.

Bail decisions depend on the specific facts of each case, and the jurisprudence is extensive. Engage a licensed lawyer without delay if bail is required, and treat any online overview, including this one, as background only.`,
    publishedYear: 2026,
  },
]

const DICTIONARY_ENTRIES = [
  { term: 'Plaint', def: 'The written statement of claim with which a civil suit is initiated. It states facts, cause of action and the relief sought.' },
  { term: 'Written statement', def: 'The defendant formal reply to a plaint, admitting or denying each assertion and raising any defence.' },
  { term: 'FIR (First Information Report)', def: 'The first record of information about a cognizable offence, registered by police under section 154 CrPC 1898.' },
  { term: 'Stay order', def: 'An interim direction of a court restraining a party or authority from acting until further orders.' },
  { term: 'Affidavit', def: 'A sworn written statement of facts affirmed before an authorised officer, used as evidence or in support of applications.' },
  { term: 'Writ petition', def: 'A petition to a high court under Article 199 of the Constitution seeking judicial control over public functionaries or enforcement of rights.' },
  { term: 'Limitation', def: 'The statutory period within which a suit, appeal or application must be filed, governed by the Limitation Act 1908.' },
  { term: 'Bail', def: 'Conditional release of an accused from custody on surety, pending trial or investigation.' },
  { term: 'Decree', def: 'The formal expression of an adjudication in a civil suit that conclusively determines the rights of the parties.' },
  { term: 'Execution', def: 'The process by which a decree-holder enforces a decree, for example through attachment or possession.' },
  { term: 'Khula', def: 'Dissolution of marriage at the instance of the wife, agreed with the husband or granted by a family court.' },
  { term: 'Mutation (intiqal)', def: 'The entry in the revenue record recording a change of ownership of property within a revenue estate.' },
  { term: 'Hearing', def: 'A scheduled proceeding before a court at which parties or counsel are heard on defined matters.' },
  { term: 'Cause of action', def: 'The set of facts that gives a person the right to seek judicial relief against another.' },
]

async function main() {
  console.log(`Seeding ${useTurso ? 'TURSO' : 'local'} database...`)

  for (const plan of PLANS) {
    await db.subscriptionPlan.upsert({
      where: { key: plan.key },
      update: {
        name: plan.name,
        priceMonthly: plan.priceMonthly,
        tagline: plan.tagline,
        features: JSON.stringify(plan.features),
        limits: JSON.stringify(plan.limits),
        sortOrder: plan.sortOrder,
        active: true,
      },
      create: {
        key: plan.key,
        name: plan.name,
        audience: plan.audience,
        priceMonthly: plan.priceMonthly,
        tagline: plan.tagline,
        features: JSON.stringify(plan.features),
        limits: JSON.stringify(plan.limits),
        sortOrder: plan.sortOrder,
      },
    })
  }
  console.log(`plans: ${PLANS.length}`)

  for (const area of PRACTICE_AREAS) {
    await db.practiceArea.upsert({
      where: { key: area.key },
      update: { name: area.name, description: area.description, icon: area.icon, sortOrder: area.sortOrder },
      create: area,
    })
  }
  console.log(`practice areas: ${PRACTICE_AREAS.length}`)

  const existingCourts = await db.court.count()
  if (existingCourts === 0) {
    await db.court.createMany({ data: COURTS })
  }
  console.log(`courts: ensured (${existingCourts} existed)`)

  for (const entry of DICTIONARY_ENTRIES) {
    const exists = await db.researchSource.findFirst({
      where: { title: `Legal dictionary: ${entry.term}`, type: 'DICTIONARY' },
    })
    if (!exists) {
      await db.researchSource.create({
        data: {
          title: `Legal dictionary: ${entry.term}`,
          type: 'DICTIONARY',
          jurisdiction: 'General',
          summary: entry.def.slice(0, 140),
          content: entry.def,
          tags: 'dictionary,terminology',
        },
      })
    }
  }
  console.log(`dictionary entries: ${DICTIONARY_ENTRIES.length}`)

  for (const source of RESEARCH_SOURCES) {
    const exists = await db.researchSource.findFirst({
      where: { title: source.title, type: source.type },
    })
    if (!exists) {
      await db.researchSource.create({
        data: {
          title: source.title,
          type: source.type,
          jurisdiction: source.jurisdiction,
          country: 'Pakistan',
          summary: source.summary,
          content: source.content,
          tags: source.tags,
          publishedYear: source.publishedYear,
          status: 'PUBLISHED',
        },
      })
    }
  }
  console.log(`research sources: ${RESEARCH_SOURCES.length}`)

  const counts = {
    plans: await db.subscriptionPlan.count(),
    areas: await db.practiceArea.count(),
    courts: await db.court.count(),
    research: await db.researchSource.count(),
  }
  console.log('done.', counts)
  await db.$disconnect()
}

main().catch((error) => {
  console.error('seed failed:', error)
  process.exit(1)
})
