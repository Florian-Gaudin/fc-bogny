import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// L'app est servie sur https://florian-gaudin.github.io/fc-bogny/
// VITE_BASE permet de changer ce chemin (domaine personnalisé : VITE_BASE=/).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    base: env.VITE_BASE ?? '/fc-bogny/',
    plugins: [react()],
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
