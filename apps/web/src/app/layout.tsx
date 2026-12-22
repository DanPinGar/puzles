import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Psicotécnicos Tragsa Pro — Plataforma de Preparación',
    template: '%s | Psicotécnicos Tragsa Pro',
  },
  description:
    'Plataforma profesional de preparación para pruebas psicotécnicas de carácter general y prueba competencial del Grupo Tragsa.',
  applicationName: 'Psicotécnicos Tragsa Pro',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'PsicoTragsa',
  },
};

export const viewport: Viewport = {
  themeColor: '#0f766e',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen font-sans antialiased selection:bg-teal-100 selection:text-teal-900">
        {children}
      </body>
    </html>
  );
}
