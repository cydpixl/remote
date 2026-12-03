const portal = 'https://remote-play-pixl.web.app'
const gateway = 'https://remote-play-gateway.cydpixl7.workers.dev'
const portalFiles = new Set(['/access.html', '/games.html', '/auth.mjs', '/remote-icon.png'])
const guestFiles = new Set(['/library.css', '/catalog.css', '/catalog.mjs', '/catalog-view.mjs', '/catalog.json', '/artwork.mjs'])
const forwardedHeaders = ['accept', 'content-type', 'if-match', 'range', 'sec-fetch-site']
const sessionName = '__Host-remote-session'

function message(body, status) {
  return new Response(body, { status, headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' } })
}

export default async function remote(request, resolveGateway = () => gateway) {
  const url = new URL(request.url)
  const path = url.pathname
  if (path === '/robots.txt') return message('User-agent: *\nDisallow: /\n', 200)
  if (/^\/(?:control(?:\/|$)|admin(?:[./]|$)|\.netlify(?:\/|$))/i.test(path)) return message('Not found', 404)
  const read = request.method === 'GET' || request.method === 'HEAD'
  if (!read && (request.headers.get('origin') !== url.origin ||
      request.headers.get('sec-fetch-site') !== 'same-origin')) {
    return message('Open Remote from this site.', 403)
  }

  const cookie = (request.headers.get('cookie') ?? '').split(';')
    .map(value => value.trim()).find(value => value.startsWith(sessionName + '='))
  const signIn = read && path === '/' && (!cookie || url.searchParams.has('signin'))
  const loginQuality = path === '/quality.mjs' && !url.searchParams.has('v')
  const fromPortal = read && (signIn || loginQuality || portalFiles.has(path) || (!cookie && guestFiles.has(path)))
  const headers = new Headers({ 'accept-encoding': 'identity' })
  for (const name of forwardedHeaders) {
    const value = request.headers.get(name)
    if (value) headers.set(name, value)
  }
  if (!fromPortal && cookie) headers.set('cookie', cookie)
  try {
    const upstream = fromPortal ? portal : await resolveGateway()
    const destination = new URL(upstream)
    destination.pathname = path
    destination.search = url.search
    if (!read) headers.set('origin', path === '/remote/login' ? portal : upstream)

    const response = await fetch(destination, {
      method: request.method,
      headers,
      body: read ? undefined : request.body,
      duplex: 'half',
      redirect: 'manual',
      signal: AbortSignal.timeout(16000),
    })
    const outgoing = new Headers(response.headers)
    for (const name of ['content-length', 'content-encoding', 'transfer-encoding', 'access-control-allow-origin']) outgoing.delete(name)
    outgoing.set('Cache-Control', 'private, no-store')
    outgoing.set('X-Content-Type-Options', 'nosniff')
    outgoing.set('X-Robots-Tag', 'noindex, nofollow')
    // Keep the Origin header on same-site form submissions without exposing a cross-site referrer.
    outgoing.set('Referrer-Policy', 'same-origin')

    const location = outgoing.get('location')
    if (location) {
      const next = new URL(location, destination)
      if ((!fromPortal && next.origin === upstream) ||
          (next.origin === portal && !next.pathname.endsWith('.wasm'))) {
        outgoing.set('location', next.pathname + next.search + next.hash)
      }
    }

    let body = response.body
    if (request.method === 'GET' && fromPortal && response.ok) {
      if (signIn || path === '/access.html') {
        body = (await response.text()).replaceAll(gateway + '/remote/login', '/remote/login')
        const policy = outgoing.get('content-security-policy')
        if (policy) outgoing.set('content-security-policy', policy.replace(/form-action [^;]+/, "form-action 'self'"))
      } else if (path === '/auth.mjs') {
        body = (await response.text()).replace(
          "import { chooseGateway } from './routes.mjs'",
          'const chooseGateway = async () => location.origin',
        )
      }
    } else if (request.method === 'POST' && path === '/remote/login' &&
               outgoing.get('content-type')?.startsWith('text/html')) {
      body = (await response.text()).replaceAll('href="' + portal + '"', 'href="/?signin=1"')
    }
    return new Response(body, { status: response.status, headers: outgoing })
  } catch {
    return message('Remote Host is unavailable. Try again shortly.', 503)
  }
}
