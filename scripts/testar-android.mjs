// Joga no emulador já ligado. Uso: node scripts/testar-android.mjs assinado.apk [depuracao.apk]
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'

const [apk, depuracao] = process.argv.slice(2)
const APP = 'io.github.tomazvc.vigesima'
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 5e7, timeout: 120_000 })
const sh = (c) => adb('shell', c)
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms))
mkdirSync('telas', { recursive: true })
let n = 0
const foto = (nome) => writeFileSync(`telas/${++n}-${nome}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 5e7 }))
const tela = () => { try { sh('uiautomator dump /sdcard/t.xml >/dev/null 2>&1'); return sh('cat /sdcard/t.xml') } catch { return '' } }
const achar = (xml, texto) => [...xml.matchAll(/<node [^>]*>/g)].map((m) => m[0]).filter((x) => new RegExp(`(?:text|content-desc)="[^"]*${texto}`).test(x)).at(-1)
async function ate(texto, prazo = 60_000) {
  const fim = Date.now() + prazo
  for (let xml = ''; ; ) {
    xml = tela()
    const no = achar(xml, texto)
    if (no) return no
    if (Date.now() > fim) { foto('falha'); throw new Error(`Não apareceu: ${texto}. Na tela: ${[...xml.matchAll(/text="([^"]+)"/g)].map((m) => m[1]).join(' | ').slice(0, 600)}`) }
    await espera(700)
  }
}
async function tocar(texto) {
  let no = await ate(texto)
  await espera(400)
  no = achar(tela(), texto) ?? no
  const [, x1, y1, x2, y2] = no.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/).map(Number)
  sh(`input tap ${(x1 + x2) >> 1} ${(y1 + y2) >> 1}`)
}
const feito = []
const ok = (t) => { feito.push(t); console.log('ok', t) }

