import type { Metadata } from 'next'
import { ForgotPasswordForm } from '@/components/public/forgot-password-form'

export const metadata: Metadata = {
  title: 'Forgot password',
  description: 'Request a Kala Court password reset link. Reset links are single use and expire after one hour.',
}

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />
}
