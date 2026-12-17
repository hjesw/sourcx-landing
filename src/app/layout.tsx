import type { Metadata, Viewport } from 'next';
import { Inter, Poppins } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-body', display: 'swap' });
const grotesk = Poppins({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-display', display: 'swap' });

export const metadata: Metadata = {
  title: 'SourcX | Discover, engage and onboard the right service provider',
  description:
    'SourcX is an AI platform to discover, engage and onboard the right service provider across marketing, IT, software development, HR and more.',
  openGraph: {
    title: 'SourcX | Find and choose the right service providers',
    description: 'AI agents match your business with verified service providers across marketing, IT, software, HR and more.',
    type: 'website',
  },
};

export const viewport: Viewport = {
  themeColor: '#05060b',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" data-text="md" data-motion="on" className={`${inter.variable} ${grotesk.variable}`}>
      <body>
        <noscript>
          <style>{'.intro{display:none}'}</style>
        </noscript>
        {children}
      </body>
    </html>
  );
}
