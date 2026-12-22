// Kala Court public website dictionaries.
//
// The English dictionary defines the key set. Urdu must carry every key that
// English carries; the type system enforces this with Record<DictKey, string>.
// Translations cover the public chrome (header, footer) and the court
// directory page shipped with the translation layer. Further pages migrate
// key by key in upcoming build cycles; untranslated pages simply stay English
// because tFor(locale) always falls back to the English string.

import type { Locale } from './config'

export const en = {
  // Header navigation
  'nav.howItWorks': 'How it works',
  'nav.findLawyer': 'Find a lawyer',
  'nav.courts': 'Courts',
  'nav.pricing': 'Pricing',
  'nav.about': 'About',
  'nav.signIn': 'Sign in',
  'nav.createAccount': 'Create account',
  'nav.openKalaOS': 'Open Kala OS',

  // Language toggle
  'common.language': 'Language',
  'common.languageEn': 'English',
  'common.languageUr': 'اردو',

  // Footer
  'footer.tagline':
    'A global legal operating system for individuals, lawyers, firms and institutions. Built first for Pakistan, designed for the world.',
  'footer.entity': 'Kala Court Technologies, Islamabad',
  'footer.platform': 'Platform',
  'footer.audiences': 'Who it serves',
  'footer.resources': 'Resources',
  'footer.company': 'Company',
  'footer.howItWorks': 'How it works',
  'footer.findLawyer': 'Find a lawyer',
  'footer.pricing': 'Pricing',
  'footer.intelligence': 'Kala Intelligence',
  'footer.vault': 'Kala Vault',
  'footer.courtDirectory': 'Court directory',
  'footer.forIndividuals': 'For individuals',
  'footer.forLawyers': 'For lawyers',
  'footer.forLawFirms': 'For law firms',
  'footer.forInstitutions': 'For institutions',
  'footer.legalResources': 'Legal resources',
  'footer.knowledgeLibrary': 'Knowledge library',
  'footer.faq': 'FAQ',
  'footer.contact': 'Contact',
  'footer.aboutKala': 'About Kala Court',
  'footer.vision': 'Our vision',
  'footer.security': 'Security',
  'footer.privacy': 'Privacy policy',
  'footer.terms': 'Terms and conditions',
  'footer.disclaimer':
    'Kala Court provides legal technology. It does not provide legal advice or legal representation.',
  'footer.rights': 'Kala Court. All rights reserved.',

  // Court directory
  'courts.eyebrow': 'Court directory',
  'courts.title': 'The courts of Pakistan, in one place.',
  'courts.description':
    'From the Supreme Court to the provincial high courts: each forum on the platform with its jurisdiction notes and address, served from the Kala Court reference data.',
  'courts.coverage': 'Provincial coverage',
  'courts.total': 'Total courts',
  'courts.jurisdiction': 'Jurisdiction',
  'courts.scopeNote':
    'The directory currently lists the superior courts recorded in the platform reference data. District judiciary and tribunal coverage expands in upcoming build cycles.',
  'courts.findLawyerCta': 'Find a verified lawyer',
  'courts.ctaEyebrow': 'Start a matter',
  'courts.ctaTitle': 'Pick your forum and open the matter room.',
  'courts.ctaText':
    'Create a workspace, link the competent court and keep every hearing and filing deadline on the calendar.',
  'courts.ctaPrimary': 'Create your workspace',
  'courts.ctaSecondary': 'Browse practice areas',
  'courts.levelSupreme': 'Apex court',
  'courts.levelSpecial': 'Special court',
  'courts.levelHigh': 'High court',
  'courts.levelTribunal': 'Tribunal',
  'courts.levelDistrict': 'District judiciary',
} as const

export type DictKey = keyof typeof en

