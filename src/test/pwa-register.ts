// Remplace le module virtuel de vite-plugin-pwa pendant les tests
export function useRegisterSW() {
  const state = [false, () => {}] as const
  return { needRefresh: state, offlineReady: state, updateServiceWorker: async () => {} }
}
