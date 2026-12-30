import type { Atributo, Campanha, Combate, Forca, Inimigo, Opcao, Personagem, Rolagem, Turno } from '../tipos'
import { FORCAS } from '../tipos'
import { normal } from './diario'
import { modificador, novoId, proficiencia, registrarAcao, rolar } from './regras'

/** Sorteia de 1 a n. Os testes trocam por valores fixos. */
export type Sorteio = (n: number) => number
export const sortear: Sorteio = (n) => {
  const buf = new Uint32Array(1), teto = 4294967296 - (4294967296 % n)
  do crypto.getRandomValues(buf)
  while (buf[0] >= teto)
  return (buf[0] % n) + 1
}

const MODELOS: Record<Forca, { pv: number; ca: number; ataque: number; dano: number; peso: number }> = {
  fraco: { pv: 4, ca: 10, ataque: 1, dano: 3, peso: 1 },
  comum: { pv: 7, ca: 11, ataque: 2, dano: 4, peso: 2 },
  forte: { pv: 13, ca: 12, ataque: 3, dano: 5, peso: 4 },
  chefe: { pv: 18, ca: 13, ataque: 3, dano: 6, peso: 5 },
}

const melhor = (p: Personagem) => (['for', 'des', 'int', 'sab', 'car'] as Atributo[]).reduce((a, b) => (p.atributos[b] > p.atributos[a] ? b : a))
export const bonusAtaque = (p: Personagem) => modificador(p.atributos[melhor(p)]) + proficiencia(p.nivel)
/** Classes mais resistentes usam proteção mais pesada. */
export const defesaDe = (p: Personagem) => 10 + modificador(p.atributos.des) + ({ 6: 1, 8: 2, 10: 3, 12: 3 }[p.classe.dado] ?? 2)
const vivos = (k: Combate) => k.inimigos.filter((x) => x.pv > 0)

/** Cria os inimigos com números do jogo e limita o grupo ao que o jogador aguenta. */
export function montarInimigos(c: Campanha, pedido: NonNullable<Turno['inimigos']>): Inimigo[] {
  const n = c.personagem.nivel
  let folga = 5 + c.companheiros.filter((x) => x.pv > 0).length * 2
  const grupo: Inimigo[] = []
  for (const { nome, forca, quantidade } of pedido) {
    if (!nome?.trim()) continue
    const total = Math.min(5, Math.max(1, Math.round(quantidade) || 1))
    for (let i = 0; i < total && grupo.length < 5; i++) {
      let f: Forca = FORCAS.includes(forca) ? forca : 'comum'
      while (MODELOS[f].peso > folga && f !== 'fraco') f = FORCAS[FORCAS.indexOf(f) - 1]
      if (MODELOS[f].peso > folga && grupo.length) break
      folga -= MODELOS[f].peso
      const m = MODELOS[f], pv = Math.round(m.pv * (1 + 0.5 * (n - 1)))
      grupo.push({ id: novoId(), nome: `${nome.trim().slice(0, 50)}${total > 1 ? ` ${i + 1}` : ''}`, forca: f, pv, pvMax: pv, ca: m.ca + Math.floor((n - 1) / 3), ataque: m.ataque + Math.floor(n / 2), dano: m.dano, extra: Math.floor((n - 1) / 2) })
    }
  }
  return grupo
}

/** Os golpes dos inimigos que ainda podem agir. */
export function turnoDosInimigos(c: Campanha, sorteio: Sorteio, eventos: string[], protecao = 0, semVez = ''): Campanha {
  let { personagem: p, companheiros } = c
  for (const x of vivos(c.combate!)) {
    if (x.id === semVez) { eventos.push(`${x.nome} perde a vez`); continue }
    if (p.pv === 0) break
    const aliados = companheiros.filter((y) => y.pv > 0)
    const alvo = aliados.length && sorteio(2) === 1 ? aliados[sorteio(aliados.length) - 1] : null
    const d = sorteio(20)
    const dano = sorteio(x.dano) + x.extra + (d === 20 ? sorteio(x.dano) : 0)
    if (d === 1 || (d !== 20 && d + x.ataque < (alvo ? 12 : defesaDe(p) + protecao))) { eventos.push(`${x.nome} erra ${alvo?.nome ?? 'você'}`); continue }
    if (alvo) {
      companheiros = companheiros.map((y) => (y.id === alvo.id ? { ...y, pv: Math.max(0, y.pv - dano) } : y))
      eventos.push(`${x.nome} acerta ${alvo.nome}: −${dano} de vida${alvo.pv - dano <= 0 ? `. ${alvo.nome} sai da luta` : ''}`)
    } else {
      p = { ...p, pv: Math.max(0, p.pv - dano) }
      eventos.push(`${x.nome} acerta você: −${dano} de vida`)
    }
  }
  if (p.pv === 0) eventos.push('Você cai')
  return { ...c, personagem: p, companheiros, combate: p.pv === 0 ? null : c.combate }
}

export function iniciarCombate(c: Campanha, pedido: NonNullable<Turno['inimigos']>, sorteio: Sorteio = sortear): { campanha: Campanha; eventos: string[] } {
  const inimigos = montarInimigos(c, pedido)
  if (!inimigos.length) return { campanha: c, eventos: [] }
  const eventos = [`Combate: ${inimigos.map((x) => x.nome).join(', ')}`]
  const nova: Campanha = { ...c, combate: { rodada: 1, inimigos } }
  if (sorteio(20) + modificador(c.personagem.atributos.des) >= sorteio(20)) { eventos.push('Você age primeiro'); return { campanha: nova, eventos } }
  eventos.push('Os inimigos agem primeiro')
  return { campanha: turnoDosInimigos(nova, sorteio, eventos), eventos }
}

