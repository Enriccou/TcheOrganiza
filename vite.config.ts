import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    // Não vigiar a pasta do Rust: os executáveis de build ficam bloqueados e derrubam o Vite (EBUSY).
    watch: { ignored: ['**/src-tauri/**'] },
  },
  test: { environment: 'node' },
})
