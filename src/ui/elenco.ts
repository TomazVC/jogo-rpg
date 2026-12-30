import type { Campanha, Tracos } from '../tipos'
import { citaCabelo, corPerto, feicaoDita, tracosDeTexto } from '../motor/tracos'
import alaude from '../arte/alaude.webp'
import auren from '../arte/auren.webp'
import bolsa from '../arte/bolsa.webp'
import dragao from '../arte/dragao.webp'
import espada from '../arte/espada.webp'
import flor from '../arte/flor.webp'
import ana from '../arte/ana.webp'
import anaoCalvo from '../arte/anao-calvo.webp'
import anaoRuivo from '../arte/anao-ruivo.webp'
import cao from '../arte/cao.webp'
import cavalo from '../arte/cavalo.webp'
import elfaGelo from '../arte/elfa-gelo.webp'
import elfaLoira from '../arte/elfa-loira.webp'
import elfoMoreno from '../arte/elfo-moreno.webp'
import elfoRuivo from '../arte/elfo-ruivo.webp'
import falcao from '../arte/falcao.webp'
import gato from '../arte/gato.webp'
import gnoma from '../arte/gnoma.webp'
import lobo from '../arte/lobo.webp'
import meioelfa from '../arte/meioelfa.webp'
import meioelfo from '../arte/meioelfo.webp'
import pequenina from '../arte/pequenina.webp'
import pequenino from '../arte/pequenino.webp'
import urso from '../arte/urso.webp'
import type { NomeIcone } from '../arte/icones'
import lanterna from '../arte/lanterna.webp'
import lio from '../arte/lio.webp'
import nara from '../arte/nara.webp'
import pocao from '../arte/pocao.webp'
import sol from '../arte/sol.webp'

/** Uma imagem pintada do jogo. x e y dizem onde está o rosto, zoom quanto aproximar no arco e forma a altura pela largura. */
export interface Cara { id: string; img: string; fundo: string; x: number; y: number; zoom: number; forma: number }
/** idade vazia quer dizer que não é velho. */
type Perfil = Pick<Tracos, 'especie' | 'feicao'> & { peles: Tracos['pele'][]; cabelos: Tracos['corCabelo'][]; idade?: 'velho' | 'qualquer'; barba?: true; calvo?: true }

