import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Kaarya (the team work portal) is built as its own page at /kaarya, next to the website.
// npm run build builds both; npm run dev:kaarya runs it locally at http://localhost:5174/kaarya/
export default defineConfig({
  root: 'kaarya',
  base: '/kaarya/',
  plugins: [react(), tailwindcss()],
  build: { outDir: '../dist/kaarya', emptyOutDir: true },
  server: { port: 5174, fs: { allow: ['..'] }, proxy: { '/api': 'http://localhost:4000' } },
})
