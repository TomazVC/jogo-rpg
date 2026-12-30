import type { Atributo, Atributos, Campanha, Mensagem, Opcao, Personagem, Rolagem, Turno } from '../tipos'
import { ATRIBUTOS } from '../tipos'

export const NOME_ATRIBUTO: Record<Atributo, string> = {
  for: 'Força', des: 'Destreza', con: 'Constituição', int: 'Inteligência', sab: 'Sabedoria', car: 'Carisma',
}

export const PERICIAS: Record<string, Atributo> = {
  Atletismo: 'for',
  Acrobacia: 'des', Furtividade: 'des', Prestidigitação: 'des',
  Arcanismo: 'int', História: 'int', Investigação: 'int', Natureza: 'int', Religião: 'int',
  'Lidar com Animais': 'sab', Intuição: 'sab', Medicina: 'sab', Percepção: 'sab', Sobrevivência: 'sab',
  Atuação: 'car', Enganação: 'car', Intimidação: 'car', Persuasão: 'car',
}

export const novoId = () => crypto.randomUUID()
export const contarPalavras = (t: string) => t.trim().split(/\s+/).filter(Boolean).length
export const modificador = (valor: number) => Math.floor((valor - 10) / 2)
export const proficiencia = (nivel: number) => 2 + Math.floor((nivel - 1) / 4)
export const comSinal = (n: number) => (n < 0 ? `−${-n}` : `+${n}`)
const limitar = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
const inteiro = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) ? Math.round(n) : 0)

export function bonusDe(p: Personagem, atributo: Atributo, pericia: string | null) {
  const treinado = !!pericia && p.classe.pericias.includes(pericia)
  return modificador(p.atributos[atributo]) + (treinado ? proficiencia(p.nivel) : 0)
}

/** 20 natural sempre acerta e 1 natural sempre erra, então a chance fica entre 5% e 95%. */
export const chance = (bonus: number, cd: number) => limitar((21 - (cd - bonus)) * 5, 5, 95)

export function sortearD20() {
  const buf = new Uint32Array(1)
  // Descarta a sobra para todas as faces terem a mesma probabilidade.
  do crypto.getRandomValues(buf)
  while (buf[0] >= 4294967280)
  return (buf[0] % 20) + 1
}

export function rolar(p: Personagem, o: Opcao, d20 = sortearD20()): Rolagem {
  const bonus = bonusDe(p, o.atributo, o.pericia)
  const total = d20 + bonus
  const sucesso = d20 === 20 || (d20 !== 1 && total >= o.cd)
  return { d20, bonus, total, cd: o.cd, sucesso, critico: d20 === 20 || d20 === 1, atributo: o.atributo, pericia: o.pericia }
}

export function pvInicial(atributos: Atributos, dado: number) {
  return dado + modificador(atributos.con)
}

const VALORES = [15, 14, 13, 12, 10, 8]
/** Mantém a ordem de prioridade pedida, mas com a mesma soma para todas as classes. */
export function equilibrar(a: Partial<Atributos>): Atributos {
  const ordem = [...ATRIBUTOS].sort((x, y) => (a[y] ?? 0) - (a[x] ?? 0))
  return Object.fromEntries(ordem.map((k, i) => [k, VALORES[i]])) as Atributos
}

export function normalizarOpcao(o: Partial<Opcao> | null | undefined): Opcao | null {
  const texto = typeof o?.texto === 'string' ? o.texto.trim() : ''
  if (!o || !texto) return null
  const pericia = o.pericia && o.pericia in PERICIAS ? o.pericia : null
  const atributo = ATRIBUTOS.includes(o.atributo as Atributo) ? (o.atributo as Atributo) : pericia ? PERICIAS[pericia] : 'sab'
  return { texto, atributo, pericia, cd: limitar(inteiro(o.cd) || 12, 5, 25) }
}

const RESERVA: Opcao[] = [
  { texto: 'Observar tudo com atenção antes de agir', atributo: 'sab', pericia: 'Percepção', cd: 10 },
  { texto: 'Avançar com cautela, sem fazer barulho', atributo: 'des', pericia: 'Furtividade', cd: 12 },
  { texto: 'Seguir em frente com firmeza', atributo: 'for', pericia: 'Atletismo', cd: 12 },
]

export const capituloAtual = (c: Campanha) => c.capitulos[c.capitulos.length - 1]

const trocarCapitulo = (c: Campanha, muda: Partial<Campanha['capitulos'][number]>) => [
  ...c.capitulos.slice(0, -1), { ...capituloAtual(c), ...muda },
]

export function registrarAcao(c: Campanha, texto: string, rolagem?: Rolagem): Campanha {
  const msg: Mensagem = { id: novoId(), autor: 'jogador', texto, rolagem }
  return {
    ...c, jogadaEm: Date.now(), opcoes: [],
    capitulos: trocarCapitulo(c, { mensagens: [...capituloAtual(c).mensagens, msg] }),
  }
}

