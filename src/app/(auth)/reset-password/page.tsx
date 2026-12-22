import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ResetPasswordForm } from '@/components/public/reset-password-form'

export const metadata: Metadata = {
  title: 'Reset password',
  description: 'Set a new Kala Court password with your reset token. Every previous session is signed out after a reset.',
}

function FormFallback() {
  return (
    <div className="kc-card p-8" aria-hidden="true">
      <div className="h-6 w-40 animate-pulse rounded-md bg-surface" />
      <div className="mt-8 space-y-4">
        <div className="h-10 animate-pulse rounded-lg bg-surface" />
        <div className="h-10 animate-pulse rounded-lg bg-surface" />
        <div className="h-10 animate-pulse rounded-full bg-surface" />
      </div>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<FormFallback />}>
      <ResetPasswordForm />
    </Suspense>
  )
}
