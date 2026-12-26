import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // GitHub Pages обслужва от /smartmedia/; Docker образът задава VITE_BASE=/
  base: process.env.VITE_BASE || '/smartmedia/',
})
