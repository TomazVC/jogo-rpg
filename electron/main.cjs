const { app, BrowserWindow, Menu, ipcMain, net, protocol, safeStorage, shell } = require('electron')
const { spawn } = require('node:child_process')
const fs = require('node:fs/promises')
const http = require('node:http')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const PAGINA = path.join(__dirname, '..', 'dist')
const ORIGEM = 'app://vigesima'
const LOGIN = 'https://auth.openai.com'
const API = 'https://api.openai.com/v1/'
const VERSOES = 'https://github.com/TomazVC/jogo-rpg/releases'
let janela = null

// Uma origem própria e estável: é nela que as campanhas ficam guardadas.
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }])

/* Cofre: cada valor é cifrado com a conta do Windows. */
const arquivo = () => path.join(app.getPath('userData'), 'cofre.json')
const lerCofre = async () => { try { return JSON.parse(await fs.readFile(arquivo(), 'utf8')) } catch { return {} } }
let fila = Promise.resolve()
const ler = async (nome) => {
  await fila
  const v = (await lerCofre())[nome]
  try { return v ? safeStorage.decryptString(Buffer.from(v, 'base64')) : null } catch { return null }
}
const gravar = (nome, valor) => {
  const tarefa = fila.then(async () => {
    const tudo = await lerCofre()
    if (valor === null) delete tudo[nome]
    else tudo[nome] = safeStorage.encryptString(String(valor)).toString('base64')
    await fs.writeFile(`${arquivo()}.novo`, JSON.stringify(tudo), { mode: 0o600 })
    await fs.rename(`${arquivo()}.novo`, arquivo())
  })
  fila = tarefa.catch(() => {})
  return tarefa
}

/* Login: escuta só em 127.0.0.1 e só enquanto o login está aberto. */
let escuta = null
const cancelar = () => { escuta?.fim(new Error('Login cancelado.')) }
const RESPOSTA = '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Vigésima</title><body style="margin:0;min-height:100vh;display:grid;place-content:center;text-align:center;background:#0f1c26;color:#f3e9d8;font:20px sans-serif"><h1>Pronto</h1><p>Pode fechar esta aba e voltar ao jogo.</p></body></html>'
async function escutar() {
  cancelar()
  let resolver, rejeitar
  const volta = new Promise((ok, erro) => { resolver = ok; rejeitar = erro })
  volta.catch(() => {})
  const servidor = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1')
    if (req.method !== 'GET' || u.pathname !== '/auth/callback') { res.writeHead(404).end(); return }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', Connection: 'close' }).end(RESPOSTA, () => atual.fim(null, u.search.slice(1)))
  })
  const prazo = setTimeout(() => atual.fim(new Error('O login demorou demais. Tente de novo.')), 10 * 60_000)
  const atual = {
    volta,
    fim(erro, consulta) {
      clearTimeout(prazo)
      servidor.close()
      if (escuta === atual) escuta = null
      if (erro) rejeitar(erro)
      else { resolver(consulta); if (janela?.isMinimized()) janela.restore(); janela?.focus() }
    },
  }
  const abrir = (porta) => new Promise((ok, erro) => {
    servidor.once('error', erro)
    servidor.listen(porta, '127.0.0.1', () => { servidor.off('error', erro); ok(servidor.address().port) })
  })
  const porta = await abrir(1455).catch(() => abrir(0))
  escuta = atual
  return porta
}
async function entrar(url) {
  if (!escuta || !url.startsWith(`${LOGIN}/`)) throw new Error('Login inválido.')
  const { volta } = escuta
  await shell.openExternal(url)
  return volta
}
async function pedir(url, corpo) {
  if (!url.startsWith(`${LOGIN}/`)) throw new Error('Endereço não permitido.')
  try {
    const r = await net.fetch(url, {
      ...(corpo && { method: 'POST', body: corpo, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }),
      credentials: 'omit', signal: AbortSignal.timeout(30_000),
    })
    return { status: r.status, texto: await r.text() }
  } catch { throw new Error('Sem conexão com a OpenAI. Confira sua internet e tente de novo.') }
}

/* API da OpenAI: devolve as partes da resposta assim que chegam. */
async function buscar(id, { url, metodo, cabecalhos, corpo }) {
  if (!url.startsWith(API)) throw new Error('Endereço não permitido.')
  const pagina = this.sender
  const mandar = (parte) => { if (!pagina.isDestroyed()) pagina.send('parte', id, parte) }
  try {
    const r = await net.fetch(url, { method: metodo, headers: cabecalhos, body: corpo, credentials: 'omit', signal: AbortSignal.timeout(5 * 60_000) })
    mandar({ status: r.status, tipo: r.headers.get('content-type') ?? '' })
    const letras = new TextDecoder()
    if (r.body) for await (const b of r.body) mandar({ texto: letras.decode(b, { stream: true }) })
    mandar({ texto: letras.decode(), fim: true })
  } catch { mandar({ erro: 'Sem conexão com a OpenAI.' }) }
}

