import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import { SpeedInsights } from '@vercel/speed-insights/next';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'AI Web Studio OS',
  description:
    'Professional AI-powered web studio operating system for end-to-end website discovery, analysis, design, code generation, optimization, client reporting, and delivery.',
  openGraph: {
    title: 'AI Web Studio OS',
    description:
      'Professional AI-powered web studio operating system for end-to-end website discovery, analysis, design, code generation, optimization, client reporting, and delivery.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AI Web Studio OS',
    description:
      'Professional AI-powered web studio operating system for end-to-end website discovery, analysis, design, code generation, optimization, client reporting, and delivery.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body
        className="bg-slate-950 text-slate-100 antialiased selection:bg-indigo-500 selection:text-white font-sans min-h-screen"
        suppressHydrationWarning
      >
        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