/** Atacar cada inimigo, uma ideia do mestre, defender e fugir. */
export function opcoesDeCombate(c: Campanha, doMestre: Opcao[] = []): Opcao[] {
  const atributo = melhor(c.personagem)
  const ideia = doMestre.find((o) => !/\b(?:atac|golpe|fug|foge|corr|defend)/i.test(normal(o.texto)) && o.texto !== 'Observar tudo com atenção antes de agir' && o.texto !== 'Avançar com cautela, sem fazer barulho' && o.texto !== 'Seguir em frente com firmeza')
  return [
    ...vivos(c.combate!).slice(0, 3).map((x): Opcao => ({ texto: `Atacar ${x.nome}`, atributo, pericia: null, cd: x.ca, acao: 'atacar', alvo: x.id })),
    ...(ideia ? [{ ...ideia, acao: 'manobra' as const }] : []),
    { texto: 'Defender e esperar uma abertura', atributo: 'con', pericia: null, cd: 5, acao: 'defender' },
    { texto: 'Fugir da luta', atributo: 'des', pericia: 'Acrobacia', cd: Math.min(14, 9 + vivos(c.combate!).length), acao: 'fugir' },
  ]
}

/** Uma rodada: o jogador, quem o acompanha e depois os inimigos. */
export function resolverRodada(c: Campanha, o: Opcao, sorteio: Sorteio = sortear): { campanha: Campanha; rolagem?: Rolagem } {
  const k = c.combate!
  const p = c.personagem
  const eventos: string[] = []
  let inimigos = k.inimigos
  const alvo = vivos(k).find((x) => x.id === o.alvo) ?? vivos(k).find((x) => o.alvo && normal(o.alvo).includes(normal(x.nome))) ?? vivos(k).find((x) => normal(o.texto).includes(normal(x.nome))) ?? vivos(k)[0]
  const ferir = (id: string, dano: number, quem: string) => {
    const x = inimigos.find((y) => y.id === id)!
    inimigos = inimigos.map((y) => (y.id === id ? { ...y, pv: Math.max(0, y.pv - dano) } : y))
    eventos.push(`${quem} acerta ${x.nome}: ${dano} de dano${x.pv - dano <= 0 ? `. ${x.nome} é derrotado` : ''}`)
  }
  let rolagem: Rolagem | undefined, protecao = 0, semVez = '', fugiu = false

  if (o.acao === 'defender') { protecao = 5; eventos.push('Você se defende') }
  else {
    rolagem = rolar(p, o.acao === 'atacar' ? { ...o, cd: alvo.ca } : o, sorteio(20))
    if (o.acao === 'fugir') { fugiu = rolagem.sucesso; eventos.push(fugiu ? 'Você escapa da luta' : 'Você não consegue escapar') }
    else if (rolagem.sucesso) {
      const dados = 1 + (p.nivel >= 5 ? 1 : 0) + (rolagem.d20 === 20 ? 1 : 0)
      let dano = Math.max(1, modificador(p.atributos[melhor(p)]))
      for (let i = 0; i < dados; i++) dano += sorteio(8)
      ferir(alvo.id, dano, 'Você')
      // Uma manobra bem-sucedida também atrapalha o inimigo.
      if (o.acao !== 'atacar') semVez = alvo.id
    } else eventos.push(`Você erra ${alvo.nome}`)
  }

  let nova: Campanha = { ...c, combate: { rodada: k.rodada + 1, inimigos } }
  if (!fugiu) {
    for (const x of c.companheiros.filter((y) => y.pv > 0)) {
      const a = inimigos.find((y) => y.pv > 0)
      if (!a) break
      const d = sorteio(20)
      if (d === 20 || (d !== 1 && d + 3 + Math.floor(p.nivel / 2) >= a.ca)) ferir(a.id, sorteio(6) + 1 + Math.floor(p.nivel / 2), x.nome)
      else eventos.push(`${x.nome} erra ${a.nome}`)
    }
    nova = { ...nova, combate: { ...nova.combate!, inimigos } }
    if (inimigos.some((x) => x.pv > 0)) nova = turnoDosInimigos(nova, sorteio, eventos, protecao, semVez)
  }
  const venceu = inimigos.every((x) => x.pv === 0)
  if (venceu || fugiu) {
    const folego = venceu ? Math.min(p.pvMax - nova.personagem.pv, Math.ceil(p.pvMax / 4)) : 0
    if (venceu) eventos.push(`Você vence${folego ? ` e recupera o fôlego: +${folego} de vida` : ''}`)
    nova = { ...nova, combate: null, personagem: { ...nova.personagem, pv: nova.personagem.pv + folego }, companheiros: nova.companheiros.map((x) => ({ ...x, pv: Math.max(1, x.pv) })) }
  }
  const morte = nova.personagem.pv === 0 ? { sucessos: 0, falhas: 0 } : c.morte
  return { campanha: { ...registrarAcao(nova, o.texto, rolagem, o.busca, eventos), morte }, rolagem }
}

/** Sem IA conectada, a luta segue com os próprios resultados. */
export function narrarCombateSemIA(c: Campanha, eventos: string[]): Turno {
  return {
    narracao: `${eventos.join('. ')}.`, opcoes: [], pv: 0, ouro: 0, itens_ganhos: [], itens_perdidos: [], companheiros: [], memorias: [],
    capitulo_concluido: false, resumo_capitulo: '', busca: c.busca,
  }
}
