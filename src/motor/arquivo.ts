import { lacoValido } from './diario'
import type { Campanha, Capitulo, Classe, Combate, Companheiro, Diario, Fala, Mensagem, Nomeado, Personagem, Plano, Rolagem, Tracos } from '../tipos'
import { AMBIENTES, ANIMAIS, ATRIBUTOS, BARBAS, CABELOS, CORES_CABELO, CORES_OLHOS, ESPECIES, FEICOES, FORCAS, IDADES, PELES, TRAJES } from '../tipos'
import { opcoesDeCombate } from './combate'
import { type Livro, type Secao, feitoPorIA } from './livro'
import { PERICIAS, normalizarOpcao, novoId } from './regras'

const FORMATO = 'vigesima/campanha'

export const exportar = (c: Campanha, livro?: Livro | null) =>
  JSON.stringify({ formato: FORMATO, versao: 1, campanha: c, ...(livro && feitoPorIA(livro.id) && { aventura: livro }) }, null, 2)

export class ArquivoInvalido extends Error {}

type Obj = Record<string, unknown>
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {})
const txt = (v: unknown, max = 20000) => (typeof v === 'string' ? v.slice(0, max) : '')
const num = (v: unknown, padrao: number, min: number, max: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : padrao
const lista = <T>(v: unknown, f: (x: unknown) => T, max = 500): T[] => (Array.isArray(v) ? v.slice(0, max).map(f) : [])
const um = <T extends string>(v: unknown, opcoes: readonly T[], padrao: T): T => (opcoes.includes(v as T) ? (v as T) : padrao)
const imagem = (v: unknown) => (typeof v === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v) ? v : undefined)
const nomeado = (v: unknown): Nomeado => ({ nome: txt(obj(v).nome, 200), descricao: txt(obj(v).descricao, 2000) })

export function lerTracos(v: unknown): Tracos {
  const o = obj(v)
  return {
    especie: um(o.especie, ESPECIES, 'humano'), pele: um(o.pele, PELES, 'media'),
    cabelo: um(o.cabelo, CABELOS, 'curto'), corCabelo: um(o.corCabelo, CORES_CABELO, 'castanho'),
    olhos: um(o.olhos, CORES_OLHOS, 'castanhos'), barba: um(o.barba, BARBAS, 'nenhuma'),
    traje: um(o.traje, TRAJES, 'couro'), capuz: o.capuz === true, cicatriz: o.cicatriz === true,
    idade: um(o.idade, IDADES, 'adulto'), feicao: um(o.feicao, FEICOES, 'forte'),
    animal: um(o.animal, ANIMAIS, 'lobo'),
  }
}

const atributos = (v: unknown) =>
  Object.fromEntries(ATRIBUTOS.map((a) => [a, num(obj(v)[a], 10, 1, 20)])) as Classe['atributos']

export function lerClasse(v: unknown): Classe {
  const o = obj(v)
  return {
    id: txt(o.id, 80) || novoId(), nome: txt(o.nome, 80) || 'Aventureiro', descricao: txt(o.descricao, 2000),
    positivos: lista(o.positivos, (x) => txt(x, 300), 3), negativos: lista(o.negativos, (x) => txt(x, 300), 3),
    atributos: atributos(o.atributos), dado: [6, 8, 10, 12].includes(o.dado as number) ? (o.dado as number) : 8,
    pericias: lista(o.pericias, (x) => txt(x, 40), 6).filter((x) => x in PERICIAS),
    habilidades: lista(o.habilidades, nomeado, 12), itens: lista(o.itens, nomeado, 12),
  }
}

function lerRolagem(v: unknown): Rolagem | undefined {
  if (!v) return undefined
  const o = obj(v)
  return {
    d20: num(o.d20, 10, 1, 20), bonus: num(o.bonus, 0, -10, 30), total: num(o.total, 10, -10, 60), cd: num(o.cd, 10, 1, 40),
    sucesso: o.sucesso === true, critico: o.critico === true, atributo: um(o.atributo, ATRIBUTOS, 'sab'),
    pericia: typeof o.pericia === 'string' && o.pericia in PERICIAS ? o.pericia : null,
  }
}

const lerMensagem = (v: unknown): Mensagem => {
  const o = obj(v)
  const avisos = lista(o.avisos, (x) => txt(x, 200), 20)
  const eventos = lista(o.eventos, (x) => txt(x, 200), 40)
  const falas = lista(o.falas, (x): Fala => ({ quem: txt(obj(x).quem, 80), inicio: txt(obj(x).inicio, 200) }), 12)
  const resumo = txt(o.resumo, 500)
  return {
    id: novoId(), autor: um(o.autor, ['mestre', 'jogador'] as const, 'mestre'), texto: txt(o.texto), rolagem: lerRolagem(o.rolagem), avisos: avisos.length ? avisos : undefined,
    ...(resumo && { resumo }), ...(eventos.length && { eventos }), ...(falas.length && { falas }),
  }
}

