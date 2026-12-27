import type { Metadata, Viewport } from 'next';
import './globals.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.BETTER_AUTH_URL || 'http://localhost:3000'),
  title: { default: 'Ponto de Contato', template: '%s · Ponto de Contato' },
  description: 'Publicação independente de ensaios sobre filosofia, teologia, música, cinema e cultura.',
  icons: { icon: '/favicon.png' },
  openGraph: { siteName: 'Ponto de Contato', locale: 'pt_BR', type: 'website' }
};
export const viewport: Viewport = { themeColor: '#ffffff', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
