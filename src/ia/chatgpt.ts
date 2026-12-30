/**
 * Entrar com o ChatGPT e usar o plano da pessoa, para aplicativos abertos que rodam no aparelho.
 * Guia oficial: https://developers.openai.com/siwc/token-sharing-open-source
 */
import { createLocalJWKSet, jwtVerify } from 'jose'
import { type Ponte, buscarPeloApp } from '../app/ponte'
import { type Conta, ErroIA, type Modelo } from './conexao'

const EMISSOR = 'https://auth.openai.com'
const AUTORIZAR = `${EMISSOR}/api/accounts/authorize`
const TOKEN = `${EMISSOR}/api/accounts/oauth/token`
const REVOGAR = `${EMISSOR}/api/accounts/oauth/revoke`
const CHAVES = `${EMISSOR}/.well-known/jwks.json`
const RECURSO = 'https://api.openai.com/v1'
const PLANO = 'chatgpt.tokens.use.direct'
const ESCOPO = `openid profile email offline_access resource.invoke ${PLANO}`
export const USO_DO_PLANO = 'https://chatgpt.com/settings/usage'

/** Fica depois de sair, para a próxima entrada na mesma conta não criar outro registro. */
interface Registro { cliente: string; sub: string; email: string }
interface Sessao { cliente: string; idToken: string; acesso: string; renovacao: string; venceEm: number }

const base64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const aleatorio = () => base64url(crypto.getRandomValues(new Uint8Array(32)))
const formulario = (o: Record<string, string>) => new URLSearchParams(o).toString()
const lerJSON = (t: string): Record<string, unknown> => { try { return JSON.parse(t) ?? {} } catch { return {} } }
async function guardado<T>(p: Ponte, nome: string): Promise<T | null> {
  try { return JSON.parse((await p.ler(nome)) ?? 'null') } catch { return null }
}
export const contaAnterior = async (p: Ponte) => (await guardado<Registro>(p, 'chatgpt.registro'))?.email ?? null

const codigoDe = (r: Record<string, unknown>) => {
  const e = r.error as { code?: string } | string | undefined
  return (typeof e === 'string' ? e : e?.code) ?? ''
}

function lerTokens(texto: string, cliente: string, anterior?: Sessao): Sessao {
  const r = lerJSON(texto)
  const acesso = r.access_token, renovacao = r.refresh_token ?? anterior?.renovacao, idToken = r.id_token ?? anterior?.idToken
  if (typeof acesso !== 'string' || typeof renovacao !== 'string' || typeof idToken !== 'string') throw new ErroIA('A OpenAI não devolveu a autorização completa. Tente entrar de novo.')
  return { cliente, acesso, renovacao, idToken, venceEm: Date.now() + (typeof r.expires_in === 'number' ? r.expires_in : 3600) * 1000 }
}

/** Usado só enquanto a lista da conta não chega. É o modelo que o guia da OpenAI cita. */
const RESERVA: Modelo[] = [{ id: 'gpt-6.2-sol', nome: 'GPT-6.2 Sol', nota: '' }]

export async function listarModelos(p: Ponte, acesso: string): Promise<Modelo[]> {
  const r = await buscarPeloApp(p)(`${RECURSO}/models`, { headers: { Authorization: `Bearer ${acesso}` } })
  const corpo = lerJSON(await r.text())
  if (!r.ok) {
    const doPlano = erroDoPlano(r.status, codigoDe(corpo), typeof corpo.detail === 'string' ? corpo.detail : undefined)
    if (doPlano) throw doPlano
    return RESERVA
  }
  const modelos = (Array.isArray(corpo.models) ? corpo.models : []) as { slug?: string; display_name?: string; visibility?: string }[]
  const visiveis = modelos.filter((m) => m.visibility === 'list' && m.slug).map((m) => ({ id: m.slug!, nome: m.display_name || m.slug!, nota: '' }))
  return visiveis.length ? visiveis : RESERVA
}

