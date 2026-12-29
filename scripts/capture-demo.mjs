import { spawn } from 'node:child_process'
import { mkdtemp, readFile, mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

// Captures real screens in an isolated Chrome profile with fictional data.
const browser = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const output = process.env.DEMO_WORK || join(tmpdir(), 'prato-demo-frames')
await mkdir(output, { recursive: true })
const profile = await mkdtemp(join(tmpdir(), 'prato-demo-'))
const port = 5181
let vite, chrome, socket
async function until(check, description) {
  for (let n = 0; n < 120; n++) {
    try { const value = await check(); if (value) return value } catch { /* starting */ }
    await delay(200)
  }
  throw new Error(`Tempo esgotado: ${description}`)
}
try {
  vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' })
  await until(async () => (await fetch(`http://127.0.0.1:${port}`)).ok, 'Vite')
  chrome = spawn(browser, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' })
  const debugPort = await until(async () => (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0], 'Chrome')
  const page = await (await fetch(`http://127.0.0.1:${debugPort}/json/new?about:blank`, { method: 'PUT' })).json()
  socket = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })
  let sequence = 0; const pending = new Map()
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id); pending.delete(message.id)
      if (message.error) reject(new Error(message.error.message)); else resolve(message.result)
    }
  }
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence; pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params }))
  })
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || 'Falha no navegador')
    return result.result.value
  }
  await send('Page.enable'); await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 700, deviceScaleFactor: 1, mobile: false })
  const navigate = async (path, title) => {
    await send('Page.navigate', { url: `http://127.0.0.1:${port}${path}` })
    await until(() => evaluate(`location.pathname === ${JSON.stringify(path)} && document.querySelector('h1')?.textContent.includes(${JSON.stringify(title)})`), title)
    await evaluate('document.fonts.ready.then(() => true)'); await delay(700)
  }
  const shot = async (name) => {
    await delay(400)
    const image = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
    await writeFile(join(output, `${name}.png`), Buffer.from(image.data, 'base64'))
  }
  await navigate('/', 'Seu painel')
  await evaluate(`(async () => {
    const { ingredientService } = await import('/src/backend/services/ingredients/ingredientService.ts');
    const { recipeService } = await import('/src/backend/services/recipes/recipeService.ts');
    const { mealCategoryService } = await import('/src/backend/services/meal-planning/mealCategoryService.ts');
    const { mealPlanService } = await import('/src/backend/services/meal-planning/mealPlanService.ts');
    const { pantryService } = await import('/src/backend/services/pantry/pantryService.ts');
    const { shoppingService } = await import('/src/backend/services/shopping/shoppingService.ts');
    const { whatsAppContactService } = await import('/src/backend/services/whatsapp/whatsAppContactService.ts');
    const get = async (name, category) => (await ingredientService.findByNameOrAlias(name)).find(i => !i.brand) ?? await ingredientService.create({ name, category });
    const arroz = await get('Arroz branco', 'Grãos');
    const abobora = await get('Abóbora cabotiá', 'Verduras e legumes');
    const ing = (i, quantity, unit) => ({ ingredientId: i.id, ingredientName: i.name, normalizedName: i.normalizedName, normalizedBrand: '', quantity, unit });
    const a = await recipeService.save({ name: 'Arroz com legumes', description: 'Arroz soltinho para o almoço.', servings: 4, prepTimeMinutes: 30, ingredients: [ing(arroz, 300, 'g'), ing(abobora, 200, 'g')], steps: [{ order: 1, instruction: 'Refogue os legumes e cozinhe com o arroz.' }] });
    const b = await recipeService.save({ name: 'Sopa de abóbora', description: 'Sopa cremosa para o jantar.', servings: 2, ingredients: [ing(abobora, 500, 'g')], steps: [{ order: 1, instruction: 'Cozinhe e bata a abóbora.' }] });
    const categories = await mealCategoryService.listActive();
    const d = new Date(); const key = x => x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
    const monday = new Date(d); monday.setDate(d.getDate()-((d.getDay()+6)%7));
    for (let n=0; n<5; n++) { const day = new Date(monday); day.setDate(monday.getDate()+n); const p = await mealPlanService.addOccurrence(key(day), categories[1]?.id || categories[0].id); await mealPlanService.addRecipe(p.id, n%2 ? b.id : a.id); if (key(day)<=key(d) && n<3) await mealPlanService.markCompleted(p.id); }
    await pantryService.add({ ingredientName: 'Arroz', quantity: 1, unit: 'kg' });
    const list = await shoppingService.createList('Compras da semana');
    await shoppingService.addItem(list.id, { ingredientName: 'Tomate', quantity: 4, unit: 'un' });
    await shoppingService.addItem(list.id, { ingredientName: 'Leite', quantity: 1, unit: 'l' });
    await whatsAppContactService.save({ name: 'Contato de exemplo', countryCode: '1', areaCode: '202', number: '5550100' });
  })()`)
  await navigate('/', 'Seu painel'); await shot('painel')
  await navigate('/ingredientes', 'Ingredientes'); await shot('catalogo')
  await evaluate(`(() => { const input = document.querySelector('[aria-label="Buscar ingredientes"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'Hortaliças e raízes'); input.dispatchEvent(new Event('input', { bubbles: true })); })()`)
  await until(() => evaluate("Boolean([...document.querySelectorAll('.ingredient-card h2')].find(el => el.textContent === 'Jiló'))"), 'busca brasileira')
  await evaluate("document.querySelector('.ingredient-card').scrollIntoView({block:'center'})"); await shot('brasileiros')
  await navigate('/planejamento', 'Planejamento'); await shot('planejamento')
  await navigate('/receitas', 'Receitas'); await shot('receitas')
  await navigate('/despensa', 'Despensa'); await shot('despensa')
  await navigate('/compras', 'Lista de compras'); await shot('compras')
  await until(() => evaluate("Boolean(document.querySelector('details.shopping-share'))"), 'compartilhamento')
  await evaluate("document.querySelector('details.shopping-share').open = true; document.querySelector('details.shopping-share').scrollIntoView({block:'center'});"); await shot('compartilhar-compras')
  await navigate('/compartilhar-cardapio', 'Cardápio no WhatsApp'); await shot('whatsapp')
  await evaluate("document.querySelector('.share-checkbox input').click(); document.querySelector('.share-form button[type=submit]').click()")
  await until(() => evaluate("Boolean(document.querySelector('.share-preview textarea'))"), 'prévia do cardápio')
  await evaluate("document.querySelector('.share-preview').scrollIntoView({block:'center'})"); await shot('whatsapp-previa')
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
  await navigate('/', 'Seu painel'); await shot('celular')
  process.stdout.write(`Capturas salvas em ${output}\n`)
} finally {
  socket?.close(); chrome?.kill(); vite?.kill()
  if (profile.startsWith(join(tmpdir(), 'prato-demo-'))) await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {})
}