export function aplicarTurno(c: Campanha, t: Turno): Campanha {
  const p = c.personagem
  const avisos: string[] = []

  // Nenhum golpe isolado derruba alguém com a vida cheia.
  const variacao = limitar(inteiro(t.pv), -Math.ceil(p.pvMax * 0.6), p.pvMax)
  const pv = limitar(p.pv + variacao, 0, p.pvMax)
  if (pv !== p.pv) avisos.push(`${comSinal(pv - p.pv)} de vida`)

  const ouro = Math.max(0, p.ouro + inteiro(t.ouro))
  if (ouro !== p.ouro) avisos.push(`${comSinal(ouro - p.ouro)} de ouro`)

  const itens = [...p.itens]
  for (const nome of t.itens_perdidos ?? []) {
    const i = itens.findIndex((x) => x.nome.toLowerCase() === nome.toLowerCase())
    if (i >= 0) avisos.push(`Perdeu: ${itens.splice(i, 1)[0].nome}`)
  }
  for (const item of t.itens_ganhos ?? []) {
    if (!item?.nome) continue
    itens.push({ nome: item.nome, descricao: item.descricao ?? '' })
    avisos.push(`Ganhou: ${item.nome}`)
  }

  const companheiros = c.companheiros.map((x) => {
    const m = (t.companheiros ?? []).find((y) => y.nome?.toLowerCase() === x.nome.toLowerCase())
    const novo = m ? limitar(x.pv + inteiro(m.pv), 0, x.pvMax) : x.pv
    if (novo !== x.pv) avisos.push(`${x.nome}: ${comSinal(novo - x.pv)} de vida`)
    return { ...x, pv: novo }
  })

  const msg: Mensagem = { id: novoId(), autor: 'mestre', texto: t.narracao.trim(), avisos: avisos.length ? avisos : undefined }
  const caiu = pv === 0
  const concluiu = t.capitulo_concluido && !caiu
  const opcoes = (t.opcoes ?? []).map(normalizarOpcao).filter((o) => o !== null).slice(0, 3)
  while (opcoes.length < 3) opcoes.push(RESERVA[opcoes.length])

  return {
    ...c,
    jogadaEm: Date.now(),
    personagem: { ...p, pv, ouro, itens },
    companheiros,
    memorias: [...c.memorias, ...(t.memorias ?? []).filter(Boolean)].slice(-40),
    busca: (t.busca ?? []).filter(Boolean).slice(0, 8),
    morte: caiu && p.pv > 0 ? { sucessos: 0, falhas: 0 } : c.morte,
    opcoes: concluiu || caiu ? [] : opcoes,
    situacao: concluiu ? 'subir-nivel' : c.situacao,
    capitulos: trocarCapitulo(c, {
      mensagens: [...capituloAtual(c).mensagens, msg],
      ...(concluiu ? { concluido: true, resumo: t.resumo_capitulo || t.narracao.slice(0, 400) } : {}),
    }),
  }
}

/** Teste contra a morte: 10 ou mais resiste. Três sucessos levantam, três falhas encerram a história. */
export function resistirMorte(c: Campanha, d20 = sortearD20()): { campanha: Campanha; rolagem: Rolagem } {
  const sucesso = d20 >= 10
  const rolagem: Rolagem = { d20, bonus: 0, total: d20, cd: 10, sucesso, critico: d20 === 20 || d20 === 1, atributo: 'con', pericia: null }
  const sucessos = d20 === 20 ? 3 : c.morte.sucessos + (sucesso ? 1 : 0)
  const falhas = c.morte.falhas + (sucesso ? 0 : d20 === 1 ? 2 : 1)
  let nova = registrarAcao(c, 'Eu me agarro à vida.', rolagem)
  nova = { ...nova, morte: { sucessos, falhas: Math.min(3, falhas) } }
  if (falhas >= 3) nova = { ...nova, situacao: 'morto' }
  else if (sucessos >= 3) nova = { ...nova, morte: { sucessos: 0, falhas: 0 }, personagem: { ...nova.personagem, pv: Math.max(1, Math.floor(nova.personagem.pvMax / 4)) } }
  return { campanha: nova, rolagem }
}

export function subirNivel(c: Campanha, atributo: Atributo, ultimo: boolean): Campanha {
  if (c.situacao !== 'subir-nivel') return c
  const p = c.personagem
  const atributos = { ...p.atributos, [atributo]: Math.min(20, p.atributos[atributo] + 1) }
  const ganho = Math.max(1, p.classe.dado / 2 + 1 + modificador(atributos.con))
  const pvMax = p.pvMax + ganho
  return {
    ...c,
    personagem: { ...p, atributos, nivel: p.nivel + 1, pvMax, pv: pvMax },
    companheiros: c.companheiros.map((x) => ({ ...x, pvMax: x.pvMax + 4, pv: x.pvMax + 4 })),
    situacao: ultimo ? 'fim' : 'entre-capitulos',
  }
}

export function abrirCapitulo(c: Campanha, titulo: string): Campanha {
  return {
    ...c, situacao: 'jogando', cena: 0, opcoes: [], busca: [], jogadaEm: Date.now(),
    capitulos: [...c.capitulos, { n: c.capitulos.length + 1, titulo, concluido: false, resumo: '', mensagens: [] }],
  }
}

export const MORTE_CD: Opcao = { texto: 'Resistir à morte', atributo: 'con', pericia: null, cd: 10 }
