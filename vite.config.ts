import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => ({
  define: mode === 'android' ? {
    'import.meta.env.VITE_GITHUB_TOKEN': 'undefined',
    'import.meta.env.VITE_GROQ_KEY': 'undefined'
  } : {},
  plugins: [react()],
  server: { port: 3000 }
}))
