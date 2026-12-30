import type { Campanha, Capitulo, Classe, Companheiro, Mensagem, Nomeado, Personagem, Rolagem, Tracos } from '../tipos'
import { ANIMAIS, ATRIBUTOS, BARBAS, CABELOS, CORES_CABELO, CORES_OLHOS, ESPECIES, PELES, TRAJES } from '../tipos'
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
  return { id: novoId(), autor: um(o.autor, ['mestre', 'jogador'] as const, 'mestre'), texto: txt(o.texto), rolagem: lerRolagem(o.rolagem), avisos: avisos.length ? avisos : undefined }
}

const lerCapitulo = (v: unknown, i: number): Capitulo => {
  const o = obj(v)
  return { n: i + 1, titulo: txt(o.titulo, 200), concluido: o.concluido === true, resumo: txt(o.resumo), mensagens: lista(o.mensagens, lerMensagem, 5000) }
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
  return {
    id: txt(o.id, 80) || novoId(), nome: txt(o.nome, 120) || 'Campanha importada',
    aventuraId: txt(o.aventuraId, 120), aventuraTitulo: txt(o.aventuraTitulo, 200),
    criadaEm: num(o.criadaEm, Date.now(), 0, 1e14), jogadaEm: num(o.jogadaEm, Date.now(), 0, 1e14),
    grupo: um(o.grupo, ['solo', 'companheiros', 'animal'] as const, 'solo'), personagem,
    companheiros: lista(o.companheiros, (v): Companheiro => {
      const x = obj(v)
      const max = num(x.pvMax, 8, 1, 999)
      return { id: novoId(), tipo: um(x.tipo, ['aventureiro', 'animal'] as const, 'aventureiro'), nome: txt(x.nome, 80), descricao: txt(x.descricao), pvMax: max, pv: num(x.pv, max, 0, max), tracos: lerTracos(x.tracos), retrato: imagem(x.retrato) }
    }, 3),
    capitulos,
    opcoes: lista(o.opcoes, (x) => normalizarOpcao(obj(x)), 3).filter((x) => x !== null),
    memorias: lista(o.memorias, (x) => txt(x, 500), 40), busca: lista(o.busca, (x) => txt(x, 80), 8),
    cena: num(o.cena, 0, 0, 100),
    morte: { sucessos: num(morte.sucessos, 0, 0, 3), falhas: num(morte.falhas, 0, 0, 3) },
    situacao: um(o.situacao, ['jogando', 'subir-nivel', 'entre-capitulos', 'fim', 'morto'] as const, 'jogando'),
  }
}