try {
  sh('settings put global window_animation_scale 0; settings put global transition_animation_scale 0')
  sh(`echo 'chrome --disable-fre --no-default-browser-check --no-first-run' > /data/local/tmp/chrome-command-line; am set-debug-app --persistent com.android.chrome; pm grant com.android.chrome android.permission.POST_NOTIFICATIONS`)
  adb('install', '-r', apk)
  sh(`am start -W -n ${APP}/.MainActivity`)
  await ate('Nova campanha'); await espera(1500); foto('inicio'); ok('abre')
  await tocar('Nova campanha'); await ate('Continuar'); await espera(800); foto('criacao')
  sh('input keyevent BACK'); await ate('Nova campanha'); ok('voltar do Android')
  await tocar('Conectar minha IA'); await tocar('OpenAI'); await ate('Continuar com o ChatGPT'); await espera(500); foto('configuracoes')
  await tocar('Continuar com o ChatGPT'); await espera(12_000); foto('login')
  if (!/com\.android\.chrome/.test(sh('dumpsys activity activities | grep -i resumed'))) throw new Error('O navegador não abriu')
  ok('abre o login no navegador')
  // A aba do login segue para o endereço de volta, como faz a OpenAI.
  adb('forward', 'tcp:9223', 'localabstract:chrome_devtools_remote')
  const aba = (await (await fetch('http://127.0.0.1:9223/json')).json()).find((x) => x.url.includes('auth.openai.com'))
  const nav = new WebSocket(aba.webSocketDebuggerUrl)
  await new Promise((r) => { nav.onopen = r })
  nav.send(JSON.stringify({ id: 1, method: 'Page.navigate', params: { url: 'http://127.0.0.1:1455/auth/callback?state=falso&code=x' } }))
  await ate('não confere', 20_000); foto('volta'); nav.close(); ok('volta sozinho ao jogo e recusa resposta falsa')

  // Se o login terminar em outra janela do navegador, a página oferece o caminho de volta.
  await tocar('Continuar com o ChatGPT'); await espera(5000)
  sh(`am start -a android.intent.action.VIEW -p com.android.chrome -d 'http://127.0.0.1:1455/auth/callback?state=falso&code=x'`)
  await espera(3000)
  if (achar(tela(), 'No thanks')) await tocar('No thanks') // boas-vindas do Chrome recém-instalado
  await ate('Pronto'); foto('pronto'); await tocar('Voltar ao jogo')
  await ate('não confere', 20_000); ok('botão Voltar ao jogo')

  if (depuracao) {
    adb('uninstall', APP); adb('install', depuracao); sh(`am start -W -n ${APP}/.MainActivity`); await ate('Nova campanha')
    adb('forward', 'tcp:9222', `localabstract:webview_devtools_remote_${sh(`pidof ${APP}`).trim()}`)
    const [pagina] = await (await fetch('http://127.0.0.1:9222/json')).json()
    const ws = new WebSocket(pagina.webSocketDebuggerUrl)
    await new Promise((r, e) => { ws.onopen = r; ws.onerror = () => e(new Error('Sem depuração')) })
    const avaliar = (expression) => new Promise((r) => {
      ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) r(d.result.exceptionDetails?.exception?.description ?? d.result.result.value) }
      ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }))
    })
    const r = await avaliar(`(async () => {
      const v = (m, o = {}) => Capacitor.nativePromise('Vigesima', m, o), T = 'https://auth.openai.com/'
      await v('gravar', { nome: 't', valor: 'ação' }); const lido = (await v('ler', { nome: 't' })).valor
      await v('gravar', { nome: 't', valor: null }); const apagado = (await v('ler', { nome: 't' })).valor ?? null
      const chaves = await v('pedir', { url: T + '.well-known/jwks.json' })
      const token = await v('pedir', { url: T + 'api/accounts/oauth/token', corpo: 'grant_type=refresh_token&client_id=x&refresh_token=x' })
      const fora = await v('pedir', { url: 'https://example.com/' }).then(() => 'aceitou', () => 'recusou')
      const api = await fetch('https://api.openai.com/v1/models', { headers: { Authorization: 'Bearer x' } }).then((r) => r.status, String)
      const daConta = await new Promise(async (fim) => {
        let status, texto = ''
        await Capacitor.Plugins.Vigesima.addListener('parte', (p) => { if (p.id !== 'teste') return; status ??= p.status; texto += p.texto ?? ''; if (p.fim || p.erro) fim(p.erro ?? status + (JSON.parse(texto).error ? ' lido' : '')) })
        // Formato de token de conta: a página não consegue ler esta resposta, o aplicativo precisa conseguir.
        const token = 'Bearer eyJhbGciOiJSUzI1NiJ9.eyJzY29wZSI6ImNoYXRncHQudG9rZW5zLnVzZS5kaXJlY3QifQ.eA'
        v('buscar', { id: 'teste', url: 'https://api.openai.com/v1/responses', metodo: 'POST', cabecalhos: { authorization: token, 'content-type': 'application/json' }, corpo: '{}' })
      })
      return JSON.stringify({ daConta, lido, apagado, chaves: chaves.status, token: token.status, fora, api })
    })()`)
    console.log(r)
    if (r !== '{"daConta":"401 lido","lido":"ação","apagado":null,"chaves":200,"token":400,"fora":"recusou","api":401}') throw new Error(`Ponte: ${r}`)
    ok('cofre e rede')
    const chamar = (metodo, dados) => avaliar(`Promise.race([Capacitor.nativePromise('Vigesima', '${metodo}', ${JSON.stringify(dados)}).then(() => 'feito', (e) => e.message), new Promise((r) => setTimeout(r, 45000, 'sem resposta'))])`)
    for (const texto of ['{"jogada":"primeira, mais comprida"}', '{"jogada":2}']) {
      const c = await chamar('guardarCopia', { nome: 'teste-1.json', texto })
      const lido = c === 'feito' ? sh('cat /sdcard/Documents/Vigesima/teste-1.json').trim() : c
      if (lido !== texto) throw new Error(`Cópia: ${lido}`)
    }
    await chamar('guardarCopia', { nome: 'teste-1.json', texto: null })
    if (/teste-1/.test(sh('ls /sdcard/Documents/Vigesima'))) throw new Error('A cópia não foi apagada')
    if (await chamar('guardarCopia', { nome: '../fora.json', texto: 'x' }) !== 'Nome inválido.') throw new Error('A cópia aceitou um nome de fora da pasta')
    ok('cópia automática')
    const voz = await chamar('falar', { texto: 'A porta range.', ritmo: 1 })
    if (voz !== 'feito' && !/voz/.test(voz)) throw new Error(`Voz: ${voz}`)
    ok(`voz (${voz === 'feito' ? 'leu' : 'avisou que falta a voz'})`)
    const enviou = await chamar('compartilhar', { nome: 'teste.json', texto: '{}' })
    await espera(3000); foto('enviar')
    if (enviou !== 'feito' || !/chooser|resolver/i.test(sh('dumpsys activity activities | grep -i resumed'))) throw new Error(`Enviar: ${enviou}`)
    sh('input keyevent BACK'); await espera(1000); ok('enviar para outro aparelho')
    sh(`appops set ${APP} REQUEST_INSTALL_PACKAGES allow`)
    const versoes = await avaliar(`Capacitor.nativePromise('Vigesima', 'versoes', {}).then(JSON.stringify)`)
    if (!/"publicada":"\d+\.\d+\.\d+"/.test(versoes)) throw new Error(`Versões: ${versoes}`)
    const baixou = await avaliar(`Capacitor.nativePromise('Vigesima', 'atualizar', { id: 'v' }).then(() => 'baixou', (e) => e.message)`)
    ws.close()
    if (baixou !== 'baixou') throw new Error(baixou)
    await espera(3000); foto('atualizar')
    if (!/packageinstaller/i.test(sh('dumpsys activity activities | grep -i resumed'))) throw new Error('O instalador do Android não abriu')
    ok('baixa a versão nova e abre o instalador')
  }
  writeFileSync('telas/resultado.txt', feito.join('\n'))
  console.log(`::notice::Android: ${feito.join('; ')}`)
} catch (e) {
  writeFileSync('telas/resultado.txt', `${feito.join('\n')}\nFALHA ${e.message}`)
  console.log(`::error::Android: ${String(e.message).replace(/\n/g, ' ')} (antes: ${feito.join('; ')})`)
  process.exitCode = 1
}
