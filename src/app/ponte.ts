export interface PedidoAPI { url: string; metodo: string; cabecalhos: Record<string, string>; corpo?: string }
/** A primeira parte traz status e tipo. A última traz fim ou erro. */
export interface Parte { status?: number; tipo?: string; texto?: string; fim?: boolean; erro?: string }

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
  /** Chamada à API da OpenAI feita pelo aplicativo. A resposta chega em partes, na ordem. */
  buscar(pedido: PedidoAPI, ouvir: (parte: Parte) => void): Promise<void>
  /** A versão instalada e a publicada. */
  versoes(): Promise<{ atual: string; publicada: string }>
  /** Baixa a versão publicada, avisando a porcentagem, e entrega ao instalador do sistema. */
  atualizar(ouvir: (parte: number) => void): Promise<void>
  /** Só no Android, onde o download comum não funciona. */
  salvarArquivo?(nome: string, texto: string): Promise<boolean>
  /** Grava ou, sem texto, apaga a cópia automática na pasta Documentos. */
  guardarCopia?(nome: string, texto: string | null): Promise<void>
  /** Só no Windows: abre a pasta das cópias. */
  abrirCopias?(): Promise<void>
  /** Só no Android: a tela de compartilhar do sistema. */
  compartilhar?(nome: string, texto: string): Promise<void>
  /** Só no Android, onde a página não tem voz. Termina quando a frase acaba. */
  falar?(texto: string, ritmo: number): Promise<void>
  calar?(): Promise<void>
}

type Nativo = {
  ler(o: { nome: string }): Promise<{ valor?: string | null }>
  gravar(o: { nome: string; valor: string | null }): Promise<void>
  escutar(): Promise<{ porta: number }>
  entrar(o: { url: string }): Promise<{ consulta: string }>
  cancelar(): Promise<void>
  pedir(o: { url: string; corpo?: string }): Promise<{ status: number; texto: string }>
  buscar(o: PedidoAPI & { id: string }): Promise<void>
  versoes(): Promise<{ atual: string; publicada: string }>
  atualizar(o: { id: string }): Promise<void>
  addListener(evento: 'parte', f: (p: Parte & { id: string }) => void): Promise<unknown>
  salvarArquivo(o: { nome: string; texto: string }): Promise<{ salvo: boolean }>
  guardarCopia(o: { nome: string; texto: string | null }): Promise<void>
  compartilhar(o: { nome: string; texto: string }): Promise<void>
  falar(o: { texto: string; ritmo: number }): Promise<void>
  calar(): Promise<void>
}

declare global { interface Window { vigesima?: Ponte; androidBridge?: unknown } }

export let ponte: Ponte | null = null

export async function abrirPonte(): Promise<Ponte | null> {
  if (window.vigesima) return (ponte = window.vigesima)
  if (!window.androidBridge) return null
  const { registerPlugin } = await import('@capacitor/core')
  const n = registerPlugin<Nativo>('Vigesima')
  const ouvintes = new Map<string, (p: Parte) => void>()
  await n.addListener('parte', ({ id, ...p }) => {
    ouvintes.get(id)?.(p)
    if (p.fim || p.erro) ouvintes.delete(id)
  })
  return (ponte = {
    tipo: 'android',
    ler: async (nome) => (await n.ler({ nome })).valor ?? null,
    gravar: (nome, valor) => n.gravar({ nome, valor }),
    escutar: async () => (await n.escutar()).porta,
    entrar: async (url) => (await n.entrar({ url })).consulta,
    cancelar: () => n.cancelar(),
    pedir: (url, corpo) => n.pedir({ url, corpo }),
    buscar: async (pedido, ouvir) => {
      const id = crypto.randomUUID()
      ouvintes.set(id, ouvir)
      try { await n.buscar({ ...pedido, id }) } catch (e) { ouvintes.delete(id); throw e }
    },
    versoes: () => n.versoes(),
    atualizar: async (ouvir) => {
      const id = crypto.randomUUID()
      ouvintes.set(id, (p) => ouvir(Number(p.texto)))
      try { await n.atualizar({ id }) } finally { ouvintes.delete(id) }
    },
    salvarArquivo: async (nome, texto) => (await n.salvarArquivo({ nome, texto })).salvo,
    guardarCopia: (nome, texto) => n.guardarCopia({ nome, texto }),
    compartilhar: (nome, texto) => n.compartilhar({ nome, texto }),
    falar: (texto, ritmo) => n.falar({ texto, ritmo }),
    calar: () => n.calar(),
  })
}

/** Para os textos: onde os dados do jogador ficam. */
export const lugar = () => (ponte ? (ponte.tipo === 'android' ? 'celular' : 'computador') : 'navegador')

/**
 * Um fetch que passa pelo aplicativo. A API da OpenAI não autoriza páginas a ler respostas pedidas com a conta
 * do ChatGPT, então a chamada precisa sair do aplicativo, e não da página.
 */
export const buscarPeloApp = (p: Ponte): typeof fetch => (entrada, opcoes) => new Promise((ok, erro) => {
  const cabecalhos: Record<string, string> = {}
  new Headers(opcoes?.headers).forEach((v, k) => { if (['authorization', 'content-type', 'accept'].includes(k)) cabecalhos[k] = v })
  const saida = new TextEncoder()
  let destino!: ReadableStreamDefaultController<Uint8Array>
  let fechado = false
  const corpo = new ReadableStream<Uint8Array>({ start: (c) => { destino = c }, cancel: () => { fechado = true } })
  const falhar = (e: unknown) => { erro(e); if (!fechado) { fechado = true; destino.error(e) } }
  opcoes?.signal?.addEventListener('abort', () => falhar(new DOMException('Cancelado', 'AbortError')))
  p.buscar({ url: String(entrada instanceof Request ? entrada.url : entrada), metodo: opcoes?.method ?? 'GET', cabecalhos, corpo: typeof opcoes?.body === 'string' ? opcoes.body : undefined }, (parte) => {
    if (parte.erro) return falhar(new TypeError(parte.erro))
    if (parte.status) ok(new Response(corpo, { status: parte.status, headers: { 'content-type': parte.tipo ?? '' } }))
    if (fechado) return
    if (parte.texto) destino.enqueue(saida.encode(parte.texto))
    if (parte.fim) { fechado = true; destino.close() }
  }).catch(falhar)
})