export const ur: Record<DictKey, string> = {
  'nav.howItWorks': 'طریقہ کار',
  'nav.findLawyer': 'وکیل تلاش کریں',
  'nav.courts': 'عدالتیں',
  'nav.pricing': 'قیمتیں',
  'nav.about': 'ہمارے بارے میں',
  'nav.signIn': 'سائن ان کریں',
  'nav.createAccount': 'اکاؤنٹ بنائیں',
  'nav.openKalaOS': 'کالا او ایس کھولیں',

  'common.language': 'زبان',
  'common.languageEn': 'English',
  'common.languageUr': 'اردو',

  'footer.tagline':
    'افراد، وکلا، لا فرمز اور اداروں کے لیے عالمی قانونی آپریٹنگ سسٹم۔ پہلے پاکستان کے لیے تیار کیا گیا، دنیا کے لیے ڈیزائن کیا گیا۔',
  'footer.entity': 'کالا کورٹ ٹیکنالوجیز، اسلام آباد',
  'footer.platform': 'پلیٹ فارم',
  'footer.audiences': 'کس کے لیے',
  'footer.resources': 'وسائل',
  'footer.company': 'کمپنی',
  'footer.howItWorks': 'طریقہ کار',
  'footer.findLawyer': 'وکیل تلاش کریں',
  'footer.pricing': 'قیمتیں',
  'footer.intelligence': 'کالا انٹلیجنس',
  'footer.vault': 'کالا والٹ',
  'footer.courtDirectory': 'عدالتی ڈائریکٹری',
  'footer.forIndividuals': 'افراد کے لیے',
  'footer.forLawyers': 'وکلا کے لیے',
  'footer.forLawFirms': 'لا فرمز کے لیے',
  'footer.forInstitutions': 'اداروں کے لیے',
  'footer.legalResources': 'قانونی وسائل',
  'footer.knowledgeLibrary': 'علمی لائبریری',
  'footer.faq': 'عام سوالات',
  'footer.contact': 'رابطہ',
  'footer.aboutKala': 'کالا کورٹ کے بارے میں',
  'footer.vision': 'ہمارا وژن',
  'footer.security': 'سیکیورٹی',
  'footer.privacy': 'پرائیویسی پالیسی',
  'footer.terms': 'شرائط و ضوابط',
  'footer.disclaimer':
    'کالا کورٹ قانونی ٹیکنالوجی فراہم کرتا ہے۔ یہ قانونی مشورہ یا قانونی نمائندگی فراہم نہیں کرتا۔',
  'footer.rights': 'کالا کورٹ۔ جملہ حقوق محفوظ ہیں۔',

  'courts.eyebrow': 'عدالتی ڈائریکٹری',
  'courts.title': 'پاکستان کی عدالتیں، ایک ہی جگہ پر۔',
  'courts.description':
    'سپریم کورٹ سے صوبائی ہائی کورٹس تک: ہر عدالت کا تعارف، دائرہ کار کی معلومات اور پتہ، براہ راست کالا کورٹ کے حوالہ ڈیٹا سے۔',
  'courts.coverage': 'صوبائی احاطہ',
  'courts.total': 'کل عدالتیں',
  'courts.jurisdiction': 'دائرہ کار',
  'courts.scopeNote':
    'ڈائریکٹری میں فی الحال پلیٹ فارم کے حوالہ ڈیٹا میں شامل اعلیٰ عدالتیں درج ہیں۔ ضلعی عدلیہ اور ٹربیونل کا احاطہ آنے والے مراحل میں بڑھایا جائے گا۔',
  'courts.findLawyerCta': 'تصدیق شدہ وکیل تلاش کریں',
  'courts.ctaEyebrow': 'مقدمہ شروع کریں',
  'courts.ctaTitle': 'عدالت چنیں اور مقدمے کا کمرہ کھولیں۔',
  'courts.ctaText':
    'ورک اسپیس بنائیں، متعلقہ عدالت سے جوڑیں اور ہر سماعت اور فائلنگ کی آخری تاریخ کیلنڈر پر محفوظ رکھیں۔',
  'courts.ctaPrimary': 'اپنی ورک اسپیس بنائیں',
  'courts.ctaSecondary': 'پریکٹس ایریاز دیکھیں',
  'courts.levelSupreme': 'اعلیٰ ترین عدالت',
  'courts.levelSpecial': 'خاص عدالت',
  'courts.levelHigh': 'ہائی کورٹ',
  'courts.levelTribunal': 'ٹربیونل',
  'courts.levelDistrict': 'ضلعی عدلیہ',
}

const DICTIONARIES: Record<Locale, Record<DictKey, string>> = { en, ur }

/**
 * Returns a translate function for the locale. A missing Urdu key falls back
 * to English so partial translations never render blank labels.
 */
export function tFor(locale: Locale): (key: DictKey) => string {
  const dict = DICTIONARIES[locale] ?? en
  return (key: DictKey) => dict[key] ?? en[key]
}
