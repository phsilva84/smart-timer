import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Caminhos relativos: o app funciona em qualquer pasta do servidor.
  base: './',
  plugins: [
    VitePWA({
      // A versão nova só entra quando o app é reaberto, nunca no meio de um treino.
      registerType: 'prompt',
      injectRegister: 'script-defer',
      workbox: { globPatterns: ['**/*.{html,js,css,woff2,svg,png}'] },
      manifest: {
        name: 'Smart Timer',
        short_name: 'Smart Timer',
        description: 'Timer de rounds e exercícios para abrir no celular e espelhar na TV.',
        lang: 'pt-BR',
        display: 'standalone',
        background_color: '#0a469b',
        theme_color: '#0a469b',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
  ],
  test: { include: ['src/**/*.test.ts'] },
});