export async function entrarChatGPT(p: Ponte, outraConta = false): Promise<Conta> {
  let host = await p.ler('chatgpt.host')
  if (!host) await p.gravar('chatgpt.host', (host = `urn:uuid:${crypto.randomUUID()}`))
  const registro = outraConta ? null : await guardado<Registro>(p, 'chatgpt.registro')
  const estado = aleatorio(), nonce = aleatorio(), verificador = aleatorio()
  const desafio = base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verificador))))
  const volta = `http://127.0.0.1:${await p.escutar()}/auth/callback`

  const consulta = new URLSearchParams(await p.entrar(`${AUTORIZAR}?${formulario({
    client_id: registro?.cliente ?? 'dynamic_agent_client',
    ...(registro ? { login_hint: registro.email } : { agent_name_hint: 'Vigésima' }),
    ext_agent_host_id: host, response_type: 'code', redirect_uri: volta, scope: ESCOPO, resource: RECURSO,
    state: estado, nonce, code_challenge_method: 'S256', code_challenge: desafio,
  })}`))
  if (consulta.get('state') !== estado || (consulta.get('iss') ?? EMISSOR) !== EMISSOR) throw new ErroIA('A resposta do login não confere com este pedido. Tente entrar de novo.')
  if (consulta.get('error') === 'access_denied') throw new ErroIA('Você não autorizou o uso da conta. Nada foi conectado.')
  const codigo = consulta.get('code'), devolvido = consulta.get('client_id')
  const cliente = registro?.cliente ?? devolvido
  if (consulta.get('error') || !codigo || !cliente || cliente === 'dynamic_agent_client' || (registro && devolvido && devolvido !== cliente)) {
    throw new ErroIA(registro ? 'A OpenAI não concluiu o login desta conta. Tente "Usar outra conta".' : 'A OpenAI não concluiu o login. Tente de novo.')
  }

  const r = await p.pedir(TOKEN, formulario({ grant_type: 'authorization_code', client_id: cliente, code: codigo, code_verifier: verificador, redirect_uri: volta, resource: RECURSO }))
  if (r.status !== 200) throw new ErroIA(`A OpenAI recusou a autorização. Tente entrar de novo. ${detalhe(r.status, codigoDe(lerJSON(r.texto)))}`)
  const sessao = lerTokens(r.texto, cliente)

  const chaves = await p.pedir(CHAVES)
  let quem
  try {
    quem = (await jwtVerify(sessao.idToken, createLocalJWKSet(JSON.parse(chaves.texto)), { issuer: EMISSOR, audience: cliente, algorithms: ['RS256'], clockTolerance: 300 })).payload
  } catch { throw new ErroIA('Não consegui confirmar a identidade da conta. Confira a data e a hora do aparelho e tente de novo.') }
  if (quem.nonce !== nonce || !quem.sub) throw new ErroIA('A resposta do login não confere com este pedido. Tente entrar de novo.')
  if (registro && registro.sub !== quem.sub) throw new ErroIA('Você entrou com uma conta diferente da anterior. Toque em "Usar outra conta".')
  const email = typeof quem.email === 'string' ? quem.email : 'Conta do ChatGPT'
  await p.gravar('chatgpt.registro', JSON.stringify({ cliente, sub: quem.sub, email } satisfies Registro))

  if (!String(lerJSON(r.texto).scope ?? '').split(' ').includes(PLANO)) throw new ErroIA('A conta entrou, mas sem permissão para usar o plano. Tente de novo e autorize o uso do plano do ChatGPT.')
  // A conta é guardada antes de qualquer outra chamada: uma falha na lista de modelos não desfaz o login.
  await p.gravar('chatgpt.sessao', JSON.stringify(sessao))
  const modelos = await listarModelos(p, sessao.acesso).catch((e) => { if (e instanceof ErroIA) throw e; return RESERVA })
  return { email, modelos }
}

