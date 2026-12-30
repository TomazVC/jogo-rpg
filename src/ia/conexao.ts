export type Provedor = 'claude' | 'openai'
export interface Conexao { provedor: Provedor; chave: string; modelo: string; lembrar: boolean }

export const MODELOS: Record<Provedor, { id: string; nome: string; nota: string }[]> = {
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

const NOME = 'vigesima.conexao'

/** A chave fica só neste navegador. Sem "lembrar", some ao fechar a aba. */
export function lerConexao(): Conexao | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(NOME) ?? localStorage.getItem(NOME) ?? 'null')
    if (!v?.chave || !(v.provedor in MODELOS)) return null
    const modelos = MODELOS[v.provedor as Provedor]
    return { ...v, modelo: modelos.some((m) => m.id === v.modelo) ? v.modelo : modelos[0].id }
  } catch { return null }
}

export function salvarConexao(c: Conexao | null) {
  sessionStorage.removeItem(NOME)
  localStorage.removeItem(NOME)
  if (c) (c.lembrar ? localStorage : sessionStorage).setItem(NOME, JSON.stringify(c))
}
