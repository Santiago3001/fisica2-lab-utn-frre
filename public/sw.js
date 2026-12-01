const CACHE_ACTUAL = 'fisica2-app-shell-v2'

self.addEventListener('install', (evento) => {
  evento.waitUntil((async () => {
    const cache = await caches.open(CACHE_ACTUAL)
    const recursos = new Set(['/', '/logo-utn.jpg'])

    try {
      const respuesta = await fetch('/build/manifest.json', { cache: 'no-store' })
      if (!respuesta.ok) throw new Error('No se pudo leer el manifiesto de recursos.')
      const manifiesto = await respuesta.json()
      for (const entrada of Object.values(manifiesto)) {
        if (entrada.file) recursos.add(`/build/${entrada.file}`)
        for (const archivo of [...(entrada.css ?? []), ...(entrada.assets ?? [])]) {
          recursos.add(`/build/${archivo}`)
        }
      }
    } catch {
      // Si falta el manifiesto durante la instalación, al menos queda disponible el inicio.
    }

    await cache.addAll([...recursos])
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (evento) => {
  evento.waitUntil((async () => {
    const nombres = await caches.keys()
    await Promise.all(nombres.filter((nombre) => nombre.startsWith('fisica2-app-shell-') && nombre !== CACHE_ACTUAL).map((nombre) => caches.delete(nombre)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (evento) => {
  const solicitud = evento.request
  const url = new URL(solicitud.url)
  if (solicitud.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return

  if (solicitud.mode === 'navigate') {
    evento.respondWith((async () => {
      try {
        const respuesta = await fetch(solicitud)
        if (respuesta.ok) {
          const cache = await caches.open(CACHE_ACTUAL)
          await cache.put('/', respuesta.clone())
        }
        return respuesta
      } catch {
        return (await caches.match('/')) ?? Response.error()
      }
    })())
    return
  }

  if (url.pathname.startsWith('/build/assets/') || url.pathname === '/logo-utn.jpg') {
    evento.respondWith((async () => {
      const cache = await caches.open(CACHE_ACTUAL)
      const guardado = await cache.match(solicitud)
      if (guardado) return guardado
      const respuesta = await fetch(solicitud)
      if (respuesta.ok) await cache.put(solicitud, respuesta.clone())
      return respuesta
    })())
  }
})
