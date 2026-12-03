import { createServer } from 'node:http'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import remote from './remote.mjs'

const port = Number(process.env.PORT ?? (process.env.RENDER ? 10000 : 41096))
const origin = new URL(process.env.RENDER_EXTERNAL_URL ?? `http://localhost:${port}`).origin

createServer(async (incoming, outgoing) => {
  if (!incoming.url?.startsWith('/') || incoming.url.startsWith('//')) {
    outgoing.writeHead(400).end()
    return
  }

  if (['GET', 'HEAD'].includes(incoming.method) && incoming.url === '/healthz') {
    outgoing.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' }).end('ready')
    return
  }

  try {
    const method = incoming.method
    const request = new Request(origin + incoming.url, {
      method,
      headers: incoming.headers,
      body: method === 'GET' || method === 'HEAD' ? undefined : incoming,
      duplex: 'half',
    })
    const response = await remote(request)
    const headers = Object.fromEntries(response.headers)
    if (response.headers.has('set-cookie')) headers['set-cookie'] = response.headers.getSetCookie()
    outgoing.writeHead(response.status, headers)
    if (response.body) await pipeline(Readable.fromWeb(response.body), outgoing)
    else outgoing.end()
  } catch {
    if (outgoing.headersSent) outgoing.destroy()
    else outgoing.writeHead(502, { 'Cache-Control': 'no-store' }).end('Remote gateway unavailable.')
  }
}).listen(port, '0.0.0.0', () => console.log(`Remote gateway listening on port ${port}`))
