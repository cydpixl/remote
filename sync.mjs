import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const cloudflare = 'https://remote-pc-16d.pages.dev'
const browserSignIn = 'https://remote-play-pixl.web.app/?signin=1'
const githubBase = '/remote/'
const output = fileURLToPath(new URL('docs/', import.meta.url))
const pages = [
  'index.html', 'download/index.html', 'installation/index.html',
  'support/index.html', 'status/index.html', 'about/index.html',
  'licenses/index.html', '404.html',
]

async function readPublicFile(path, status = 200) {
  const response = await fetch(`${cloudflare}/${path}`, {
    redirect: 'error',
    signal: AbortSignal.timeout(30000),
  })
  if (response.status !== status) throw new Error(`${path}: HTTP ${response.status}`)
  return Buffer.from(await response.arrayBuffer())
}

async function writePublicFile(path, data) {
  const target = join(output, path)
  await mkdir(dirname(target), { recursive: true })
  await writeFile(target, data)
}

const manifestPath = 'download/files/manifest.json'
const manifest = await readPublicFile(manifestPath)
const release = JSON.parse(manifest).releases.find(entry => entry.name === 'Remote')
if (!release || !/^Remote-\d+\.\d+\.\d+-x64-Setup\.exe$/.test(release.file) ||
    !Number.isSafeInteger(release.bytes) || release.bytes < 1 ||
    !/^[a-f0-9]{64}$/.test(release.sha256)) {
  throw new Error('The public Windows release manifest is invalid.')
}

const installerPath = `download/files/${release.file}`
const installer = await readPublicFile(installerPath)
if (installer.length !== release.bytes || createHash('sha256').update(installer).digest('hex') !== release.sha256) {
  throw new Error('The Windows installer does not match the release manifest.')
}

const html = await Promise.all(pages.map(async file => {
  const missing = file === '404.html'
  const route = missing ? 'github-pages-missing-page-check/' : file.replace(/index\.html$/, '')
  // GitHub Pages serves its project under a prefix rather than at the origin root.
  let page = (await readPublicFile(route, missing ? 404 : 200)).toString('utf8')
    .replace(/\b(href|src)="\/(?!\/)/g, `$1="${githubBase}`)
  if (file === 'index.html' || file === 'download/index.html') {
    const navEnd = '</nav>'
    if (!page.includes(navEnd)) throw new Error(`Could not find the navigation in ${file}.`)
    page = page.replace(navEnd, `<a href="${browserSignIn}">Play in browser</a>${navEnd}`)
  }
  return [file, page]
}))

const assets = ['site.css', 'icon.png']
if (html.some(([, page]) => page.includes('src="/remote/remote-client.jpg"'))) assets.push('remote-client.jpg')
const files = await Promise.all(assets.map(async file => [file, await readPublicFile(file)]))
await Promise.all([...html, ...files, [manifestPath, manifest], [installerPath, installer], ['.nojekyll', '']]
  .map(([path, data]) => writePublicFile(path, data)))
console.log(`Prepared Remote ${release.file} and ${pages.length} pages.`)
