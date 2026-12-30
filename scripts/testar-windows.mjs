// Abre o aplicativo e confere se a tela inicial aparece. Uso: node scripts/testar-windows.mjs [instalador.exe | Vigesima.exe]
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

let exe = process.argv[2]
if (/Windows\.exe$/.test(exe)) {
  spawnSync(exe, ['/S'], { stdio: 'inherit' })
  const pasta = join(process.env.LOCALAPPDATA, 'Programs')
  exe = readdirSync(pasta).map((d) => join(pasta, d, 'Vigesima.exe')).find(existsSync)
  if (!exe) { console.log('::error::O instalador não instalou'); process.exit(1) }
}
const app = spawn(exe, ['--remote-debugging-port=9333', '--enable-logging'], { stdio: ['ignore', 'pipe', 'pipe'] })
let saida = ''
app.stdout.on('data', (d) => { saida += d }); app.stderr.on('data', (d) => { saida += d }); app.on('exit', (c) => { saida += ` [saiu: ${c}]` })
let visto = ''
for (let i = 0; i < 40 && !visto.includes('Nova campanha'); i++) {
  await new Promise((ok) => setTimeout(ok, 1000))
  try {
    const p = (await (await fetch('http://127.0.0.1:9333/json')).json()).find((x) => x.type === 'page')
    const ws = new WebSocket(p.webSocketDebuggerUrl)
    visto = await new Promise((ok, erro) => {
      setTimeout(erro, 5000, new Error('demorou'))
      ws.onerror = erro
      ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: 'location.href + " " + (document.body?.innerText ?? "")' } }))
      ws.onmessage = (m) => ok(JSON.parse(m.data).result.result.value)
    })
    ws.close()
  } catch (e) { visto = String(e.cause?.message ?? e.message) }
}
const certo = visto.includes('Nova campanha')
console.log(certo ? '::notice::Windows: instala e abre' : `::error::O aplicativo não abriu. Visto: ${visto.slice(0, 200)}. Saída: ${saida.slice(-500)}`.replace(/\r?\n/g, ' '))
app.kill()
process.exitCode = certo ? 0 : 1