/* Atualização: a versão mais nova é a que o GitHub marca como atual. O endereço é fixo e a página não escolhe nada. */
const versoes = () => new Promise((ok, erro) => {
  const req = net.request({ method: 'HEAD', url: `${VERSOES}/latest`, redirect: 'manual', credentials: 'omit' })
  const prazo = setTimeout(() => req.abort(), 20_000)
  const falhar = () => { clearTimeout(prazo); erro(new Error('Não consegui procurar atualizações. Confira sua internet.')) }
  req.on('redirect', (_status, _metodo, url) => {
    const v = /\/tag\/v(\d+\.\d+\.\d+)$/.exec(url)?.[1]
    if (!v) return falhar()
    clearTimeout(prazo)
    ok({ atual: app.getVersion(), publicada: v })
    req.abort()
  })
  req.on('response', falhar); req.on('error', falhar); req.on('abort', falhar)
  req.end()
})
let atualizando = false
const baixado = () => path.join(app.getPath('temp'), 'Vigesima-atualizacao.exe')
async function atualizar(id) {
  if (atualizando) throw new Error('A atualização já está em andamento.')
  atualizando = true
  const pagina = this.sender
  try {
    const { publicada } = await versoes()
    const r = await net.fetch(`${VERSOES}/download/v${publicada}/Vigesima-Windows.exe`, { credentials: 'omit', signal: AbortSignal.timeout(30 * 60_000) })
    const total = Number(r.headers.get('content-length'))
    if (!r.ok || !total) throw new Error('arquivo')
    const destino = baixado()
    const saida = await fs.open(destino, 'w')
    let lido = 0, avisado = -1
    try {
      for await (const b of r.body) {
        await saida.write(b)
        lido += b.length
        const parte = Math.floor((lido / total) * 100)
        if (parte > avisado && !pagina.isDestroyed()) pagina.send('parte', id, { texto: String((avisado = parte)) })
      }
    } finally { await saida.close() }
    if (lido !== total) throw new Error('incompleto')
    // O instalador fecha o jogo, troca os arquivos sem perguntar e abre a versão nova.
    const instalador = spawn(destino, ['--updated', '/S', '--force-run'], { detached: true, stdio: 'ignore' })
    await new Promise((ok, erro) => { instalador.once('spawn', ok); instalador.once('error', erro) })
    instalador.unref()
    setTimeout(() => app.quit(), 500)
  } catch {
    atualizando = false
    throw new Error('Não consegui baixar a atualização. Confira sua internet e tente de novo.')
  }
}

/* Cópias automáticas: um arquivo por campanha, sempre com a última jogada. */
const pastaCopias = () => path.join(app.getPath('documents'), 'Vigesima')
let copias = Promise.resolve()
const guardarCopia = (nome, texto) => {
  if (!/^[a-z0-9-]{1,90}\.json$/.test(nome)) throw new Error('Nome inválido.')
  const tarefa = copias.then(async () => {
    const destino = path.join(pastaCopias(), nome)
    if (texto === null) return fs.rm(destino, { force: true })
    await fs.mkdir(pastaCopias(), { recursive: true })
    await fs.writeFile(`${destino}.novo`, String(texto))
    await fs.rename(`${destino}.novo`, destino)
  })
  copias = tarefa.catch(() => {})
  return tarefa
}
const abrirCopias = async () => { await fs.mkdir(pastaCopias(), { recursive: true }); await shell.openPath(pastaCopias()) }

for (const [canal, f] of Object.entries({ guardarCopia, abrirCopias, ler, gravar, escutar, entrar, cancelar, pedir, buscar, versoes, atualizar })) {
  ipcMain.handle(canal, async (evento, ...args) => {
    if (!evento.senderFrame?.url.startsWith(`${ORIGEM}/`)) return { erro: 'Origem não permitida.' }
    try { return { valor: await f.apply(evento, args) } } catch (e) { return { erro: e.message } }
  })
}

const abrirFora = (url) => { if (url.startsWith('https://')) void shell.openExternal(url) }
function abrirJanela() {
  janela = new BrowserWindow({
    width: 1100, height: 820, minWidth: 360, minHeight: 560, backgroundColor: '#0f1c26', title: 'Vigésima',
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false },
  })
  janela.webContents.setWindowOpenHandler(({ url }) => { abrirFora(url); return { action: 'deny' } })
  janela.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(`${ORIGEM}/`)) { e.preventDefault(); abrirFora(url) } })
  janela.on('closed', () => { cancelar(); janela = null })
  void janela.loadURL(`${ORIGEM}/index.html`)
}

if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => { if (janela?.isMinimized()) janela.restore(); janela?.focus() })
  app.on('window-all-closed', () => app.quit())
  void app.whenReady().then(() => {
    Menu.setApplicationMenu(null)
    void fs.rm(baixado(), { force: true }).catch(() => {})
    protocol.handle('app', (req) => {
      const u = new URL(req.url)
      const alvo = path.normalize(path.join(PAGINA, decodeURIComponent(u.pathname)))
      if (u.host !== 'vigesima' || !alvo.startsWith(PAGINA + path.sep)) return new Response(null, { status: 404 })
      return net.fetch(pathToFileURL(alvo).toString())
    })
    abrirJanela()
  })
}
