import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Psicotécnicos Tragsa Pro',
    short_name: 'PsicoTragsa',
    description: 'Simulacros psicotécnicos infinitos, banco curado y prueba competencial Tragsa.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f4f7f6',
    theme_color: '#0f766e',
    lang: 'es',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };
}
