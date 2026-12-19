import { registerSW } from 'virtual:pwa-register'

/**
 * Pick up a new version as soon as it is deployed: check on launch and whenever
 * the app comes back to the foreground, and reload once the new worker takes over.
 */
export function startAutoUpdate() {
  if (!('serviceWorker' in navigator)) return
  registerSW({
    immediate: true,
    onRegisteredSW(_url, reg) {
      if (!reg) return
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {})
      })
    },
  })
}
