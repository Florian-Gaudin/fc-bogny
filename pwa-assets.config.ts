/**
 * Icônes et écrans de démarrage iOS, générés depuis l'icône du club :
 *   npx pwa-assets-generator
 * Les fichiers produits sont versionnés dans public/ (pas de génération au déploiement).
 */
import { AllAppleDeviceNames, createAppleSplashScreens, defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

const white = { background: '#ffffff', fit: 'contain' } as const

export default defineConfig({
  headLinkOptions: { preset: '2023', basePath: '/fc-bogny/' },
  preset: {
    ...minimal2023Preset,
    // Icône « maskable » : Android la découpe en cercle ou en goutte ; 30 % de marge pour que l'écusson reste entier
    maskable: { sizes: [512], padding: 0.3, resizeOptions: white },
    apple: { sizes: [180], padding: 0.12, resizeOptions: white },
    transparent: { sizes: [64, 96, 192, 512], padding: 0.04, favicons: [[48, 'favicon.ico']] },
    // Écran de démarrage iOS : fond blanc, logo centré (iPhone uniquement : l'app vise le téléphone)
    appleSplashScreens: createAppleSplashScreens(
      {
        padding: 0.4,
        resizeOptions: white,
        linkMediaOptions: { log: false, addMediaScreen: true, basePath: '/fc-bogny/', xhtml: false },
        png: { compressionLevel: 9, quality: 70 },
      },
      AllAppleDeviceNames.filter((name) => name.startsWith('iPhone')),
    ),
  },
  images: ['public/icone-fc-bogny-1024.png'],
})
