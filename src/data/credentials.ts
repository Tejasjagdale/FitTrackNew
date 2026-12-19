import { Capacitor, registerPlugin } from '@capacitor/core'

const vault = registerPlugin<{
  read(): Promise<{value?: string}>
  save(options: {value: string}): Promise<void>
}>('FitCredentials')

export const android = Capacitor.getPlatform() === 'android'
export let token = android ? '' : import.meta.env.VITE_GITHUB_TOKEN
export let mealKey = android ? '' : import.meta.env.VITE_GROQ_KEY

export async function restoreCredentials() {
  if (!android) return
  const { value } = await vault.read()
  if (value) {
    const saved = JSON.parse(value)
    token = saved.token
    mealKey = saved.mealKey
  }
}

export function saveCredentials(next: string, groq: string) {
  return vault.save({ value: JSON.stringify({ token: next, mealKey: groq || mealKey }) })
}
