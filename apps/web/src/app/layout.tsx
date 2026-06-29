import type { Metadata, Viewport } from 'next';
import { Montserrat, Inter, JetBrains_Mono } from 'next/font/google';
import { Suspense } from 'react';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { OfflineBanner } from '@/components/OfflineBanner';
import { ServiceWorkerRegistration } from '@/components/ServiceWorkerRegistration';
import { ToastProvider } from '@/components/Toast';
import { LoadingScreen } from '@/components/Loading';
import './globals.css';

const montserrat = Montserrat({
  subsets: ['latin'],
  variable: '--font-kt-display',
  weight: ['400', '600', '700', '800'],
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-kt-body',
  weight: ['400', '500', '600'],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-kt-mono',
  weight: ['400', '500', '600'],
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#c3f400',
};

export const metadata: Metadata = {
  title: { default: 'PulsePass — Le sport sans abonnement', template: '%s | PulsePass' },
  description: 'Accède à un réseau de salles partenaires avec un système de crédits. Explore, réserve, accède — sans engagement.',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'PulsePass', statusBarStyle: 'black-translucent' },
  icons: { icon: '/icons/icon-192.png', apple: '/icons/icon-192.png' },
  openGraph: { type: 'website', siteName: 'PulsePass', title: 'PulsePass — Le sport sans abonnement', description: 'Accède à un réseau de salles partenaires.', locale: 'fr_FR' },
  twitter: { card: 'summary_large_image', title: 'PulsePass', description: 'Accède à un réseau de salles partenaires.' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className={`${montserrat.variable} ${inter.variable} ${jetbrainsMono.variable} min-h-screen antialiased bg-kt-bg text-kt-on-surface`}>
        <a href="#main-content" className="skip-link">Aller au contenu</a>
        <ServiceWorkerRegistration />
        <ToastProvider>
          <ErrorBoundary>
            <Suspense fallback={<LoadingScreen />}>
              <main id="main-content">{children}</main>
            </Suspense>
            <OfflineBanner />
          </ErrorBoundary>
        </ToastProvider>
      </body>
    </html>
  );
}
