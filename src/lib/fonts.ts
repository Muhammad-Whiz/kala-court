import localFont from 'next/font/local'

export const fontDisplay = localFont({
  src: [
    { path: '../fonts/InstrumentSerif-400.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/InstrumentSerif-400-italic.woff2', weight: '400', style: 'italic' },
  ],
  variable: '--font-display',
  display: 'swap',
  fallback: ['Georgia', 'serif'],
})

export const fontApp = localFont({
  src: [
    { path: '../fonts/Inter-variable.woff2', weight: '100 900', style: 'normal' },
  ],
  variable: '--font-app',
  display: 'swap',
  fallback: ['system-ui', 'sans-serif'],
})
