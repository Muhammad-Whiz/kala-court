import type { Metadata } from 'next'
import { Suspense } from 'react'
import { LoginForm } from '@/components/public/login-form'

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to your Kala Court workspace: matters, documents, deadlines and legal research in one place.',
}

function FormFallback() {
  return (
    <div className="kc-card p-8" aria-hidden="true">
      <div className="h-6 w-32 animate-pulse rounded-md bg-surface" />
      <div className="mt-8 space-y-4">
        <div className="h-10 animate-pulse rounded-lg bg-surface" />
        <div className="h-10 animate-pulse rounded-lg bg-surface" />
        <div className="h-10 animate-pulse rounded-full bg-surface" />
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<FormFallback />}>
      <LoginForm />
    </Suspense>
  )
}