let renovando: Promise<string> | null = null

/** Devolve um token válido. As renovações são feitas uma por vez, porque cada uma invalida a anterior. */
export async function acessoChatGPT(p: Ponte, recusado?: string): Promise<string> {
  if (renovando) return renovando
  const s = await guardado<Sessao>(p, 'chatgpt.sessao')
  if (!s) throw new ErroIA('Sua sessão do ChatGPT terminou. Entre de novo em Configurações.')
  if (s.acesso !== recusado && s.venceEm - Date.now() > 60_000) return s.acesso
  return (renovando ??= renovar(p, s).finally(() => { renovando = null }))
}

const MORTAS = ['invalid_grant', 'invalid_refresh_token', 'token_expired', 'refresh_token_expired', 'refresh_token_invalidated', 'refresh_token_reused']
async function renovar(p: Ponte, s: Sessao): Promise<string> {
  const r = await p.pedir(TOKEN, formulario({ grant_type: 'refresh_token', client_id: s.cliente, refresh_token: s.renovacao, resource: RECURSO }))
  if (r.status !== 200) {
    if (!MORTAS.includes(codigoDe(lerJSON(r.texto)))) throw new ErroIA('Não consegui renovar o acesso ao ChatGPT. Sua jogada está salva, tente de novo em instantes.')
    await p.gravar('chatgpt.sessao', null)
    throw new ErroIA('Sua sessão do ChatGPT terminou. Entre de novo em Configurações.')
  }
  const nova = lerTokens(r.texto, s.cliente, s)
  await p.gravar('chatgpt.sessao', JSON.stringify(nova))
  return nova.acesso
}

/** Encerra a sessão. Devolve falso se a OpenAI não confirmou o encerramento do lado dela. */
export async function sairChatGPT(p: Ponte): Promise<boolean> {
  const s = await guardado<Sessao>(p, 'chatgpt.sessao')
  let confirmado = !s
  for (let i = 0; s && !confirmado && i < 2; i++) {
    confirmado = await p.pedir(REVOGAR, formulario({ token: s.renovacao, token_type_hint: 'refresh_token', client_id: s.cliente })).then((r) => r.status === 200, () => false)
  }
  await p.gravar('chatgpt.sessao', null)
  return confirmado
}

/** Aparece no fim da mensagem, para dar para saber o que a OpenAI respondeu. */
const detalhe = (status?: number, codigo?: string | null, texto?: string) => `(resposta: ${[status, codigo, texto?.slice(0, 120)].filter(Boolean).join(', ')})`

/** Erros próprios do uso do plano. Nunca troca para outra forma de cobrança. */
export function erroDoPlano(status: number | undefined, codigo: string | null | undefined, texto?: string): ErroIA | null {
  switch (codigo) {
    case 'subscription_sharing_usage_limit_exceeded': return new ErroIA('Você chegou ao limite do seu plano do ChatGPT. Sua jogada está salva. Veja quando ele volta em chatgpt.com/settings/usage.')
    case 'subscription_sharing_user_not_eligible': return new ErroIA('Sua conta do ChatGPT não pode usar o plano em aplicativos. É preciso ter Plus ou Pro.')
    case 'subscription_sharing_usage_unavailable':
    case 'subscription_sharing_user_unavailable': return new ErroIA('O uso do plano do ChatGPT está fora do ar. Sua jogada está salva, tente de novo em instantes.')
    case 'subscription_sharing_invalid_user': return new ErroIA('A OpenAI pediu um novo login. Entre de novo em Configurações.')
  }
  if (status === 401) return new ErroIA(`A OpenAI pediu um novo login. Entre de novo em Configurações. ${detalhe(status, codigo, texto)}`)
  if (status === 403) return new ErroIA(`A OpenAI não liberou o plano para este uso. Confira a permissão do jogo nas configurações do ChatGPT. ${detalhe(status, codigo, texto)}`)
  return null
}
