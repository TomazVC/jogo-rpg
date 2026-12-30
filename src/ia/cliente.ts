import { buscarPeloApp, ponte } from '../app/ponte'
import { acessoChatGPT, erroDoPlano } from './chatgpt'
import { type Conexao, ErroIA, chaveDePintura } from './conexao'

/** No aplicativo, tudo o que vai para a OpenAI sai por ele. No site, sai do navegador. */
const rede = () => ({ dangerouslyAllowBrowser: true, ...(ponte && { fetch: buscarPeloApp(ponte) }) })

export interface Pedido {
  sistema: string
  usuario: string
  nome: string
  esquema: Record<string, unknown>
  esforco?: 'low' | 'medium'
  /** Recebe o JSON parcial enquanto a resposta chega. */
  aoReceber?: (parcial: string) => void
}

const RECUSA = 'A IA preferiu não continuar por este caminho. Tente outra ação.'
const CORTADA = 'A resposta veio incompleta. Tente de novo.'

function traduzir(status: number | undefined, conexao: Conexao): ErroIA {
  const quem = conexao.provedor === 'claude' ? 'da Anthropic' : 'da OpenAI'
  if (status === 401) return new ErroIA('A chave não foi aceita. Confira se ela foi copiada inteira e se ainda está ativa.')
  if (status === 403 || status === 404) return new ErroIA('Sua conta não tem acesso a este modelo. Escolha outro em Configurações.')
  if (status === 429) return new ErroIA(`O limite ou o saldo ${quem} acabou por agora. Espere um pouco ou confira os créditos da conta.`)
  if (status === 400) return new ErroIA(`O pedido foi recusado ${quem.replace('da', 'pela')}. Confira os créditos da conta ou troque de modelo em Configurações.`)
  if (status && status >= 500) return new ErroIA(`O serviço ${quem} está instável. Sua jogada está salva, tente de novo em instantes.`)
  return new ErroIA('Sem conexão com a IA. Confira sua internet e tente de novo.')
}

async function comClaude(c: Conexao, p: Pedido): Promise<string> {
  const { default: Anthropic } = await import('@anthropic-ai/sdk')
  const cliente = new Anthropic({ apiKey: c.chave, dangerouslyAllowBrowser: true })
  // O Haiku não aceita modelo substituto no servidor.
  const substituto = c.modelo.includes('haiku') ? {} : { betas: ['server-side-fallback-2026-07-01' as const], fallbacks: 'default' as const }
  try {
    const fluxo = cliente.beta.messages.stream({
      model: c.modelo,
      max_tokens: 32000,
      system: [{ type: 'text', text: p.sistema, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: p.usuario }],
      output_config: { effort: p.esforco ?? 'low', format: { type: 'json_schema', schema: p.esquema } },
      ...substituto,
    })
    let parcial = ''
    fluxo.on('streamEvent', (e) => {
      if (e.type === 'content_block_start' && e.content_block.type === 'text') parcial = ''
      if (e.type === 'content_block_delta' && e.delta.type === 'text_delta') { parcial += e.delta.text; p.aoReceber?.(parcial) }
    })
    const r = await fluxo.finalMessage()
    if (r.stop_reason === 'refusal') throw new ErroIA(RECUSA)
    if (r.stop_reason !== 'end_turn') throw new ErroIA(CORTADA)
    return r.content.findLast((b) => b.type === 'text')?.text ?? ''
  } catch (e) {
    if (e instanceof Anthropic.APIError) throw traduzir(e.status, c)
    throw e
  }
}

/** O guia do plano do ChatGPT não garante estes dois recursos. O que a conta recusar sai dos próximos pedidos. */
const semSuporte = new Set<'formato' | 'esforco'>()

