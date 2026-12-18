import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const sourcePath = new URL('./src/', import.meta.url).pathname.replace(/^\/([A-Za-z]:\/)/, '$1')

export default defineConfig({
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
      registerType: 'autoUpdate',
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
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,avif,woff2}']
      }
    })
  ]
})
