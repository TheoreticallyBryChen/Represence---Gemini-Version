import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Represence — App-Less Discord Rich Presence Chrome Extension',
  description:
    'App-less Manifest V3 Chrome Extension for live Discord Rich Presence via direct Discord Gateway v10 WebSockets.',
  openGraph: {
    title: 'Represence — App-Less Discord Rich Presence Chrome Extension',
    description:
      'App-less Manifest V3 Chrome Extension for live Discord Rich Presence via direct Discord Gateway v10 WebSockets.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Represence — App-Less Discord Rich Presence Chrome Extension',
    description:
      'App-less Manifest V3 Chrome Extension for live Discord Rich Presence via direct Discord Gateway v10 WebSockets.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body
        className="bg-white text-slate-900 dark:bg-zinc-950 dark:text-zinc-100 font-sans antialiased selection:bg-indigo-100 selection:text-indigo-900 dark:selection:bg-indigo-900/50 dark:selection:text-indigo-100"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