async function comOpenAI(c: Conexao, p: Pedido, recusado?: string): Promise<string> {
  const { default: OpenAI } = await import('openai')
  const plano = !!c.conta
  const acesso = plano ? await acessoChatGPT(ponte!, recusado) : c.chave
  const cliente = new OpenAI({ apiKey: acesso, ...rede(), ...(plano && { maxRetries: 0 }) })
  const semFormato = plano && semSuporte.has('formato')
  try {
    const fluxo = await cliente.responses.create({
      model: c.modelo,
      instructions: semFormato ? `${p.sistema}\n\nResponda somente com um objeto JSON válido, sem cercas de código, que siga este esquema:\n${JSON.stringify(p.esquema)}` : p.sistema,
      input: [{ role: 'user', content: p.usuario }],
      ...(!(plano && semSuporte.has('esforco')) && { reasoning: { effort: p.esforco ?? 'low' } }),
      ...(!plano && { max_output_tokens: 32000 }),
      store: false,
      stream: true,
      ...(!semFormato && { text: { format: { type: 'json_schema', name: p.nome, strict: true, schema: p.esquema } } }),
    })
    let parcial = ''
    let completa = false
    for await (const e of fluxo) {
      if (e.type === 'response.output_text.delta') { parcial += e.delta; p.aoReceber?.(parcial) }
      else if (e.type === 'response.refusal.delta') throw new ErroIA(RECUSA)
      else if (e.type === 'response.completed') completa = true
      else if (e.type === 'response.failed') throw (plano && erroDoPlano(undefined, e.response.error?.code)) || new ErroIA(CORTADA)
      else if (e.type === 'response.incomplete') throw new ErroIA(CORTADA)
    }
    if (!completa) throw new ErroIA(CORTADA)
    return parcial
  } catch (e) {
    if (!(e instanceof OpenAI.APIError)) throw e
    if (plano) {
      if (e.status === 401 && !recusado) return comOpenAI(c, p, acesso)
      if (e.status === 400) {
        const falta = e.param?.startsWith('reasoning') || semSuporte.has('formato') ? 'esforco' : 'formato'
        if (!semSuporte.has(falta)) { semSuporte.add(falta); return comOpenAI(c, p, recusado) }
        semSuporte.clear()
        throw new ErroIA(`A OpenAI não aceitou o pedido. Troque de modelo em Configurações ou tente de novo. (resposta: ${e.message.slice(0, 160)})`)
      }
      const doPlano = erroDoPlano(e.status, e.code, (e.error as { detail?: string } | undefined)?.detail)
      if (doPlano) throw doPlano
    }
    throw traduzir(e.status, c)
  }
}

export async function gerar<T>(c: Conexao, p: Pedido): Promise<T> {
  const texto = await (c.provedor === 'claude' ? comClaude : comOpenAI)(c, p)
  try {
    const r = JSON.parse(texto.trim().replace(/^```(?:json)?\s*|\s*```$/g, ''))
    // Sem o formato garantido pelo serviço, uma resposta pela metade não pode entrar na campanha.
    if ((p.esquema.required as string[] | undefined)?.some((k) => !(k in r))) throw 0
    return r as T
  } catch { throw new ErroIA(CORTADA) }
}

/** Confere a chave sem gastar créditos: só lista os modelos da conta. */
export async function testarChave(c: Conexao): Promise<void> {
  if (c.provedor === 'claude') {
    const { default: Anthropic } = await import('@anthropic-ai/sdk')
    try { await new Anthropic({ apiKey: c.chave, dangerouslyAllowBrowser: true, maxRetries: 0 }).models.list({ limit: 1 }) }
    catch (e) { throw e instanceof Anthropic.APIError ? traduzir(e.status, c) : e }
  } else {
    const { default: OpenAI } = await import('openai')
    try { await new OpenAI({ apiKey: c.chave, ...rede(), maxRetries: 0 }).models.list() }
    catch (e) { throw e instanceof OpenAI.APIError ? traduzir(e.status, c) : e }
  }
}

/** Pinta o retrato com a conta OpenAI. O Claude não gera imagens. */
export async function pintarRetrato(c: Conexao, quem: string): Promise<string> {
  const { default: OpenAI } = await import('openai')
  const cliente = new OpenAI({ apiKey: chaveDePintura(c) ?? '', ...rede() })
  try {
    const r = await cliente.images.generate({
      model: 'gpt-image-2.6-flare', size: '1024x1024', quality: 'medium', output_format: 'webp', output_compression: 85,
      prompt: `Bust portrait of an original character for a high fantasy tabletop RPG, in the style of a hand-inked fantasy comic book. Confident black ink contour lines with varied weight, short parallel hatching in the shadows, flat muted earthy colors with one hard-edged shadow tone per material, heavy-lidded serious eyes, visible paper grain over the whole image. Background is a loosely painted, blurry overcast or dusk sky, with no scenery. Tight framing: the head fills most of the image, a little of the shoulders and clothing shows, nearly frontal view, neutral stern expression, light from the left. No painterly blending, no gradients on the figure, no glow, no 3D look, no text, no frame, no logo, not resembling any existing character or real person. Character description (in Portuguese): ${quem}`,
    })
    const b64 = r.data?.[0]?.b64_json
    if (!b64) throw new ErroIA('Nenhuma imagem voltou. Tente de novo.')
    return `data:image/webp;base64,${b64}`
  } catch (e) {
    if (e instanceof OpenAI.APIError) throw traduzir(e.status, { ...c, provedor: 'openai' })
    throw e
  }
}

/** Extrai o valor já recebido de um campo de texto em um JSON ainda incompleto. */
export function campoParcial(json: string, campo: string): string {
  const m = new RegExp(`"${campo}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)`, 's').exec(json)
  if (!m) return ''
  try { return JSON.parse(`"${m[1].replace(/\\(?:u[0-9a-fA-F]{0,3})?$/, '')}"`) } catch { return '' }
}
