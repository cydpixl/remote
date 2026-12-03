import remote from '../../remote.mjs'

const discoveryUrl = 'https://remote-play-pixl.web.app/browser-route.json'
const maxRouteAge = 10000
let cachedRoute

async function resolveGateway() {
  if (cachedRoute?.expiresAt > Date.now()) return cachedRoute.origin
  const discovery = await fetch(discoveryUrl, {
    cache: 'no-store',
    redirect: 'manual',
    signal: AbortSignal.timeout(4500),
  })
  if (!discovery.ok) throw new Error('Remote route discovery failed.')
  const { origin } = await discovery.json()
  if (typeof origin !== 'string' || !/^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/.test(origin)) {
    throw new Error('Remote returned an invalid host route.')
  }
  cachedRoute = { origin, expiresAt: Date.now() + maxRouteAge }
  return origin
}

export function onRequest({ request }) {
  return remote(request, resolveGateway)
}
