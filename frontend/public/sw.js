// Solo navegaciones de la aplicación. No interceptar la API ni guardar datos.
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || request.mode !== 'navigate') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin || /^\/api(\/|$)/.test(url.pathname)) return
  event.respondWith(fetch(request, { cache: 'no-store' }).catch(() =>
    new Response('Sin conexión. Comprueba tu red y vuelve a cargar Credit Control.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
    })
  ))
})
