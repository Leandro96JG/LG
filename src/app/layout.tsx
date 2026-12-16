import type { Metadata } from 'next';
import { Bricolage_Grotesque, DM_Sans, IBM_Plex_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import { SmoothScrollProvider } from '@/components/chrome/SmoothScrollProvider';
import './globals.css';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-bricolage',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-mono',
  display: 'swap',
});

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://leandro-gonzalez.vercel.app'
).replace(/\/+$/, '');

const siteTitle = 'Leandro Gonzalez — Desarrollador Web, Software & Apps Móviles';
const siteDescription =
  'Portfolio de Leandro Gonzalez. Desarrollador Full-Stack de páginas web, software a medida y aplicaciones móviles con 4 años de experiencia freelance desde La Rioja, Argentina.';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: siteTitle,
  description: siteDescription,
  keywords: [
    'Leandro Gonzalez',
    'Desarrollador Full-Stack',
    'Desarrollo Web',
    'Software a Medida',
    'Aplicaciones Móviles',
    'Next.js',
    'React',
    'TypeScript',
    'La Rioja',
    'Argentina',
    'Freelance',
  ],
  authors: [{ name: 'Leandro Gonzalez' }],
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    type: 'website',
    locale: 'es_AR',
    url: '/',
    siteName: 'Leandro Gonzalez — Portfolio',
    title: siteTitle,
    description: siteDescription,
    images: [
      {
        url: '/brand/lg-logo-mark.jpg',
        alt: 'LG — Leandro Gonzalez',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: siteTitle,
    description: siteDescription,
    images: ['/brand/lg-logo-mark.jpg'],
  },
  icons: {
    icon: '/brand/lg-logo-mark.jpg',
    apple: '/brand/lg-logo-mark.jpg',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${bricolage.variable} ${dmSans.variable} ${ibmPlexMono.variable}`}
    >
      <body suppressHydrationWarning className="bg-paper text-ink font-sans antialiased">
        <SmoothScrollProvider>
          {/* Global cotton matte paper grain overlay */}
          <div className="paper-grain fixed inset-0 pointer-events-none z-40 opacity-[0.03]" aria-hidden="true" />
          {children}
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
