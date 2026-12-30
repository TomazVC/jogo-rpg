/** O que os aplicativos de Windows e Android oferecem a mais que o navegador. No site, não existe ponte. */
export interface Ponte {
  tipo: 'windows' | 'android'
  /** Cofre cifrado pelo sistema: DPAPI no Windows, Keystore no Android. */
  ler(nome: string): Promise<string | null>
  gravar(nome: string, valor: string | null): Promise<void>
  /** Abre a escuta em 127.0.0.1 e devolve a porta. */
  escutar(): Promise<number>
  /** Abre o endereço no navegador do sistema e espera a volta. Devolve a consulta (query string). */
  entrar(url: string): Promise<string>
  cancelar(): Promise<void>
  /** Chamada ao serviço de login da OpenAI. Com corpo, envia um formulário. */
  pedir(url: string, corpo?: string): Promise<{ status: number; texto: string }>
  /** Só no Android, onde o download comum não funciona. */
  salvarArquivo?(nome: string, texto: string): Promise<boolean>
}

type Nativo = {
  ler(o: { nome: string }): Promise<{ valor?: string | null }>
  gravar(o: { nome: string; valor: string | null }): Promise<void>
  escutar(): Promise<{ porta: number }>
  entrar(o: { url: string }): Promise<{ consulta: string }>
  cancelar(): Promise<void>
  pedir(o: { url: string; corpo?: string }): Promise<{ status: number; texto: string }>
  salvarArquivo(o: { nome: string; texto: string }): Promise<{ salvo: boolean }>
}

declare global { interface Window { vigesima?: Ponte; androidBridge?: unknown } }

export let ponte: Ponte | null = null

export async function abrirPonte(): Promise<Ponte | null> {
  if (window.vigesima) return (ponte = window.vigesima)
  if (!window.androidBridge) return null
  const { registerPlugin } = await import('@capacitor/core')
  const n = registerPlugin<Nativo>('Vigesima')
  return (ponte = {
    tipo: 'android',
    ler: async (nome) => (await n.ler({ nome })).valor ?? null,
    gravar: (nome, valor) => n.gravar({ nome, valor }),
    escutar: async () => (await n.escutar()).porta,
    entrar: async (url) => (await n.entrar({ url })).consulta,
    cancelar: () => n.cancelar(),
    pedir: (url, corpo) => n.pedir({ url, corpo }),
    salvarArquivo: async (nome, texto) => (await n.salvarArquivo({ nome, texto })).salvo,
  })
}

/** Para os textos: onde os dados do jogador ficam. */
export const lugar = () => (ponte ? (ponte.tipo === 'android' ? 'celular' : 'computador') : 'navegador')
