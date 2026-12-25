import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath, URL } from 'node:url'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // Offline support for Local mode: precache the app shell so BugsTow keeps
    // working with no network. It never caches /api (team data must be live).
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
        // Team mode code is only needed on a team server (which must be
        // reachable anyway), so Local visitors never download it.
        globIgnores: ['**/TeamRoot-*.js'],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/api/],
        runtimeCaching: [
          {
            // Never serve stale team API data from the cache.
            urlPattern: /\/api\//,
            handler: 'NetworkOnly',
          },
        ],
      },
      manifest: {
        name: 'BugsTow',
        short_name: 'BugsTow',
        description: 'A privacy-first issue tracker. Spot it. Stow it. Fix it.',
        theme_color: '#0f766e',
        background_color: '#11161c',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: process.env.BUGSTOW_DEV_HOST || 'localhost', // BUGSTOW_DEV_HOST=0.0.0.0 to open it from another device
    port: parseInt(process.env.PORT || '8443'),
    // In development, proxy API + auth calls to a locally running team server
    // so the team UI can be exercised end-to-end. Set BUGSTOW_SERVER to override.
    proxy: {
      '/api': {
        target: process.env.BUGSTOW_SERVER || 'http://localhost:8080',
        changeOrigin: false,
      },
    },
  },
  preview: {
    host: process.env.BUGSTOW_DEV_HOST || 'localhost', // BUGSTOW_DEV_HOST=0.0.0.0 to open it from another device
    port: parseInt(process.env.PORT || '8443'),
  },
})
