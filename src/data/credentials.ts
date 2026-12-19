import { Capacitor, registerPlugin } from '@capacitor/core'

const vault = registerPlugin<{
  read(): Promise<{value?: string}>
}>('FitCredentials')

export const android = Capacitor.getPlatform() === 'android'
export let token = import.meta.env.VITE_GITHUB_TOKEN
export let mealKey = import.meta.env.VITE_GROQ_KEY

export async function restoreCredentials() {
  if (!android) return
  const { value } = await vault.read()
  if (value) {
    const saved = JSON.parse(value)
    token = saved.token || token
    mealKey = saved.mealKey || mealKey
  }
}
