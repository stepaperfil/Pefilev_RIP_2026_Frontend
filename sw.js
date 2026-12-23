const CACHE_VERSION = "2a2c9f8bbbcd084f"
const PRECACHE = ["assets/index-CI2Y2Q_m.js","assets/index-DYoEjX7G.css","default-life-cycle-stage.jpg","default-life-cycle-stage.mp4","icons/tco-192.png","icons/tco-512.png","index.html","logo.png","manifest.webmanifest","mock/commissioning.jpg","mock/commissioning.mp4","mock/disposal.jpg","mock/disposal.mp4","mock/maintenance-1.jpg","mock/maintenance.mp4","mock/purchase-dmu50.jpg","mock/purchase-dmu50.mp4","mock/retrofit.jpg","mock/retrofit.mp4"]
/* global CACHE_VERSION, PRECACHE */
const scope = self.registration.scope
const prefix = `tco-static:${scope}:`
const cacheName = prefix + CACHE_VERSION
const assets = new Set(PRECACHE.map(path => new URL(path, scope).href))
const indexUrl = new URL('index.html', scope).href
const basePath = new URL(scope).pathname

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll([...assets].map(url => new Request(url, { cache: 'reload' }))),
  ))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== cacheName)
      .map(name => caches.delete(name)))
    await self.clients.claim()
  })())
})

async function fromCache(request) {
  const cache = await caches.open(cacheName)
  const hit = await cache.match(request.url)
  if (!hit) return fetch(request)

  // Video players request byte ranges even when the entire clip is cached.
  const range = request.headers.get('range')
  if (!range) return hit
  const parts = /^bytes=(\d*)-(\d*)$/.exec(range)
  if (!parts || (!parts[1] && !parts[2])) return fetch(request)
  const body = await hit.blob()
  const start = parts[1] ? Number(parts[1]) : Math.max(0, body.size - Number(parts[2]))
  const end = parts[1] && parts[2] ? Math.min(Number(parts[2]), body.size - 1) : body.size - 1
  if (start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${body.size}` } })
  }
  return new Response(body.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': body.type,
      'Content-Length': String(end - start + 1),
      'Content-Range': `bytes ${start}-${end}/${body.size}`,
      'Accept-Ranges': 'bytes',
    },
  })
}

self.addEventListener('fetch', event => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(basePath)) return
  const path = url.pathname.slice(basePath.length)
  if (/^(api|tco-assets)(\/|$)/.test(path)) return
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(cacheName)
      return (await cache.match(indexUrl)) ?? Response.error()
    }))
  } else if (assets.has(url.href)) {
    event.respondWith(fromCache(request))
  }
})
