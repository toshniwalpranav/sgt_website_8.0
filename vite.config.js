import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  base: './',
  server: { proxy: { '/api': 'http://localhost:4000', '/s/': 'http://localhost:4000', '/ui/': { target: 'http://localhost:4000', bypass: () => '/builder/index.html' } } },
  plugins: [react(), viteSingleFile()],
  build: { assetsInlineLimit: 100000000 },
})
