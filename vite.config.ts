import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json' with { type: 'json' };

const { version } = pkg;

export default defineConfig({
  base: '/flip/',
  define: {
    __APP_VERSION__: JSON.stringify(version),
    // Номер сборки виден на главном экране — так на телефоне понятно, какая сборка запущена.
    __APP_BUILD__: JSON.stringify(process.env.BUILD_ID ?? process.env.GITHUB_SHA?.slice(0, 7) ?? 'dev'),
  },
  plugins: [
    react(),
    VitePWA({
      strategies: 'generateSW',
      registerType: 'autoUpdate',
      injectRegister: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        // Новая сборка активируется сразу; перезагрузку страницы выбирает src/pwa/registerUpdates.ts.
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
      },
      manifest: {
        name: 'Flip',
        short_name: 'Flip',
        description: 'Игры на память, логику и счёт в уме: судоку, карточки, цвета, уравнения. Работает без интернета.',
        lang: 'ru',
        display: 'standalone',
        orientation: 'any',
        start_url: '/flip/',
        scope: '/flip/',
        theme_color: '#F5F3FA',
        background_color: '#F5F3FA',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
