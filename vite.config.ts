import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

// Sur GitHub Pages, l'appli est servie sous /<nom-du-dépôt>/ : le déploiement fournit BASE_PATH.
export default defineConfig(({ command, isPreview }) => {
  const base = process.env.BASE_PATH ?? (command === 'build' || isPreview ? '/masse/' : '/');
  return {
    base,
    server: { port: 5173, strictPort: true },
    plugins: [
      preact(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: 'auto',
        includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
        manifest: {
          name: 'Masse — muscu & nutrition',
          short_name: 'Masse',
          description:
            'Suivi des séances, des repas et du poids pour la prise de masse. Les données restent sur le téléphone.',
          lang: 'fr',
          display: 'standalone',
          orientation: 'portrait',
          background_color: '#0e1014',
          theme_color: '#0e1014',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
          navigateFallback: 'index.html',
          cleanupOutdatedCaches: true,
        },
      }),
    ],
  };
});
