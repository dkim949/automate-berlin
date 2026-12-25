import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { readFileSync } from 'node:fs'
const licenses = readFileSync('THIRD-PARTY.txt', 'utf8').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
export default defineConfig({
  base:'./', publicDir:false,
  plugins:[viteSingleFile(), {
    name: 'include-dependency-licenses',
    transformIndexHtml: html => html.replace('</body>', () => '<template id="licenses">' + licenses + '</template></body>'),
  }],
  build:{target:'es2022',assetsInlineLimit: 12*1024*1024},
  server: {host:'127.0.0.1'}
})
