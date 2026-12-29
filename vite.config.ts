import { createRequire } from 'node:module'
import { dirname } from 'node:path'
import { defineConfig, normalizePath } from 'vite'
import react from '@vitejs/plugin-react-swc'
import { viteStaticCopy } from 'vite-plugin-static-copy'

const require = createRequire(import.meta.url)
const office = normalizePath(dirname(require.resolve('@matbee/libreoffice-converter/package.json')))

export default defineConfig({
  plugins: [react(), viteStaticCopy({
    targets: [
      { src: `${office}/wasm/soffice.{js,wasm,data,worker.js}`, dest: 'office-engine/wasm', rename: { stripBase: true } },
      { src: `${office}/dist/browser.worker.global.js`, dest: 'office-engine/dist', rename: { stripBase: true } },
    ],
  })],
  server: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
})
