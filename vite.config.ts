import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin, type ProxyOptions } from 'vite'

function offlineWorker(): Plugin {
  return {
    name: 'tco-offline-worker',
    apply: 'build',
    writeBundle({ dir }) {
      if (!dir) return
      const files = readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter(entry => entry.isFile() && entry.name !== 'sw.js' && !entry.name.endsWith('.map'))
        .map(entry => resolve(entry.parentPath, entry.name))
        .sort()
      const script = readFileSync(new URL('./scripts/service-worker.js', import.meta.url), 'utf8')
      const version = createHash('sha256').update(script)
      const precache = files.map(file => {
        const path = relative(dir, file).replaceAll('\\', '/')
        version.update(path).update(readFileSync(file))
        return path
      })
      writeFileSync(resolve(dir, 'sw.js'),
        `const CACHE_VERSION = ${JSON.stringify(version.digest('hex').slice(0, 16))}\n` +
        `const PRECACHE = ${JSON.stringify(precache)}\n` + script,
      )
    },
  }
}

const proxy: Record<string, ProxyOptions> = {
  '^/api(?:/|$)': {
    target: 'http://127.0.0.1:8082',
    xfwd: true,
    proxyTimeout: 30000,
    configure(proxyServer) {
      proxyServer.on('proxyRes', (response) => {
        response.headers['cache-control'] = 'no-store'
      })
      proxyServer.on('error', (_error, _request, response) => {
        if ('writeHead' in response && !response.headersSent) {
          response.writeHead(502, { 'Content-Type': 'application/json' })
          response.end(JSON.stringify({ error: 'Веб-сервис недоступен' }))
        }
      })
    },
  },
  '/tco-assets/': { target: 'http://127.0.0.1:9000', changeOrigin: true },
}

export default defineConfig(({ mode }) => {
  const lan = mode === 'lan'
  const key = new URL('./.certs/key.pem', import.meta.url)
  const cert = new URL('./.certs/cert.pem', import.meta.url)
  if (lan && (!existsSync(key) || !existsSync(cert))) {
    throw new Error('Создайте сертификат: npm run cert:lan -- <IPv4 ноутбука>')
  }
  const https = lan ? {
    key: readFileSync(key),
    cert: readFileSync(cert),
  } : undefined
  const host = lan ? (process.env.TCO_LAN_HOST || '0.0.0.0') : '127.0.0.1'
  const pages = mode === 'pages'

  return {
    base: pages ? '/Pefilev_RIP_2026_Frontend/' : '/',
    plugins: [react(), offlineWorker()],
    build: { outDir: pages ? 'dist-pages' : 'dist' },
    server: { host, port: 3000, strictPort: true, https, proxy },
    preview: { host, port: 3000, strictPort: true, https, proxy },
  }
})
