import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Keep the atlas standalone with optional weather.
export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [viteSingleFile()],
  build: {
    target: 'es2022',
    outDir: 'dist/map',
    rollupOptions: { input: 'explore.html' },
  },
})
