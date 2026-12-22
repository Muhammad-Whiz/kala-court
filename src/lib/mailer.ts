import 'server-only'

// Email delivery interface for Kala Court.
// A provider is not connected yet. Messages are logged server-side so the
// verification and password reset flows stay functional and auditable.
// When a provider is connected, implement sendThroughProvider and it takes over.

export interface OutgoingEmail {
  to: string
  subject: string
  body: string
  link?: string
}

const EMAIL_PROVIDER_CONNECTED = process.env.EMAIL_PROVIDER === 'resend' &&
  Boolean(process.env.RESEND_API_KEY)

export function emailProviderStatus(): { connected: boolean; provider: string } {
  return { connected: EMAIL_PROVIDER_CONNECTED, provider: EMAIL_PROVIDER_CONNECTED ? 'resend' : 'none' }
}

async function sendThroughProvider(email: OutgoingEmail): Promise<void> {
  // Reserved for the production email provider integration.
  throw new Error('Email provider not implemented')
}

export async function sendEmail(email: OutgoingEmail): Promise<{ delivered: boolean; link?: string }> {
  if (EMAIL_PROVIDER_CONNECTED) {
    await sendThroughProvider(email)
    return { delivered: true }
  }

  console.log(
    `[email:not-configured] to=${email.to} subject="${email.subject}"` +
      (email.link ? ` link=${email.link}` : '')
  )
  return { delivered: false, link: email.link }
}

export function verificationEmailBody(name: string, link: string): OutgoingEmail['body'] {
  return `Assalam o Alaikum ${name},

Welcome to Kala Court. Please confirm your email address to activate your account:

${link}

This link expires in 24 hours. If you did not create a Kala Court account, you can ignore this message.

Kala Court
Justice, with clarity.`
}

export function passwordResetEmailBody(name: string, link: string): OutgoingEmail['body'] {
  return `Assalam o Alaikum ${name},

A password reset was requested for your Kala Court account. Open the link below to set a new password:

${link}

This link expires in one hour. If you did not request a reset, your account remains secure and you can ignore this message.

Kala Court`
}