/** Para aumentar a coleção, junte a imagem em src/arte e uma linha aqui. */
const GENTE: (Cara & { perfil: Perfil })[] = [
  { id: 'ruiva', img: nara, fundo: '#c9b392', x: 0.52, y: 0.22, zoom: 1.9, forma: 807 / 675, perfil: { especie: 'humano', feicao: 'suave', peles: ['clara', 'media'], cabelos: ['ruivo'] } },
  { id: 'moreno', img: lio, fundo: '#baa4d4', x: 0.42, y: 0.22, zoom: 1.9, forma: 673 / 617, perfil: { especie: 'humano', feicao: 'forte', peles: ['clara', 'media'], cabelos: ['castanho', 'preto'] } },
  { id: 'grisalho', img: auren, fundo: '#e3bd86', x: 0.6, y: 0.22, zoom: 1.5, forma: 634 / 461, perfil: { especie: 'humano', feicao: 'forte', peles: ['escura', 'media'], cabelos: ['grisalho', 'branco'], idade: 'velho', barba: true } },
  { id: 'elfa-loira', img: elfaLoira, fundo: '#83b9db', x: 0.54, y: 0.29, zoom: 1.85, forma: 465 / 450, perfil: { especie: 'elfo', feicao: 'suave', peles: ['clara', 'media'], cabelos: ['loiro'] } },
  { id: 'elfo-moreno', img: elfoMoreno, fundo: '#e3bd86', x: 0.60, y: 0.25, zoom: 1.81, forma: 476 / 441, perfil: { especie: 'elfo', feicao: 'forte', peles: ['escura', 'media'], cabelos: ['preto'] } },
  { id: 'elfa-gelo', img: elfaGelo, fundo: '#8189b5', x: 0.56, y: 0.24, zoom: 1.75, forma: 471 / 449, perfil: { especie: 'elfo', feicao: 'suave', peles: ['azul', 'cinza'], cabelos: ['branco', 'grisalho'], idade: 'qualquer' } },
  { id: 'elfo-ruivo', img: elfoRuivo, fundo: '#c9b392', x: 0.50, y: 0.24, zoom: 1.70, forma: 466 / 437, perfil: { especie: 'elfo', feicao: 'forte', peles: ['clara', 'media'], cabelos: ['ruivo'] } },
  { id: 'meioelfa', img: meioelfa, fundo: '#e3bd86', x: 0.53, y: 0.26, zoom: 1.65, forma: 473 / 422, perfil: { especie: 'elfo', feicao: 'suave', peles: ['clara', 'media'], cabelos: ['castanho'] } },
  { id: 'meioelfo', img: meioelfo, fundo: '#83b9db', x: 0.53, y: 0.24, zoom: 1.67, forma: 478 / 449, perfil: { especie: 'elfo', feicao: 'forte', peles: ['clara', 'media'], cabelos: ['grisalho'], idade: 'velho', barba: true } },
  { id: 'anao-ruivo', img: anaoRuivo, fundo: '#e3bd86', x: 0.64, y: 0.27, zoom: 1.54, forma: 445 / 473, perfil: { especie: 'anao', feicao: 'forte', peles: ['clara', 'media'], cabelos: ['ruivo'], idade: 'qualquer', barba: true } },
  { id: 'ana', img: ana, fundo: '#baa4d4', x: 0.55, y: 0.23, zoom: 1.59, forma: 450 / 449, perfil: { especie: 'anao', feicao: 'suave', peles: ['clara', 'media'], cabelos: ['grisalho'], idade: 'qualquer' } },
  { id: 'anao-calvo', img: anaoCalvo, fundo: '#e3bd86', x: 0.58, y: 0.25, zoom: 1.54, forma: 438 / 454, perfil: { especie: 'anao', feicao: 'forte', peles: ['escura', 'media'], cabelos: ['preto'], barba: true, calvo: true } },
  { id: 'pequenina', img: pequenina, fundo: '#83b9db', x: 0.58, y: 0.28, zoom: 1.43, forma: 456 / 403, perfil: { especie: 'pequenino', feicao: 'suave', peles: ['clara', 'media'], cabelos: ['castanho'] } },
  { id: 'pequenino', img: pequenino, fundo: '#c9b392', x: 0.48, y: 0.29, zoom: 1.49, forma: 455 / 438, perfil: { especie: 'pequenino', feicao: 'forte', peles: ['clara', 'media'], cabelos: ['loiro'] } },
  { id: 'gnoma', img: gnoma, fundo: '#83b9db', x: 0.62, y: 0.30, zoom: 1.30, forma: 446 / 384, perfil: { especie: 'pequenino', feicao: 'suave', peles: ['clara', 'media'], cabelos: ['branco', 'grisalho'], idade: 'velho' } },
]
const DRAGAO: Cara = { id: 'dragao', img: dragao, fundo: '#83b9db', x: 0.4, y: 0.42, zoom: 1.25, forma: 366 / 300 }
const BICHOS: (Cara & { nome: string; cores: Tracos['corCabelo'][] })[] = [
  { id: 'lobo', img: lobo, fundo: '#baa4d4', x: 0.65, y: 0.27, zoom: 1.17, forma: 472 / 361, nome: 'lob[oa]', cores: ['grisalho'] },
  { id: 'urso', img: urso, fundo: '#83b9db', x: 0.58, y: 0.24, zoom: 1.22, forma: 444 / 424, nome: 'urs[oa]', cores: ['castanho'] },
  { id: 'gato', img: gato, fundo: '#e3bd86', x: 0.45, y: 0.27, zoom: 1.15, forma: 471 / 308, nome: 'gat[oa]', cores: ['preto'] },
  { id: 'falcao', img: falcao, fundo: '#e3bd86', x: 0.72, y: 0.15, zoom: 1.47, forma: 452 / 378, nome: 'falcao|gaviao', cores: ['grisalho', 'azul'] },
  { id: 'cavalo', img: cavalo, fundo: '#83b9db', x: 0.67, y: 0.36, zoom: 1.17, forma: 476 / 435, nome: 'caval[oa]|egua|corcel', cores: ['castanho', 'ruivo'] },
  { id: 'cao', img: cao, fundo: '#83b9db', x: 0.61, y: 0.26, zoom: 1.15, forma: 454 / 397, nome: 'cao|cachorr[oa]|cadela|sabujo', cores: ['castanho', 'ruivo'] },
]
/** A silhueta de quem ainda não tem retrato. */
export const SOMBRAS = { suave: nara, forte: lio } as const