function lerPlano(v: unknown): Plano | undefined {
  const o = obj(v)
  const missoes = lista(o.missoes, (x) => ({ titulo: txt(obj(x).titulo, 120), secoes: lista(obj(x).secoes, (y) => txt(y, 200), 3), feita: obj(x).feita === true }), 8)
  return missoes.length ? { objetivo: txt(o.objetivo, 1000), missoes, necessarias: num(o.necessarias, 1, 1, missoes.length) } : undefined
}

function lerDiario(v: unknown): Diario {
  const o = obj(v)
  return {
    lugar: txt(o.lugar, 80), momento: txt(o.momento, 120), avanco: num(o.avanco, 0, 0, 1e5),
    missoes: lista(o.missoes, (x) => ({ titulo: txt(obj(x).titulo, 120), objetivo: txt(obj(x).objetivo, 400), situacao: um(obj(x).situacao, ['ativa', 'concluida', 'falhou'] as const, 'ativa') }), 80),
    pessoas: lista(o.pessoas, (x) => { const p = obj(x); return { nome: txt(p.nome, 80), descricao: txt(p.descricao, 400), fala: txt(p.fala, 200), relacao: txt(p.relacao, 200), situacao: um(p.situacao, ['vivo', 'morto', 'sumido'] as const, 'vivo'), lugar: txt(p.lugar, 120), retrato: imagem(p.retrato), laco: lacoValido(p.laco) } }, 80),
    lugares: lista(o.lugares, (x) => { const l = obj(x); return { nome: txt(l.nome, 80), descricao: txt(l.descricao, 240), x: num(l.x, 0, -1e5, 1e5), y: num(l.y, 0, -1e5, 1e5), ligacoes: lista(l.ligacoes, (y) => txt(y, 80), 80) } }, 80),
  }
}

function lerCombate(v: unknown): Combate | null {
  const o = obj(v)
  const inimigos = lista(o.inimigos, (x) => {
    const i = obj(x), pvMax = num(i.pvMax, 8, 1, 999)
    return { id: novoId(), nome: txt(i.nome, 80) || 'Inimigo', forca: um(i.forca, FORCAS, 'comum'), pvMax, pv: num(i.pv, pvMax, 0, pvMax), ca: num(i.ca, 12, 5, 30), ataque: num(i.ataque, 2, 0, 20), dano: num(i.dano, 6, 1, 20), extra: num(i.extra, 0, 0, 20) }
  }, 5)
  return inimigos.some((x) => x.pv > 0) ? { rodada: num(o.rodada, 1, 1, 999), inimigos } : null
}

const lerCapitulo = (v: unknown, i: number): Capitulo => {
  const o = obj(v)
  const plano = lerPlano(o.plano), mensagens = lista(o.mensagens, lerMensagem, 5000), h = obj(o.historia)
  return {
    n: i + 1, titulo: txt(o.titulo, 200), concluido: o.concluido === true, resumo: txt(o.resumo), mensagens,
    ...(plano && { plano }), ...(txt(h.texto) && { historia: { texto: txt(h.texto, 6000), ate: num(h.ate, 0, 0, mensagens.length) } }),
  }
}

const lerSecao = (v: unknown): Secao => { const o = obj(v); return { titulo: txt(o.titulo, 200), caminho: txt(o.caminho, 400), texto: txt(o.texto, 6000) } }

/** A aventura criada por IA que veio junto com a campanha, se houver. */
export function importarAventura(json: string): Livro | null {
  const o = obj(obj(JSON.parse(json)).aventura)
  const capitulos = lista(o.capitulos, (v) => ({ titulo: txt(obj(v).titulo, 200), secoes: lista(obj(v).secoes, lerSecao, 30) }), 12)
  if (!feitoPorIA(txt(o.id, 120)) || !capitulos.length) return null
  return { id: txt(o.id, 120), titulo: txt(o.titulo, 200), tipo: 'aventura', introducao: lista(o.introducao, lerSecao, 10), capitulos, apendices: [], tamanho: num(o.tamanho, 0, 0, 1e7) }
}

