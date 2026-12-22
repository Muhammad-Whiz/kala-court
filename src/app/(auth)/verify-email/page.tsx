import type { Metadata } from 'next'
import { Suspense } from 'react'
import { VerifyEmailClient } from '@/components/public/verify-email-client'

export const metadata: Metadata = {
  title: 'Verify email',
  description: 'Confirm your Kala Court email address. Verification links are single use and expire after 24 hours.',
}

function FormFallback() {
  return (
    <div className="kc-card p-8 text-center" aria-hidden="true">
      <div className="mx-auto h-8 w-8 animate-pulse rounded-full bg-surface" />
      <div className="mx-auto mt-5 h-6 w-44 animate-pulse rounded-md bg-surface" />
      <div className="mx-auto mt-3 h-4 w-64 animate-pulse rounded-md bg-surface" />
    </div>
  )
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<FormFallback />}>
      <VerifyEmailClient />
    </Suspense>
  )
}
