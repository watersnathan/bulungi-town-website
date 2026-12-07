import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'

function stripMissingLucideMaps(): Plugin {
  return {
    name: 'strip-missing-lucide-maps',
    enforce: 'pre',
    apply: 'serve',
    transform(code, id) {
      if (!id.includes('lucide-react')) return null
      if (!code.includes('sourceMappingURL=')) return null
      return { code: code.replace(/\/\/[#@]\s*sourceMappingURL=.*$/gm, ''), map: null }
    },
  }
}

export default defineConfig({
  base: '/bulungi-town-website/',
  plugins: [stripMissingLucideMaps(), react()],
  optimizeDeps: { exclude: ['lucide-react'] },
})
