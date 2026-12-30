import { SignJWT, exportJWK, generateKeyPair } from 'jose'
import { describe, expect, it } from 'vitest'
import { type Parte, type Ponte, buscarPeloApp } from '../app/ponte'
import { acessoChatGPT, contaAnterior, entrarChatGPT, sairChatGPT } from './chatgpt'

const PLANO = 'openid profile email offline_access resource.invoke chatgpt.tokens.use.direct'
const { publicKey, privateKey } = await generateKeyPair('RS256')
const jwks = JSON.stringify({ keys: [{ ...(await exportJWK(publicKey)), kid: 'k', alg: 'RS256', use: 'sig' }] })

const MODELOS = JSON.stringify({ models: [{ slug: 'm1', display_name: 'Modelo 1', visibility: 'list' }, { slug: 'x', visibility: 'hide' }] })

/** Imita o aparelho e o serviço de login da OpenAI, com assinatura de verdade. */
function falsa(x: { sub?: string; escopo?: string; nonce?: string; volta?: (q: URLSearchParams) => void; publico?: string; renovar?: () => { status: number; texto: string }; api?: Parte[] } = {}) {
  const cofre = new Map<string, string>()
  const pedidos: URLSearchParams[] = []
  const api: { url: string; cabecalhos: Record<string, string> }[] = []
  let ultimo = new URLSearchParams()
  let n = 0
  const p: Ponte = {
    tipo: 'windows',
    ler: async (k) => cofre.get(k) ?? null,
    gravar: async (k, v) => { if (v === null) cofre.delete(k); else cofre.set(k, v) },
    escutar: async () => 1455,
    entrar: async (url) => {
      ultimo = new URL(url).searchParams
      const q = new URLSearchParams({ code: 'codigo', state: ultimo.get('state')!, client_id: 'oaiapp_1' })
      x.volta?.(q)
      return q.toString()
    },
    cancelar: async () => {},
    versoes: async () => ({ atual: '1.0.0', publicada: '1.0.0' }),
    atualizar: async () => {},
    buscar: async (o, ouvir) => { api.push(o); for (const parte of x.api ?? [{ status: 200, tipo: 'application/json' }, { texto: MODELOS }, { fim: true }]) ouvir(parte) },
    pedir: async (url, corpo) => {
      if (url.endsWith('jwks.json')) return { status: 200, texto: jwks }
      const f = new URLSearchParams(corpo)
      pedidos.push(f)
      if (url.endsWith('/revoke')) return { status: 200, texto: '' }
      if (f.get('grant_type') === 'refresh_token') { await new Promise((ok) => setTimeout(ok, 5)); return x.renovar?.() ?? { status: 200, texto: JSON.stringify({ access_token: `novo${++n}`, refresh_token: `r${n}`, expires_in: 3600 }) } }
      const id_token = await new SignJWT({ nonce: x.nonce ?? ultimo.get('nonce')!, email: 'nara@exemplo.com' }).setProtectedHeader({ alg: 'RS256', kid: 'k' })
        .setIssuer('https://auth.openai.com').setAudience(x.publico ?? 'oaiapp_1').setSubject(x.sub ?? 'pessoa').setExpirationTime('1h').sign(privateKey)
      return { status: 200, texto: JSON.stringify({ access_token: 'acesso', refresh_token: 'r0', id_token, expires_in: 3600, scope: x.escopo ?? PLANO }) }
    },
  }
  return { p, cofre, pedidos, api, ultimo: () => ultimo }
}