const serve = (p: Perfil, t: Tracos) => p.especie === t.especie && p.feicao === t.feicao && p.peles.includes(t.pele) && p.cabelos.includes(t.corCabelo)
  && (p.idade === 'qualquer' || (p.idade === 'velho') === (t.idade === 'velho')) && !!p.calvo === (t.cabelo === 'raspado')
  // Todo anão tem barba, a menos que a descrição negue.
  && (p.barba ? t.barba !== 'nenhuma' || p.especie !== 'anao' : t.barba === 'nenhuma')

/** O retrato da coleção que combina com a descrição. Sem um que combine, devolve nada: um rosto errado é pior que nenhum. */
export const caraDe = (t: Tracos, usadas: ReadonlySet<string> = new Set()): Cara | undefined => GENTE.find((g) => !usadas.has(g.id) && serve(g.perfil, t))

const semAcento = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
/** O bicho citado primeiro, se a cor dita for a da pintura ou se nenhuma cor for dita. */
export function bichoDe(texto: string, usadas: ReadonlySet<string> = new Set()): Cara | undefined {
  const t = semAcento(texto), onde = (nome: string) => t.search(new RegExp(`\\b(?:${nome})\\b`))
  const b = BICHOS.filter((x) => onde(x.nome) >= 0).sort((a, c) => onde(a.nome) - onde(c.nome))[0]
  if (!b || usadas.has(b.id)) return
  const cor = corPerto(t, `\\b(?:${b.nome})\\b|pel[oa]|pelagem|penas|plumagem`)
  return !cor || b.cores.includes(cor) ? b : undefined
}
export const criatura = (texto: string): Cara | undefined => (/(?<!de |do )\bdrag(?:ao|oa)\b(?!.*(?:vermelh|verd|pret|negr|azul))/.test(semAcento(texto)) ? DRAGAO : undefined)

/** "Um lobo cinzento" é um bicho. "Um homem que cria lobos", não. */
const BICHO_NA_FRENTE = new RegExp(`^(?:uma? |[oa] )?(?:(?:velh|jovem|grande|enorme|pequen)\\w* )?(?:${BICHOS.map((b) => b.nome).join('|')})\\b`)

export interface Rosto { nome: string; imagem?: string; cara?: Cara; animal: boolean; feicao?: Tracos['feicao'] }
export interface Elenco { heroi: Rosto; companheiros: Rosto[]; pessoas: Rosto[] }

/** O rosto de cada um na campanha. Duas pessoas nunca dividem o mesmo. */
export function elencoDe(c: Campanha): Elenco {
  const usadas = new Set<string>()
  const rosto = (nome: string, t: Tracos, imagem: string | undefined, animal: boolean, texto: string, vale = true): Rosto => {
    // Campanhas antigas davam a todo elfo o mesmo rosto: o que a descrição diz com todas as letras vale mais.
    t = { ...t, feicao: feicaoDita(texto) ?? t.feicao }
    const cara = imagem || !vale ? undefined : animal ? bichoDe(texto, usadas) : caraDe(t, usadas)
    if (cara) usadas.add(cara.id)
    return { nome, imagem, cara, animal, feicao: t.feicao }
  }
  return {
    heroi: rosto(c.personagem.nome, c.personagem.tracos, c.personagem.retrato, false, c.personagem.descricao),
    companheiros: c.companheiros.map((x) => rosto(x.nome, x.tracos, x.retrato, x.tipo === 'animal', x.descricao)),
    // De quem aparece na história, só vale o que o mestre descreveu.
    pessoas: c.diario.pessoas.map((x) => {
      const texto = `${x.descricao} ${x.nome}`, fera = x.retrato ? undefined : criatura(texto) ?? (BICHO_NA_FRENTE.test(semAcento(x.descricao)) ? bichoDe(x.descricao, usadas) : undefined)
      if (fera) usadas.add(fera.id)
      return fera ? { nome: x.nome, cara: fera, animal: true } : rosto(x.nome, tracosDeTexto(texto), x.retrato, false, x.descricao, citaCabelo(x.descricao))
    }),
  }
}

