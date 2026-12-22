import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, MapPin, Languages as LanguagesIcon, Briefcase, GraduationCap, Globe, Scale, Quote } from 'lucide-react'
import { SiteShell } from '@/components/kala/site-shell'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/kala/empty-state'
import { getSessionUser } from '@/lib/auth'
import { formatMoney, formatDate } from '@/lib/api-client'
import { fetchPublicLawyerProfile } from '@/components/network/directory-data'
import { VerifiedBadge } from '@/components/network/verified-badge'
import { StarRating } from '@/components/network/stars'
import { ConsultationDialog } from '@/components/network/consultation-dialog'
import { practiceAreaLabel } from '@/components/network/practice-areas'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const profile = await fetchPublicLawyerProfile(slug)
  if (!profile) {
    return { title: 'Lawyer not found' }
  }
  const location = profile.city ? `${profile.city}, ${profile.country}` : profile.country
  return {
    title: `${profile.name}, ${location}`,
    description:
      profile.headline ??
      `${profile.name} is a bar-verified advocate on Kala Network practising in ${location}.`,
  }
}

export default async function LawyerProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [profile, viewer] = await Promise.all([
    fetchPublicLawyerProfile(slug),
    getSessionUser(),
  ])

  // Unverified, inactive or unknown profiles resolve to a plain 404.
  if (!profile) notFound()

  const isSelf = viewer?.id === profile.userId
  const isClient = viewer?.role === 'CLIENT'
  const location = profile.city ? `${profile.city}, ${profile.country}` : profile.country
  const initial = profile.name.trim().charAt(0).toUpperCase() || 'K'

  const ctaCard = (
    <aside className="lg:sticky lg:top-24">
      <div className="kc-card flex flex-col gap-4 p-5 md:p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow">Consultation</p>
          {profile.acceptingClients ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-verified/25 bg-verified-tint px-2.5 py-0.5 text-[11px] font-semibold text-verified">
              Accepting clients
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-pending/25 bg-pending-tint px-2.5 py-0.5 text-[11px] font-semibold text-pending">
              Fully booked
            </span>
          )}
        </div>

        <div className="flex items-baseline justify-between">
          <span className="text-sm text-ink-secondary">Consultation fee</span>
          <span className="tnum font-display text-2xl text-ink">
            {profile.fees.consultationFee > 0
              ? formatMoney(profile.fees.consultationFee, profile.fees.currency)
              : 'Free'}
          </span>
        </div>
        <div className="flex items-baseline justify-between border-t border-hairline pt-3">
          <span className="text-sm text-ink-secondary">Hourly rate</span>
          <span className="tnum text-sm font-medium text-ink">
            {profile.fees.hourlyRate > 0
              ? formatMoney(profile.fees.hourlyRate, profile.fees.currency)
              : 'On request'}
          </span>
        </div>
        <p className="text-xs text-ink-tertiary">
          Fee structure: {profile.fees.feeStructure.toLowerCase().replaceAll('_', ' ')}
        </p>

        {isSelf ? (
          <div className="flex flex-col gap-2 border-t border-hairline pt-4">
            <p className="text-sm text-ink-secondary">This is your public profile.</p>
            <Button asChild className="rounded-full">
              <Link href="/dashboard/profile">Edit in your dashboard</Link>
            </Button>
          </div>
        ) : isClient && profile.acceptConsultations ? (
          <div className="border-t border-hairline pt-4">
            <ConsultationDialog
              lawyer={{
                id: profile.userId,
                name: profile.name,
                fee: profile.fees.consultationFee,
                currency: profile.fees.currency,
              }}
              label="Request consultation"
              buttonClassName="w-full rounded-full"
            />
            <p className="mt-2 text-center text-xs text-ink-tertiary">
              The lawyer responds from their inbox. You track progress in your dashboard.
            </p>
          </div>
        ) : isClient ? (
          <div className="border-t border-hairline pt-4">
            <p className="text-sm text-ink-secondary">
              {profile.name} is not accepting consultation requests right now.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3 border-t border-hairline pt-4">
            <Button asChild className="w-full rounded-full">
              <Link href={`/login?next=/lawyers/${profile.slug}`}>Sign in to request a consultation</Link>
            </Button>
            <p className="text-center text-xs text-ink-tertiary">
              You need a client account to book time with this advocate.
            </p>
          </div>
        )}
      </div>
    </aside>
  )

  return (
    <SiteShell>
      <div className="kc-container py-8 md:py-10">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb">
          <Link
            href="/find-a-lawyer"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary kc-transition hover:text-gold"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to the directory
          </Link>
        </nav>

        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex min-w-0 flex-col gap-8">
            {/* Header panel */}
            <header className="kc-card p-5 md:p-7">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                <span
                  aria-hidden="true"
                  className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-dark-canvas font-display text-3xl text-gold-bright"
                >
                  {initial}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="font-display text-[30px] leading-tight text-ink md:text-[36px]">
                      {profile.name}
                    </h1>
                    <VerifiedBadge label="Bar credentials reviewed" />
                  </div>
                  <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-secondary">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-ink-tertiary" aria-hidden="true" />
                      {location}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Briefcase className="h-4 w-4 text-ink-tertiary" aria-hidden="true" />
                      {profile.yearsExperience > 0
                        ? `${profile.yearsExperience} years in practice`
                        : 'Early career advocate'}
                    </span>
                  </p>
                  {profile.headline ? (
                    <p className="mt-3 max-w-[64ch] text-[15px] leading-relaxed text-ink">
                      {profile.headline}
                    </p>
                  ) : null}

                  {profile.specializations.length > 0 ? (
                    <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Practice areas">
                      {profile.specializations.map((key) => (
                        <span
                          key={key}
                          className="rounded-full border border-hairline bg-surface px-3 py-1 text-xs font-medium text-ink-secondary"
                        >
                          {practiceAreaLabel(key)}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-tertiary">
                    <span className="inline-flex items-center gap-1.5">
                      <LanguagesIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      {profile.languages.length > 0 ? profile.languages.join(', ') : 'English'}
                    </span>
                    {profile.ratingCount > 0 ? (
                      <span className="inline-flex items-center gap-2">
                        <StarRating value={profile.ratingAvg} />
                        <span className="tnum">
                          {profile.ratingAvg.toFixed(1)} from {profile.ratingCount}{' '}
                          {profile.ratingCount === 1 ? 'review' : 'reviews'}
                        </span>
                      </span>
                    ) : (
                      <span>No published reviews yet</span>
                    )}
                  </div>
                </div>
              </div>
            </header>

            {/* Bio */}
            {profile.bio ? (
              <section aria-labelledby="about-heading">
                <h2 id="about-heading" className="font-display text-[22px] text-ink">
                  About
                </h2>
                <div className="kc-prose mt-3 flex flex-col gap-3">
                  {profile.bio.split(/\n+/).map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
              </section>
            ) : null}

            {/* Education */}
            {profile.education ? (
              <section aria-labelledby="education-heading">
                <h2 id="education-heading" className="font-display text-[22px] text-ink">
                  Education
                </h2>
                <p className="mt-3 flex items-center gap-2.5 text-sm text-ink-secondary">
                  <GraduationCap className="h-4 w-4 text-gold" aria-hidden="true" />
                  {profile.education}
                </p>
              </section>
            ) : null}

            {/* Verified credentials */}
            <section aria-labelledby="credentials-heading">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="credentials-heading" className="font-display text-[22px] text-ink">
                  Verified credentials
                </h2>
                <span className="text-xs text-ink-tertiary">
                  Numbers are partially masked. Documents stay with the platform team.
                </span>
              </div>
              {profile.credentials.length === 0 ? (
                <div className="kc-panel mt-3 px-4 py-3.5">
                  <p className="text-sm text-ink-secondary">
                    Verified credentials will be listed here as the platform team approves them.
                  </p>
                </div>
              ) : (
                <ul className="mt-3 flex flex-col gap-2.5">
                  {profile.credentials.map((credential) => (
                    <li key={credential.id} className="kc-panel flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-ink">
                          {credential.type.replaceAll('_', ' ').toLowerCase()}
                          <span className="text-ink-tertiary"> · {credential.authority}</span>
                        </p>
                        <p className="tnum mt-0.5 text-xs text-ink-tertiary">
                          {credential.maskedNumber}
                          {credential.issuedDate ? ` · issued ${formatDate(credential.issuedDate)}` : ''}
                          {credential.expiresAt ? ` · valid until ${formatDate(credential.expiresAt)}` : ''}
                        </p>
                      </div>
                      <VerifiedBadge label="Verified" />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Reviews */}
            <section aria-labelledby="reviews-heading">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="reviews-heading" className="font-display text-[22px] text-ink">
                  Client reviews
                </h2>
                {profile.ratingCount > 0 ? (
                  <div className="flex items-center gap-2.5">
                    <StarRating value={profile.ratingAvg} size="md" />
                    <span className="tnum text-sm font-semibold text-ink">
                      {profile.ratingAvg.toFixed(1)}
                    </span>
                    <span className="text-xs text-ink-tertiary">
                      {profile.ratingCount} {profile.ratingCount === 1 ? 'review' : 'reviews'}, all moderated
                    </span>
                  </div>
                ) : null}
              </div>

              {profile.reviews.length === 0 ? (
                <div className="mt-3">
                  <EmptyState
                    icon={Scale}
                    title="No published reviews yet"
                    description="Reviews appear here once clients complete a consultation or engagement and the platform team approves their review. Nothing is shown before moderation."
                  />
                </div>
              ) : (
                <ul className="mt-3 flex flex-col gap-3">
                  {profile.reviews.map((review) => (
                    <li key={review.id} className="kc-card p-4 md:p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <StarRating value={review.rating} />
                        <span className="tnum text-xs text-ink-tertiary">
                          {formatDate(review.createdAt)}
                        </span>
                      </div>
                      <h3 className="mt-2.5 font-display text-[17px] text-ink">{review.title}</h3>
                      <p className="mt-1.5 max-w-[70ch] text-sm leading-relaxed text-ink-secondary">
                        {review.body}
                      </p>
                      <p className="mt-2.5 text-xs font-medium text-ink-tertiary">
                        {review.clientFirstName}, verified client
                      </p>
                      {review.response ? (
                        <blockquote className="kc-panel mt-3 border-l-2 border-gold px-4 py-3">
                          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-gold">
                            <Quote className="h-3 w-3" aria-hidden="true" />
                            Response from {profile.name}
                          </p>
                          <p className="mt-1.5 text-sm text-ink-secondary">{review.response}</p>
                        </blockquote>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Right rail CTA */}
          <div className="lg:col-span-1">{ctaCard}</div>
        </div>

        {profile.website ? (
          <p className="mt-8 flex items-center gap-2 text-sm text-ink-tertiary">
            <Globe className="h-4 w-4" aria-hidden="true" />
            <a
              href={profile.website}
              rel="noopener noreferrer nofollow"
              target="_blank"
              className="kc-link underline-offset-4 hover:underline"
            >
              {profile.website}
            </a>
          </p>
        ) : null}
      </div>
    </SiteShell>
  )
}
