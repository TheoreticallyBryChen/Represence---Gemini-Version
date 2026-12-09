/* eslint-disable @next/next/no-page-custom-font */
import type { Metadata } from 'next';
import './globals.css';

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
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "window.addEventListener('error',function(e){if(e&&typeof e.filename==='string'&&e.filename.indexOf('chrome-extension://')===0){e.stopImmediatePropagation();e.preventDefault();}},true);",
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body
        className="bg-white text-slate-900 dark:bg-zinc-950 dark:text-zinc-100 font-sans antialiased selection:bg-indigo-100 selection:text-indigo-900 dark:selection:bg-indigo-900/50 dark:selection:text-indigo-100"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