/** A figura de um item: pintada quando existe, ícone quando não. */
const ITENS: [RegExp, { img: string } | { icone: NomeIcone }][] = [
  [/espada|sabre|cimitarra|rapieira|florete|punhal|adaga|faca|lamina/, { img: espada }],
  [/pocao|frasco|elixir|antidoto|vidro|tinta/, { img: pocao }],
  [/lanterna|lampiao|lamparina/, { img: lanterna }],
  [/alaude|violao|lira|harpa|bandolim|instrumento/, { img: alaude }],
  [/simbolo sagrado|amuleto|selo|medalh|insignia|broche|talisma/, { img: sol }],
  [/flor|erva|planta|raiz/, { img: flor }],
  [/bolsa|mochila|saco|alforje|kit|pacote|estojo/, { img: bolsa }],
  [/escudo/, { icone: 'escudo' }], [/cota|armadura|couraca|tunica|manto|capa|roupa|peles/, { icone: 'cota' }], [/bota|sapato/, { icone: 'bota' }],
  [/corda|corrente|gancho/, { icone: 'corda' }], [/livro|grimorio|diario|tomo/, { icone: 'livro' }], [/mapa/, { icone: 'mapa' }], [/carta|pergaminho|bilhete|contrato/, { icone: 'missoes' }],
  [/tocha|vela|isqueiro|pederneira/, { icone: 'fogo' }], [/chave|cadeado|gazua/, { icone: 'cadeado' }], [/moeda|ouro|joia|anel|gema/, { icone: 'ouro' }],
  [/apito|osso|garra|dente|presa/, { icone: 'pata' }], [/pena|pluma/, { icone: 'pena' }], [/machado|martelo|lanca|maca|arco|flecha|besta|bordao|cajado|clava|foice|tridente|arma/, { icone: 'punho' }],
]
export const figuraDoItem = (nome: string) => ITENS.find(([re]) => re.test(semAcento(nome)))?.[1] ?? { icone: 'mochila' as NomeIcone }

const HABILIDADES: [RegExp, NomeIcone][] = [
  [/cura|vida|folego|recuper|medic/, 'vida'], [/fogo|chama|fulgor|raio|magia|feitico|arcan/, 'fogo'], [/animal|fera|forma|lobo|selvagem/, 'pata'], [/defes|proteg|escudo|resist|armadura/, 'escudo'],
  [/sombra|furtiv|esconde|noite/, 'lua'], [/luz|sagrad|divin|fe\b|benc/, 'sol'], [/voz|cancao|palavra|inspir|convenc|music/, 'fala'], [/olho|perceb|ver\b|marca|rastre|visao/, 'olho'], [/livro|estud|conhec/, 'livro'], [/mov|agil|salt|veloc|esquiv/, 'bota'], [/golpe|ataque|arma|dano/, 'espada'],
]
export const iconeDaHabilidade = (h: { nome: string; descricao: string }): NomeIcone => HABILIDADES.find(([re]) => re.test(semAcento(h.nome)))?.[1] ?? HABILIDADES.find(([re]) => re.test(semAcento(h.descricao)))?.[1] ?? 'punho'

const PERICIA: Record<string, NomeIcone> = {
  Atletismo: 'punho', Acrobacia: 'bota', Furtividade: 'lua', Prestidigitação: 'cadeado', Arcanismo: 'fogo', História: 'livro', Investigação: 'olho', Natureza: 'pata', Religião: 'sol',
  'Lidar com Animais': 'pata', Intuição: 'olho', Medicina: 'pocao', Percepção: 'olho', Sobrevivência: 'fogo', Atuação: 'fala', Enganação: 'fala', Intimidação: 'fala', Persuasão: 'fala',
}
const ATRIBUTO: Record<string, NomeIcone> = { for: 'punho', des: 'bota', con: 'escudo', int: 'livro', sab: 'olho', car: 'fala' }
const ACAO: Record<string, NomeIcone> = { atacar: 'espada', defender: 'escudo', fugir: 'bota' }
export const iconeDaOpcao = (o: { atributo: string; pericia: string | null; acao?: string }): NomeIcone => ACAO[o.acao ?? ''] ?? PERICIA[o.pericia ?? ''] ?? ATRIBUTO[o.atributo]
