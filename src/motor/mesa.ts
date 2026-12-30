import type { Campanha } from '../tipos'
import { mesmoNome } from './diario'
import { completarCampanha } from './tracos'
import { agendarCopia, apagarCopia } from '../app/copia'
import { Conflito, campanhas as loja } from './armazem'

/**
 * A mesa guarda a versão atual de uma campanha aberta e continua viva quando a tela fecha:
 * uma narração em andamento termina, é salva e aparece quando a pessoa volta.
 */
export class Mesa {
  parcial = ''
  ocupado: '' | 'entendendo' | 'narrando' = ''
  erro: { texto: string; causa?: unknown } | null = null
  apagada = false
  private ouvintes = new Set<() => void>()
  private vez = 0
  constructor(public c: Campanha) {}

  ouvir = (f: () => void) => { this.ouvintes.add(f); return () => { this.ouvintes.delete(f) } }
  versao = () => this.vez
  mudar(x: Partial<Pick<Mesa, 'c' | 'parcial' | 'ocupado' | 'erro'>>) {
    Object.assign(this, x)
    this.vez++
    this.ouvintes.forEach((f) => f())
  }

  async guardar(n: Campanha): Promise<void> {
    if (this.apagada) return
    const c = { ...n, rev: (this.c.rev ?? 0) + 1 }
    this.mudar({ c })
    try { await loja.salvar(c); agendarCopia(c) } catch (e) {
      this.mudar({ erro: { texto: e instanceof Conflito ? e.message : 'Não consegui salvar: o espaço acabou. Exporte a campanha para não perder o progresso.' } })
    }
  }

  /** Só uma narração por vez. A jogada já está salva: se algo falhar, tentar de novo usa o mesmo dado. */
  async narrar(responder: (c: Campanha, aoNarrar: (t: string) => void) => Promise<Campanha>): Promise<void> {
    if (this.ocupado) return
    this.mudar({ ocupado: 'narrando', parcial: '', erro: null })
    try {
      const r = await responder(this.c, (parcial) => this.mudar({ parcial }))
      // Um retrato criado durante a narração não pode se perder quando ela chega.
      const { personagem: p, companheiros, diario } = this.c
      await this.guardar({ ...r, diario: { ...r.diario, pessoas: r.diario.pessoas.map((x) => ({ ...x, retrato: diario.pessoas.find((y) => mesmoNome(y.nome, x.nome))?.retrato })) }, personagem: { ...r.personagem, retrato: p.retrato }, companheiros: r.companheiros.map((x) => ({ ...x, retrato: companheiros.find((y) => y.id === x.id)?.retrato })) })
    } catch (e) {
      this.mudar({ erro: { texto: e instanceof Error && e.message ? e.message : 'Algo deu errado. Tente de novo.', causa: e } })
    } finally { this.mudar({ ocupado: '', parcial: '' }) }
  }
}

const mesas = new Map<string, Mesa>()

/** Abre sempre do que está salvo, nunca de uma lista carregada antes. */
export async function abrirMesa(id: string): Promise<Mesa | null> {
  const salva = await loja.ler(id)
  if (!salva) return null
  const m = mesas.get(id)
  if (!m) { const nova = new Mesa(completarCampanha(salva)); mesas.set(id, nova); return nova }
  if ((salva.rev ?? 0) > (m.c.rev ?? 0)) m.mudar({ c: completarCampanha(salva), erro: null })
  return m
}

export async function apagarCampanha(id: string): Promise<void> {
  const m = mesas.get(id)
  if (m) m.apagada = true
  mesas.delete(id)
  const c = m?.c ?? (await loja.ler(id).catch(() => undefined))
  if (c) apagarCopia(c)
  await loja.apagar(id)
}
