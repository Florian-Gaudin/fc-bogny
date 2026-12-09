import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// L'app est servie sur https://florian-gaudin.github.io/fc-bogny/
// VITE_BASE permet de changer ce chemin (domaine personnalisé : VITE_BASE=/).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const base = env.VITE_BASE ?? '/fc-bogny/'
  const shortcutIcon = [{ src: 'pwa-96x96.png', sizes: '96x96', type: 'image/png' }]

  return {
    base,
    plugins: [
      react(),
      VitePWA({
        // Une nouvelle version attend l'accord de l'utilisateur (bannière « Recharger »)
        registerType: 'prompt',
        injectRegister: false,
        includeAssets: ['favicon.ico', 'favicon.svg', 'apple-touch-icon-180x180.png', 'logo-fc-bogny-simple.svg'],
        manifest: {
          id: base,
          name: 'FC Bogny-sur-Meuse',
          short_name: 'FC Bogny',
          description: 'L’app du FC Bogny-sur-Meuse : prochains matchs, résultats, classements, compo et carte de membre.',
          lang: 'fr',
          dir: 'ltr',
          start_url: base,
          scope: base,
          display: 'standalone',
          orientation: 'portrait',
          // Noir écusson : la barre d'état se fond dans l'en-tête de l'app
          theme_color: '#181818',
          background_color: '#ffffff',
          categories: ['sports'],
          icons: [
            { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
            { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
            { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
          screenshots: [
            {
              src: 'screenshots/accueil-mobile.png',
              sizes: '780x1688',
              type: 'image/png',
              form_factor: 'narrow',
              label: 'Accueil : le prochain match, la forme et le classement',
            },
            {
              src: 'screenshots/classement-mobile.png',
              sizes: '780x1688',
              type: 'image/png',
              form_factor: 'narrow',
              label: 'Le classement de chaque équipe du club',
            },
            {
              src: 'screenshots/accueil-large.png',
              sizes: '1280x800',
              type: 'image/png',
              form_factor: 'wide',
              label: 'L’app du club sur ordinateur',
            },
          ],
          // Appui long sur l'icône de l'app
          shortcuts: [
            { name: 'Prochain match', short_name: 'Match', url: `${base}#/matchs`, icons: shortcutIcon },
            { name: 'Compo', url: `${base}#/compo`, icons: shortcutIcon },
            { name: 'Buvette', url: `${base}#/buvette`, icons: shortcutIcon },
            { name: 'Ma carte', url: `${base}#/carte`, icons: shortcutIcon },
          ],
        },
        workbox: {
          // L'app (code, styles, polices latines, logos) est disponible hors ligne
          globPatterns: ['**/*.{js,css,html,woff2,svg,ico}', 'logo-fc-bogny-360.png', 'pwa-192x192.png', 'apple-touch-icon-180x180.png'],
          globIgnores: ['**/*cyrillic*', '**/*greek*', '**/*vietnamese*'],
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            {
              // Logo du club envoyé par le président (nom de fichier unique à chaque changement)
              urlPattern: ({ url }) => url.pathname.includes('/storage/v1/object/public/club/'),
              handler: 'CacheFirst',
              options: {
                cacheName: 'logo-club',
                expiration: { maxEntries: 5 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              // Écussons des clubs adverses (FFF) : gardés 60 jours
              urlPattern: ({ url }) => url.origin === 'https://cdn-transverse.azureedge.net',
              handler: 'CacheFirst',
              options: {
                cacheName: 'ecussons',
                expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 60 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],
        },
      }),
    ],
    server: { port: 5173 },
    build: {
      rolldownOptions: {
        output: {
          // Bibliothèques dans des fichiers séparés : elles restent en cache
          // d'une mise à jour de l'app à l'autre.
          codeSplitting: {
            groups: [
              { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/ },
              { name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/ },
              { name: 'vendor', test: /node_modules[\\/]/ },
            ],
          },
        },
      },
    },
  }
})
