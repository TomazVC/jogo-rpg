// Abre o aplicativo e confere se a tela inicial aparece. Uso: node scripts/testar-windows.mjs [instalador.exe | Vigesima.exe] [atualizar]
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
let visto = '', endereco
for (let i = 0; i < 40 && !visto.includes('Nova campanha'); i++) {
  await new Promise((ok) => setTimeout(ok, 1000))
  try {
    const p = (await (await fetch('http://127.0.0.1:9333/json')).json()).find((x) => x.type === 'page')
    const ws = new WebSocket((endereco = p.webSocketDebuggerUrl))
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
process.exitCode = certo ? 0 : 1

// Com "atualizar", o jogo instalado troca a si mesmo pela versão publicada e precisa voltar a abrir.
if (certo && process.argv[3] === 'atualizar') {
  const publicada = /v([\d.]+)$/.exec((await fetch('https://github.com/TomazVC/jogo-rpg/releases/latest', { redirect: 'manual' })).headers.get('location'))[1]
  const ps = (c) => spawnSync('powershell', ['-NoProfile', '-Command', c], { encoding: 'utf8' }).stdout.trim()
  const estado = () => ps(`(Get-Item '${exe}').VersionInfo.ProductVersion; (Get-Process Vigesima -ErrorAction SilentlyContinue | Sort-Object StartTime | Select-Object -First 1).Id`).split(/\s+/)
  const antes = estado()
  const ws = new WebSocket(endereco)
  await new Promise((ok) => { ws.onopen = ok })
  ws.onmessage = (m) => { const e = JSON.parse(m.data).result?.exceptionDetails; if (e) console.log(e.exception?.description) }
  ws.send(JSON.stringify({ id: 2, method: 'Runtime.evaluate', params: { expression: 'vigesima.atualizar(() => {})', awaitPromise: true } }))
  let depois = []
  for (let i = 0; i < 60; i++) {
    await new Promise((ok) => setTimeout(ok, 3000))
    depois = estado()
    if (depois[0]?.startsWith(publicada) && depois[1] && depois[1] !== antes[1]) break
  }
  const trocou = depois[0]?.startsWith(publicada) && !!depois[1] && depois[1] !== antes[1]
  console.log(`::${trocou ? 'notice' : 'error'}::Windows: atualização de ${antes.join(' processo ')} para ${depois.join(' processo ')}, publicada ${publicada}`)
  process.exitCode = trocou ? 0 : 1
  ps('Stop-Process -Name Vigesima -Force')
} else app.kill()
