import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Keep the atlas independent of the pilot and its live weather client.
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
