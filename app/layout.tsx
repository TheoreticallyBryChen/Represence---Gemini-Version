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
        className="bg-white text-[#1F1F1F] dark:bg-[#202124] dark:text-[#E8EAED] font-sans antialiased selection:bg-[#1A73E8]/15 selection:text-[#0B57D0] dark:selection:bg-[#8AB4F8]/25 dark:selection:text-[#E8EAED]"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
