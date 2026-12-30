import { ponte } from '../app/ponte'

export class ErroIA extends Error {}

export type Provedor = 'claude' | 'openai'
export interface Modelo { id: string; nome: string; nota: string }
/** Conta do ChatGPT ligada pelo aplicativo. Os tokens não ficam aqui: ver chatgpt.ts. */
export interface Conta { email: string; modelos: Modelo[] }
export interface Conexao { provedor: Provedor; chave: string; modelo: string; lembrar: boolean; conta?: Conta
  /** Chave da OpenAI só para pintar retratos, quando o mestre usa outra conta. */
  chaveImagem?: string }

/** A chave que pinta retratos, se houver. O plano do ChatGPT e o Claude não geram imagens. */
export const chaveDePintura = (c: Conexao) => (c.provedor === 'openai' && !c.conta ? c.chave : c.chaveImagem) || null

export const MODELOS: Record<Provedor, Modelo[]> = {
  claude: [
    { id: 'claude-opus-5-6', nome: 'Claude Opus 5.6', nota: 'Melhor narração' },
    { id: 'claude-sonnet-5-6', nome: 'Claude Sonnet 5.6', nota: 'Equilíbrio entre qualidade e custo' },
    { id: 'claude-haiku-5-5', nome: 'Claude Haiku 5.5', nota: 'Mais rápido e barato' },
  ],
  openai: [
    { id: 'gpt-6.3-astra', nome: 'GPT-6.3 Astra', nota: 'Melhor narração' },
    { id: 'gpt-6-luna', nome: 'GPT-6 Luna', nota: 'Mais rápido e barato' },
  ],
}
export const modelosDe = (c: Conexao) => c.conta?.modelos ?? MODELOS[c.provedor]

const NOME = 'vigesima.conexao'
let guardada: string | null = null

/** Nos aplicativos, a conexão vem do cofre do sistema. Chame antes de desenhar a tela. */
export async function iniciarConexao() {
  if (ponte) guardada = await ponte.ler('conexao').catch(() => null)
}

/** No site, a chave fica só neste navegador. Sem "lembrar", some ao fechar a aba. */
export function lerConexao(): Conexao | null {
  try {
    const v = JSON.parse((ponte ? guardada : sessionStorage.getItem(NOME) ?? localStorage.getItem(NOME)) ?? 'null') as Conexao | null
    if (!v || !(v.provedor in MODELOS) || !(v.chave || (ponte && v.conta?.modelos?.length))) return null
    const modelos = modelosDe(v)
    return { ...v, modelo: modelos.some((m) => m.id === v.modelo) ? v.modelo : modelos[0].id }
  } catch { return null }
}

export function salvarConexao(c: Conexao | null) {
  const texto = c && JSON.stringify(c)
  if (ponte) { guardada = texto; void ponte.gravar('conexao', texto); return }
  sessionStorage.removeItem(NOME)
  localStorage.removeItem(NOME)
  if (c && texto) (c.lembrar ? localStorage : sessionStorage).setItem(NOME, texto)
}
