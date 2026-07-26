import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Providers } from './providers';

/**
 * Root layout. Declares SEO metadata, the dark theme viewport and the base
 * font CSS variables consumed by Tailwind. The experience itself is a client
 * component tree mounted from the home route.
 */
export const metadata: Metadata = {
  title: 'AutoTech Holographic Engine — Pièces auto en réalité holographique',
  description:
    'Plateforme e-commerce automobile WebGL nouvelle génération : interface Liquid Glass, moteur 3D holographique, recherche par immatriculation SIV/TecDoc et vue éclatée technique.',
  keywords: [
    'pièces auto',
    'holographique',
    'WebGL',
    'SIV',
    'TecDoc',
    'immatriculation',
    'BMW',
    'Mercedes',
    'Renault',
    'Peugeot',
  ],
  authors: [{ name: 'AutoTech' }],
  openGraph: {
    title: 'AutoTech Holographic Engine',
    description:
      'Identifiez votre véhicule par plaque et explorez ses pièces en vue holographique éclatée.',
    type: 'website',
    locale: 'fr_FR',
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: '#04050c',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
