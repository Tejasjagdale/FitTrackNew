import { Capacitor } from '@capacitor/core'

// Only the web app persists drafts and caches between sessions.
export function webStorage() {
  if (import.meta.env.MODE === 'android' || Capacitor.isNativePlatform()) return undefined
  return window.localStorage
}
