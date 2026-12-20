import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  if (mode === 'android' && !loadEnv(mode, process.cwd()).VITE_GITHUB_TOKEN?.trim()) {
    throw new Error('Android requires VITE_GITHUB_TOKEN in .env.local')
  }
  return { plugins: [react()], server: { port: 3000 } }
})
