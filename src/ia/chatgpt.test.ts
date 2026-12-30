import { SignJWT, exportJWK, generateKeyPair } from 'jose'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Ponte } from '../app/ponte'
import { acessoChatGPT, contaAnterior, entrarChatGPT, sairChatGPT } from './chatgpt'

const PLANO = 'openid profile email offline_access resource.invoke chatgpt.tokens.use.direct'
const { publicKey, privateKey } = await generateKeyPair('RS256')
const jwks = JSON.stringify({ keys: [{ ...(await exportJWK(publicKey)), kid: 'k', alg: 'RS256', use: 'sig' }] })

/** Imita o aparelho e o serviço de login da OpenAI, com assinatura de verdade. */
function falsa(x: { sub?: string; escopo?: string; nonce?: string; volta?: (q: URLSearchParams) => void; publico?: string; renovar?: () => { status: number; texto: string } } = {}) {
  const cofre = new Map<string, string>()
  const pedidos: URLSearchParams[] = []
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
  return { p, cofre, pedidos, ultimo: () => ultimo }
}

beforeEach(() => vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ models: [{ slug: 'm1', display_name: 'Modelo 1', visibility: 'list' }, { slug: 'x', visibility: 'hide' }] }))))
afterEach(() => vi.unstubAllGlobals())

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
