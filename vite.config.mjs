import { resolve } from 'path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  root: 'src/renderer',
  plugins: [react()],
  resolve: {
    alias: {
      '@renderer': resolve('src/renderer/src')
    }
  },
  define: {
    'import.meta.env.VITE_APP_VERSION': JSON.stringify('1.0.0')
  },
  build: {
    outDir: '../../web-dist',
    emptyOutDir: true
  }
})
