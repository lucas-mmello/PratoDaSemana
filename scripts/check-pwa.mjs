import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { createServer } from 'node:http'

const profile = await mkdtemp(join(tmpdir(), 'prato-pwa-'))
const browser = process.env.CHROME_PATH || (process.platform === 'win32' ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' : 'google-chrome')
let server, chrome, socket, proxy
const updateCheck = process.argv.includes('--update')
let revision = 1
async function until(check, label) {
  for (let i = 0; i < 150; i++) { try { const result = await check(); if (result) return result } catch { /* waiting for startup */ } await delay(200) }
  throw new Error(`Tempo esgotado em ${label}`)
}
try {
  server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', updateCheck ? '5189' : '5187', '--strictPort'], { stdio: 'ignore' })
  if (updateCheck) {
    await until(async () => (await fetch('http://127.0.0.1:5189')).ok, 'preview de atualização')
    proxy = createServer(async (req, res) => {
      try {
        const upstream = await fetch(`http://127.0.0.1:5189${req.url}`)
        const headers = Object.fromEntries(upstream.headers)
        delete headers['content-encoding']; delete headers['content-length']; delete headers['transfer-encoding']
        const body = Buffer.from(await upstream.arrayBuffer())
        if (req.url?.split('?')[0] === '/sw.js') {
          headers['cache-control'] = 'no-store'; delete headers.etag; delete headers['last-modified']
          res.writeHead(upstream.status, headers); res.end(Buffer.concat([body, Buffer.from(`\n// Revisão de teste ${revision}\n`)]))
        } else { res.writeHead(upstream.status, headers); res.end(body) }
      } catch { res.writeHead(502); res.end() }
    })
    await new Promise((resolve, reject) => { proxy.once('error', reject); proxy.listen(5187, '127.0.0.1', resolve) })
  }
  await until(async () => (await fetch('http://127.0.0.1:5187')).ok, 'preview')
  chrome = spawn(browser, ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' })
  chrome.on('error', (error) => process.stderr.write(`${error.message}\n`))
  const port = await until(async () => (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0], 'Chrome')
  const page = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json()
  socket = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })
  let sequence = 0; const pending = new Map()
  socket.onmessage = ({ data }) => { const message = JSON.parse(data); const entry = pending.get(message.id); if (entry) { pending.delete(message.id); if (message.error) entry.reject(new Error(message.error.message)); else entry.resolve(message.result) } }
  const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++sequence; pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })) })
  const evaluate = async (expression) => { const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (result.exceptionDetails) throw new Error('Falha ao avaliar página'); return result.result.value }
  await send('Page.enable'); await send('Runtime.enable')
  await send('Page.navigate', { url: 'http://127.0.0.1:5187/' })
  await until(() => evaluate("document.querySelector('h1')?.textContent.includes('Seu painel')"), 'painel')
  await until(() => evaluate('Boolean(navigator.serviceWorker?.controller)'), 'service worker ativo')
  const manifest = await send('Page.getAppManifest')
  const metadata = JSON.parse(manifest.data || '{}')
  if (!metadata.icons?.some((icon) => icon.sizes === '192x192') || !metadata.icons?.some((icon) => icon.sizes === '512x512')) throw new Error('Ícones de instalação ausentes no manifesto.')
  if (process.argv.includes('--layout')) {
    const failures = []
    for (const width of [320, 375, 768, 1024, 1440]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false })
      for (const [path, title] of [['/', 'Seu painel'], ['/receitas', 'Receitas'], ['/receitas/nova', 'Nova receita'], ['/ingredientes', 'Ingredientes'], ['/planejamento', 'Planejamento'], ['/despensa', 'Despensa'], ['/compras', 'Lista de compras'], ['/configuracoes', 'Configurações'], ['/compartilhar-cardapio', 'Cardápio no WhatsApp']]) {
        await send('Page.navigate', { url: `http://127.0.0.1:5187${path}` })
        await until(() => evaluate(`location.pathname === ${JSON.stringify(path)} && document.querySelector('h1')?.textContent.includes(${JSON.stringify(title)})`), title)
        const layout = await evaluate(`(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth, overflow: [...document.querySelectorAll('body *')].filter(el => { const r = el.getBoundingClientRect(); return r.width && (r.right > innerWidth + 2 || r.left < -2) && getComputedStyle(el).position !== 'absolute' }).slice(0, 4).map(el => el.tagName + '.' + String(el.className).slice(0, 60)) }))()`)
        if (layout.scroll > width + 2) failures.push(`${width}px ${path}: ${layout.scroll}px ${layout.overflow.join(', ')}`)
          if (path === '/') {
            const buttonVisible = await evaluate(`(() => {
              const button = document.querySelector('.dashboard-plan-button');
              if (!button) return false;
              const label = [...button.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent.includes('Planejar refeições'));
              if (!label) return false;
              const range = document.createRange(); range.selectNodeContents(label);
              const text = range.getBoundingClientRect(), box = button.getBoundingClientRect();
              return parseFloat(getComputedStyle(button).fontSize) >= 14 && text.width > 0 &&
                text.left >= box.left && text.right <= box.right && text.top >= box.top && text.bottom <= box.bottom;
            })()`)
            if (!buttonVisible) failures.push(`${width}px: texto do botão Planejar refeições fora do botão`)
          }
      }
    }
    if (failures.length) throw new Error(`Rotas com rolagem horizontal:\n${failures.join('\n')}`)
    process.stdout.write('Layouts validados em 320, 375, 768, 1024 e 1440 px.\n')
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
    await send('Page.navigate', { url: 'http://127.0.0.1:5187/receitas/nova' })
    await until(() => evaluate("document.querySelector('h1')?.textContent.includes('Nova receita') && Boolean(document.querySelector('input[type=file]'))"), 'formulário de imagem')
    await evaluate(`(async () => {
      const canvas = document.createElement('canvas'); canvas.width = 1800; canvas.height = 1200;
      const context = canvas.getContext('2d'); const gradient = context.createLinearGradient(0, 0, 1800, 1200);
      gradient.addColorStop(0, '#3e7362'); gradient.addColorStop(1, '#e2a64a'); context.fillStyle = gradient; context.fillRect(0, 0, 1800, 1200);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      const transfer = new DataTransfer(); transfer.items.add(new File([blob], 'foto-teste.png', { type: 'image/png' }));
      const input = document.querySelector('input[type=file]'); input.files = transfer.files; input.dispatchEvent(new Event('change', { bubbles: true })); return true;
    })()`)
    await until(() => evaluate("Boolean(document.querySelector('.recipe-image-message')?.textContent.includes('WebP otimizado'))"), 'conversão WebP em tela móvel')
    process.stdout.write('Imagem PNG de teste convertida para WebP em viewport móvel.\n')
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false })
    await send('Page.navigate', { url: 'http://127.0.0.1:5187/' })
    await until(() => evaluate("document.querySelector('h1')?.textContent.includes('Seu painel')"), 'painel')
  }
  await evaluate(`(async () => {
    const database = await new Promise((resolve, reject) => { const request = indexedDB.open('prato-da-semana'); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error) });
    await new Promise((resolve, reject) => { const tx = database.transaction('preferences', 'readwrite'); tx.objectStore('preferences').put({ key: 'pwaVerification', value: true, updatedAt: new Date().toISOString() }); tx.oncomplete = resolve; tx.onerror = () => reject(tx.error) });
    database.close(); return true;
  })()`)
  const before = await evaluate("(async () => ({ caches: await caches.keys(), databases: (await indexedDB.databases()).map(d => d.name) }))()")
  if (!before.caches.length || !before.databases.includes('prato-da-semana')) throw new Error('Cache ou banco local ausente.')
  if (updateCheck) {
    revision = 2
      await evaluate(`(async () => {
        const registration = await navigator.serviceWorker.getRegistration();
        if (!registration) throw new Error('Registro ausente');
        await registration.update();
      })()`)
      await until(() => evaluate("(async () => Boolean((await navigator.serviceWorker.getRegistration())?.waiting))()"), 'nova versão aguardando confirmação')
      await send('Page.navigate', { url: 'http://127.0.0.1:5187/configuracoes' })
      await until(() => evaluate("Boolean([...document.querySelectorAll('button')].find(button => button.textContent.includes('Atualizar agora')))"), 'ação de atualização')
    await evaluate(`(async () => {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Atualização não ativada')), 20000);
        navigator.serviceWorker.addEventListener('controllerchange', () => { clearTimeout(timer); resolve(true) }, { once: true });
          [...document.querySelectorAll('button')].find(button => button.textContent.includes('Atualizar agora')).click();
      });
    })()`)
    process.stdout.write('Atualização do service worker ativada no Chrome.\n')
  }
  server.kill(); server = null
  await send('Page.navigate', { url: 'http://127.0.0.1:5187/receitas/nova' })
  await until(() => evaluate("document.querySelector('h1')?.textContent.includes('Nova receita')"), 'rota offline')
  const after = await evaluate("(async () => ({ databases: (await indexedDB.databases()).map(d => d.name) }))()")
  if (!after.databases.includes('prato-da-semana')) throw new Error('Banco local indisponível offline.')
  const persisted = await evaluate(`(async () => {
    const database = await new Promise((resolve, reject) => { const request = indexedDB.open('prato-da-semana'); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error) });
    const value = await new Promise((resolve, reject) => { const request = database.transaction('preferences').objectStore('preferences').get('pwaVerification'); request.onsuccess = () => resolve(request.result?.value); request.onerror = () => reject(request.error) });
    database.close(); return value;
  })()`)
  if (!persisted) throw new Error('Dados locais não persistiram offline.')
  process.stdout.write('PWA validada no Chrome: cache ativo, rota direta e IndexedDB disponíveis sem servidor.\n')
} finally {
  socket?.close(); chrome?.kill(); server?.kill(); proxy?.close()
  if (profile.startsWith(join(tmpdir(), 'prato-pwa-'))) await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {})
}
