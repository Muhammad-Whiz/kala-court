import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/kala/theme-provider";
import { fontApp, fontDisplay } from "@/lib/fonts";

export const metadata: Metadata = {
  title: {
    default: "Kala Court | Global Legal Operating System",
    template: "%s | Kala Court",
  },
  description:
    "Kala Court is a legal operating system for individuals, lawyers, law firms and institutions. Matters, secure evidence, legal AI, research and a verified lawyer network, built first for Pakistan.",
  keywords: [
    "legal technology",
    "case management",
    "lawyer marketplace",
    "legal AI",
    "evidence vault",
    "Pakistan law",
  ],
  authors: [{ name: "Kala Court" }],
  icons: {
    icon: "/kala-monogram.svg",
  },
  openGraph: {
    title: "Kala Court",
    description:
      "Justice, with clarity. The operating system for legal work, built first for Pakistan.",
    siteName: "Kala Court",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#F9F8F6",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <body
        className={`${fontApp.variable} ${fontDisplay.variable} antialiased bg-canvas text-ink`}
      >
        <ThemeProvider>
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
