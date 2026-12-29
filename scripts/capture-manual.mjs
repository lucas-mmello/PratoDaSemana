import { spawn } from 'node:child_process'
import { mkdtemp, readFile, mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

// Uses a temporary browser profile; no existing browser data is accessed.
const browser = process.env.CHROME_PATH || (process.platform === 'win32' ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' : 'google-chrome')
const profile = await mkdtemp(join(tmpdir(), 'prato-manual-'))
const port = 5179
let vite, chrome, socket
async function until(check, description) {
  for (let attempt = 0; attempt < 100; attempt++) {
    try { const result = await check(); if (result) return result } catch { /* startup not ready */ }
    await delay(200)
  }
  throw new Error(`Tempo esgotado: ${description}`)
}
try {
  vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' })
  await until(async () => (await fetch(`http://127.0.0.1:${port}`)).ok, 'Vite')
  chrome = spawn(browser, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' })
  chrome.on('error', (error) => process.stderr.write(`${error.message}\n`))
  const debugPort = await until(async () => (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0], 'Chrome; configure CHROME_PATH')
  const page = await (await fetch(`http://127.0.0.1:${debugPort}/json/new?about:blank`, { method: 'PUT' })).json()
  socket = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })
  let sequence = 0; const pending = new Map()
  socket.onmessage = ({ data }) => { const message = JSON.parse(data); if (message.id && pending.has(message.id)) { const { resolve, reject } = pending.get(message.id); pending.delete(message.id); if (message.error) reject(new Error(message.error.message)); else resolve(message.result) } }
  const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++sequence; pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })) })
  const evaluate = async (expression) => { const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || 'Falha no navegador'); return result.result.value }
  await send('Page.enable'); await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false })
  const navigate = async (path, title) => {
    await send('Page.navigate', { url: `http://127.0.0.1:${port}${path}` })
    await until(() => evaluate(`location.pathname === ${JSON.stringify(path)} && document.querySelector('h1')?.textContent.includes(${JSON.stringify(title)})`), title)
    await evaluate('document.fonts.ready.then(() => true)'); await delay(500)
  }
  await navigate('/', 'Seu painel')
  await evaluate(`(async () => {
    const { ingredientService } = await import('/src/backend/services/ingredients/ingredientService.ts');
    const { recipeService } = await import('/src/backend/services/recipes/recipeService.ts');
    const { mealCategoryService } = await import('/src/backend/services/meal-planning/mealCategoryService.ts');
    const { mealPlanService } = await import('/src/backend/services/meal-planning/mealPlanService.ts');
    const { pantryService } = await import('/src/backend/services/pantry/pantryService.ts');
    const { shoppingService } = await import('/src/backend/services/shopping/shoppingService.ts');
    const getIngredient = async (name, category) => {
      const matches = await ingredientService.findByNameOrAlias(name);
      return matches.find(item => !item.brand) ?? await ingredientService.create({ name, category });
    };
    const arroz = await getIngredient('Arroz branco', 'Grãos');
    const abobora = await getIngredient('Abóbora cabotiá', 'Verduras e legumes');
    const ingredient = (i, quantity, unit) => ({ ingredientId: i.id, ingredientName: i.name, normalizedName: i.normalizedName, normalizedBrand: '', quantity, unit });
    const a = await recipeService.save({ name: 'Arroz com legumes', description: 'Arroz soltinho para o almoço.', servings: 4, prepTimeMinutes: 30, ingredients: [ingredient(arroz, 300, 'g'), ingredient(abobora, 200, 'g')], steps: [{ order: 1, instruction: 'Refogue os legumes e cozinhe com o arroz.' }] });
    const b = await recipeService.save({ name: 'Sopa de abóbora', description: 'Sopa cremosa para o jantar.', servings: 2, ingredients: [ingredient(abobora, 500, 'g')], steps: [{ order: 1, instruction: 'Cozinhe e bata a abóbora.' }] });
    const categories = await mealCategoryService.listActive();
    const d = new Date(); const key = (x) => x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
    const monday = new Date(d); monday.setDate(d.getDate()-((d.getDay()+6)%7));
    for (let n=0; n<5; n++) { const day = new Date(monday); day.setDate(monday.getDate()+n); const p = await mealPlanService.addOccurrence(key(day), categories[1]?.id || categories[0].id); await mealPlanService.addRecipe(p.id, n%2 ? b.id : a.id); if (key(day)<=key(d) && n<3) await mealPlanService.markCompleted(p.id); }
    await pantryService.add({ ingredientName: 'Arroz', quantity: 1, unit: 'kg' });
    await pantryService.add({ ingredientName: 'Abóbora', quantity: 500, unit: 'g' });
    const list = await shoppingService.createList('Compras da semana');
    await shoppingService.addItem(list.id, { ingredientName: 'Tomate', quantity: 4, unit: 'un' });
    await shoppingService.addItem(list.id, { ingredientName: 'Leite', quantity: 1, unit: 'l' });
    return true;
  })()`)
  const output = join('docs', 'manual', 'imagens'); await mkdir(output, { recursive: true })
  if (process.argv.includes('--sharing')) {
    await evaluate(`(async () => {
      const { whatsAppContactService } = await import('/src/backend/services/whatsapp/whatsAppContactService.ts');
      await whatsAppContactService.save({ name: 'Contato de exemplo', countryCode: '1', areaCode: '202', number: '5550100' });
    })()`)
    await navigate('/compras', 'Lista de compras')
    await until(() => evaluate("Boolean(document.querySelector('details.shopping-share'))"), 'lista de compras')
    await evaluate("document.querySelector('details.shopping-share').open = true")
    await until(() => evaluate("Boolean(document.querySelector('.shopping-share-content textarea') && [...document.querySelectorAll('.shopping-share-content option')].some(o => o.textContent.includes('Contato de exemplo')))"), 'prévia de compartilhamento')
    await evaluate("document.querySelector('details.shopping-share').scrollIntoView({block:'center'})")
    await delay(500)
    let shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
    await writeFile(join(output, 'compras-compartilhar.png'), Buffer.from(shot.data, 'base64'))
    await navigate('/compartilhar-cardapio', 'Cardápio no WhatsApp')
    shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
    await writeFile(join(output, 'cardapio-compartilhar.png'), Buffer.from(shot.data, 'base64'))
    process.stdout.write('Capturas de compartilhamento salvas.\n')
  } else {
  for (const [name, path, title] of [
    ['painel', '/', 'Seu painel'], ['receitas', '/receitas', 'Receitas'], ['nova-receita', '/receitas/nova', 'Nova receita'],
    ['ingredientes', '/ingredientes', 'Ingredientes'], ['planejamento', '/planejamento', 'Planejamento'],
    ['despensa', '/despensa', 'Despensa'], ['compras', '/compras', 'Lista de compras'], ['configuracoes', '/configuracoes', 'Configurações']
  ]) {
    await navigate(path, title)
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
    await writeFile(join(output, `${name}.png`), Buffer.from(shot.data, 'base64'))
    if (name === 'ingredientes') {
      await evaluate(`(() => {
        const input = document.querySelector('[aria-label="Buscar ingredientes"]');
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'Hortaliças e raízes');
        input.dispatchEvent(new Event('input', { bubbles: true }));
      })()`)
      await until(() => evaluate("Boolean([...document.querySelectorAll('.ingredient-card h2')].find(el => el.textContent === 'Jiló'))"), 'catálogo brasileiro')
      const brazil = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
      await writeFile(join(output, 'ingredientes-brasileiros.png'), Buffer.from(brazil.data, 'base64'))
    }
  }
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
  for (const [name, path, title] of [['celular-painel', '/', 'Seu painel'], ['celular-semana', '/planejamento', 'Planejamento'], ['celular-configuracoes', '/configuracoes', 'Configurações']]) {
    await navigate(path, title)
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
    await writeFile(join(output, `${name}.png`), Buffer.from(shot.data, 'base64'))
  }
  process.stdout.write('Capturas salvas em docs/manual/imagens.\n')
  }
} finally {
  socket?.close(); chrome?.kill(); vite?.kill()
  // Only the unique temporary directory created by mkdtemp is removed.
  if (profile.startsWith(join(tmpdir(), 'prato-manual-'))) await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {})
}