describe('entrar com o ChatGPT', () => {
  it('registra, confere a identidade e guarda a sessão', async () => {
    const f = falsa()
    expect(await entrarChatGPT(f.p)).toEqual({ email: 'nara@exemplo.com', modelos: [{ id: 'm1', nome: 'Modelo 1', nota: '' }] })
    const q = f.ultimo()
    expect(q.get('client_id')).toBe('dynamic_agent_client')
    expect(q.get('redirect_uri')).toBe('http://127.0.0.1:1455/auth/callback')
    expect(q.get('ext_agent_host_id')).toMatch(/^urn:uuid:/)
    const troca = f.pedidos[0]
    const desafio = Buffer.from(await crypto.subtle.digest('SHA-256', Buffer.from(troca.get('code_verifier')!))).toString('base64url')
    expect(desafio).toBe(q.get('code_challenge'))
    expect(troca.get('client_id')).toBe('oaiapp_1')
    expect(await acessoChatGPT(f.p)).toBe('acesso')
    // A lista de modelos sai pelo aplicativo: pela página, a OpenAI não deixa ler a resposta.
    expect(f.api[0]).toMatchObject({ url: 'https://api.openai.com/v1/models', cabecalhos: { authorization: 'Bearer acesso' } })
  })
  it.each([
    ['sem rede', [{ erro: 'Sem conexão' }]],
    ['serviço fora do ar', [{ status: 503, tipo: 'text/plain' }, { texto: 'x' }, { fim: true }]],
    ['lista vazia', [{ status: 200, tipo: '' }, { texto: '{"models":[]}' }, { fim: true }]],
  ])('conclui o login mesmo sem a lista de modelos: %s', async (_, api) => {
    const f = falsa({ api })
    expect((await entrarChatGPT(f.p)).modelos).toHaveLength(1)
    expect(f.cofre.has('chatgpt.sessao')).toBe(true)
  })
  it('mostra o que a OpenAI respondeu quando ela não libera o plano', async () => {
    const f = falsa({ api: [{ status: 403, tipo: 'application/json' }, { texto: '{"detail":"região não atendida"}' }, { fim: true }] })
    await expect(entrarChatGPT(f.p)).rejects.toThrow('403, região não atendida')
  })
  it('reaproveita o registro ao voltar e depois de sair', async () => {
    const f = falsa()
    await entrarChatGPT(f.p)
    expect(await sairChatGPT(f.p)).toBe(true)
    await expect(acessoChatGPT(f.p)).rejects.toThrow('terminou')
    expect(await contaAnterior(f.p)).toBe('nara@exemplo.com')
    await entrarChatGPT(f.p)
    expect(f.ultimo().get('client_id')).toBe('oaiapp_1')
    expect(f.ultimo().has('agent_name_hint')).toBe(false)
    await entrarChatGPT(f.p, true)
    expect(f.ultimo().get('client_id')).toBe('dynamic_agent_client')
  })
  it.each([
    ['estado trocado', { volta: (q: URLSearchParams) => q.set('state', 'outro') }, 'não confere'],
    ['emissor trocado', { volta: (q: URLSearchParams) => q.set('iss', 'https://exemplo.com') }, 'não confere'],
    ['nonce trocado', { nonce: 'outro' }, 'não confere'],
    ['token de outro aplicativo', { publico: 'oaiapp_2' }, 'identidade'],
    ['acesso negado', { volta: (q: URLSearchParams) => { q.delete('code'); q.set('error', 'access_denied') } }, 'não autorizou'],
    ['sem registro devolvido', { volta: (q: URLSearchParams) => q.delete('client_id') }, 'não concluiu'],
    ['sem permissão do plano', { escopo: 'openid email' }, 'sem permissão'],
  ])('recusa: %s', async (_, x, texto) => {
    const f = falsa(x)
    await expect(entrarChatGPT(f.p)).rejects.toThrow(texto)
    expect(f.cofre.has('chatgpt.sessao')).toBe(false)
  })
  it('renova uma vez só, mesmo com pedidos ao mesmo tempo', async () => {
    const f = falsa()
    await entrarChatGPT(f.p)
    const r = await Promise.all([acessoChatGPT(f.p, 'acesso'), acessoChatGPT(f.p, 'acesso')])
    expect(r).toEqual(['novo1', 'novo1'])
    expect(await acessoChatGPT(f.p)).toBe('novo1')
    expect(f.pedidos.filter((x) => x.get('grant_type') === 'refresh_token')).toHaveLength(1)
  })
  it('só apaga a sessão quando a renovação é recusada de vez', async () => {
    let resposta = { status: 503, texto: '' }
    const f = falsa({ renovar: () => resposta })
    await entrarChatGPT(f.p)
    await expect(acessoChatGPT(f.p, 'acesso')).rejects.toThrow('tente de novo')
    expect(f.cofre.has('chatgpt.sessao')).toBe(true)
    resposta = { status: 400, texto: '{"error":"invalid_grant"}' }
    await expect(acessoChatGPT(f.p, 'acesso')).rejects.toThrow('terminou')
    expect(f.cofre.has('chatgpt.sessao')).toBe(false)
  })
})

describe('chamada pelo aplicativo', () => {
  it('entrega a resposta em partes e avisa quando a ligação cai no meio', async () => {
    const f = falsa({ api: [{ status: 200, tipo: 'text/event-stream' }, { texto: 'data: ação\n' }, { texto: '\n' }, { fim: true }] })
    const r = await buscarPeloApp(f.p)('https://api.openai.com/v1/responses', { method: 'POST', body: '{}', headers: { Authorization: 'Bearer a', 'X-Outro': '1' } })
    expect(r.headers.get('content-type')).toBe('text/event-stream')
    expect(await r.text()).toBe('data: ação\n\n')
    expect(f.api[0].cabecalhos).toEqual({ authorization: 'Bearer a' })
    const caiu = falsa({ api: [{ status: 200, tipo: '' }, { texto: 'a' }, { erro: 'caiu' }] })
    await expect((await buscarPeloApp(caiu.p)('https://api.openai.com/v1/models')).text()).rejects.toThrow('caiu')
  })
})
