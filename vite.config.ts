import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const sourcePath = new URL('./src/', import.meta.url).pathname.replace(/^\/([A-Za-z]:\/)/, '$1')

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  return {
  define: {
    __APP_VERSION__: JSON.stringify(env.npm_package_version || '0.1.0'),
    __APP_BUILD__: JSON.stringify(env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC')
  },
  resolve: {
    alias: {
      '@backend': `${sourcePath}backend`,
      '@frontend': `${sourcePath}frontend`,
      '@shared': `${sourcePath}shared`
    }
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Prato da Semana',
        short_name: 'Prato da Semana',
        description: 'Organize refeições, receitas e compras.',
        theme_color: '#f6f8f3',
        background_color: '#f6f8f3',
        display: 'standalone',
        lang: 'pt-BR',
        id: '/',
        scope: '/',
        start_url: '/',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }
        ]
      },
      workbox: {
        clientsClaim: true,
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,avif,woff2}']
      }
    })
  ]
  }
})