/** Reconstrói a campanha campo a campo: nada que não seja esperado entra no jogo. */
export function importar(json: string): Campanha {
  let raiz: Obj
  try { raiz = obj(JSON.parse(json)) } catch { throw new ArquivoInvalido('Este arquivo não é um JSON válido.') }
  if (raiz.formato !== FORMATO) throw new ArquivoInvalido('Este JSON não é uma campanha exportada pelo Vigésima.')
  if (raiz.versao !== 1) throw new ArquivoInvalido('Esta campanha veio de uma versão mais nova do jogo. Atualize a página e tente de novo.')
  const o = obj(raiz.campanha)
  const p = obj(o.personagem)
  const capitulos = lista(o.capitulos, lerCapitulo as (x: unknown) => Capitulo, 100).map((c, i) => ({ ...c, n: i + 1 }))
  if (!txt(p.nome) || !capitulos.length) throw new ArquivoInvalido('A campanha está incompleta: falta o personagem ou os capítulos.')

  const pvMax = num(p.pvMax, 10, 1, 999)
  const personagem: Personagem = {
    nome: txt(p.nome, 80), descricao: txt(p.descricao), motivacao: txt(p.motivacao), classe: lerClasse(p.classe),
    atributos: atributos(p.atributos), nivel: num(p.nivel, 1, 1, 20), pvMax, pv: num(p.pv, pvMax, 0, pvMax),
    ouro: num(p.ouro, 0, 0, 1e6), itens: lista(p.itens, nomeado, 200), tracos: lerTracos(p.tracos), retrato: imagem(p.retrato),
  }
  const morte = obj(o.morte)
  const combate = lerCombate(o.combate)
  const opcoes = lista(o.opcoes, (x) => normalizarOpcao(obj(x)), 6).filter((x) => x !== null)
  const base: Campanha = {
    id: txt(o.id, 80) || novoId(), nome: txt(o.nome, 120) || 'Campanha importada',
    aventuraId: txt(o.aventuraId, 120), aventuraTitulo: txt(o.aventuraTitulo, 200),
    criadaEm: num(o.criadaEm, Date.now(), 0, 1e14), jogadaEm: num(o.jogadaEm, Date.now(), 0, 1e14),
    grupo: um(o.grupo, ['solo', 'companheiros', 'animal'] as const, 'solo'), personagem,
    companheiros: lista(o.companheiros, (v): Companheiro => {
      const x = obj(v)
      const max = num(x.pvMax, 8, 1, 999)
      return { id: novoId(), tipo: um(x.tipo, ['aventureiro', 'animal'] as const, 'aventureiro'), nome: txt(x.nome, 80), descricao: txt(x.descricao), pvMax: max, pv: num(x.pv, max, 0, max), tracos: lerTracos(x.tracos), retrato: imagem(x.retrato), laco: lacoValido(x.laco) }
    }, 3),
    capitulos,
    opcoes, combate, diario: lerDiario(o.diario), ambiente: um(o.ambiente, AMBIENTES, 'silencio'), secoes: lista(o.secoes, (x) => txt(x, 200), 4),
    ...(typeof o.rev === 'number' && { rev: num(o.rev, 0, 0, 1e9) }),
    memorias: lista(o.memorias, (x) => txt(x, 500), 80), busca: lista(o.busca, (x) => txt(x, 80), 12),
    cena: num(o.cena, 0, 0, 100),
    morte: { sucessos: num(morte.sucessos, 0, 0, 3), falhas: num(morte.falhas, 0, 0, 3) },
    situacao: um(o.situacao, ['jogando', 'subir-nivel', 'entre-capitulos', 'fim', 'morto'] as const, 'jogando'),
  }
  // Os inimigos ganham novos números de identificação, então as ações de luta são refeitas.
  return combate && opcoes.length ? { ...base, opcoes: opcoesDeCombate(base, opcoes.filter((x) => x.acao === 'manobra')) } : base
}

/** O que fazer com um arquivo de uma campanha que já existe aqui. O que foi jogado nunca volta atrás. */
export function comparar(aqui: Campanha, arquivo: Campanha): 'avancou' | 'antigo' | 'outra' {
  const falas = (c: Campanha) => c.capitulos.flatMap((x) => x.mensagens.map((m) => m.autor + m.texto))
  const [a, b] = [falas(aqui), falas(arquivo)]
  const [menor, maior] = a.length <= b.length ? [a, b] : [b, a]
  if (!menor.every((t, i) => maior[i] === t)) return 'outra'
  return b.length > a.length || (b.length === a.length && (arquivo.rev ?? 0) > (aqui.rev ?? 0)) ? 'avancou' : 'antigo'
}
