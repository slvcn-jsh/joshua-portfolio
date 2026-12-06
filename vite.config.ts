import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), 'PCOSINA_')
  return {
    plugins: [react(), tailwindcss()],
    define: {
      __PCOSINA_PREVIEW_URL__: JSON.stringify(env.PCOSINA_PREVIEW_URL || ''),
      __PCOSINA_PREVIEW_LOCAL__: JSON.stringify(
        command === 'serve' && mode === 'development',
      ),
    },
    build: { sourcemap: false },
  }
})
