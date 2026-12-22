import type { Metadata } from 'next'
import { Suspense } from 'react'
import { RegisterForm } from '@/components/public/register-form'

export const metadata: Metadata = {
  title: 'Create account',
  description: 'Create your Kala Court account as an individual, business or lawyer. Bar credentials start verification at registration.',
}

function FormFallback() {
  return (
    <div className="kc-card p-8" aria-hidden="true">
      <div className="h-6 w-44 animate-pulse rounded-md bg-surface" />
      <div className="mt-8 space-y-4">
        <div className="h-12 animate-pulse rounded-xl bg-surface" />
        <div className="h-10 animate-pulse rounded-lg bg-surface" />
        <div className="h-10 animate-pulse rounded-lg bg-surface" />
        <div className="h-10 animate-pulse rounded-lg bg-surface" />
        <div className="h-10 animate-pulse rounded-full bg-surface" />
      </div>
    </div>
  )
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<FormFallback />}>
      <RegisterForm />
    </Suspense>
  )
}
