import type { Campanha, Tracos } from '../tipos'
import { citaCabelo, tracosDeTexto } from '../motor/tracos'
import alaude from '../arte/alaude.webp'
import auren from '../arte/auren.webp'
import bolsa from '../arte/bolsa.webp'
import dragao from '../arte/dragao.webp'
import espada from '../arte/espada.webp'
import flor from '../arte/flor.webp'
import type { NomeIcone } from '../arte/icones'
import lanterna from '../arte/lanterna.webp'
import lio from '../arte/lio.webp'
import nara from '../arte/nara.webp'
import pocao from '../arte/pocao.webp'
import sol from '../arte/sol.webp'

/** Uma imagem pintada do jogo. x e y dizem onde está o rosto, zoom quanto aproximar no arco e forma a altura pela largura. */
export interface Cara { id: string; img: string; fundo: string; x: number; y: number; zoom: number; forma: number }
type Perfil = Pick<Tracos, 'especie' | 'feicao' | 'pele'> & { velho: boolean; barba: boolean; cabelos: Tracos['corCabelo'][] }

/** Para aumentar a coleção, junte a imagem em src/arte e uma linha aqui. */
const GENTE: (Cara & { perfil: Perfil })[] = [
  { id: 'ruiva', img: nara, fundo: '#c9b392', x: 0.52, y: 0.22, zoom: 1.9, forma: 807 / 675, perfil: { especie: 'humano', feicao: 'suave', pele: 'clara', velho: false, barba: false, cabelos: ['ruivo'] } },
  { id: 'moreno', img: lio, fundo: '#baa4d4', x: 0.42, y: 0.22, zoom: 1.9, forma: 673 / 617, perfil: { especie: 'humano', feicao: 'forte', pele: 'clara', velho: false, barba: false, cabelos: ['castanho', 'preto'] } },
  { id: 'grisalho', img: auren, fundo: '#e3bd86', x: 0.6, y: 0.22, zoom: 1.5, forma: 634 / 461, perfil: { especie: 'humano', feicao: 'forte', pele: 'escura', velho: true, barba: true, cabelos: ['grisalho', 'branco'] } },
]
const DRAGAO: Cara = { id: 'dragao', img: dragao, fundo: '#83b9db', x: 0.4, y: 0.42, zoom: 1.25, forma: 366 / 300 }
/** A silhueta de quem ainda não tem retrato. */
export const SOMBRAS = { suave: nara, forte: lio } as const

const PELES = ['clara', 'media', 'escura']
const serve = (p: Perfil, t: Tracos) => p.especie === t.especie && p.feicao === t.feicao && p.velho === (t.idade === 'velho') && p.cabelos.includes(t.corCabelo)
  && (p.barba || t.barba === 'nenhuma') && Math.abs(PELES.indexOf(p.pele) - PELES.indexOf(t.pele)) <= 1

/** O retrato da coleção que combina com a descrição. Sem um que combine, devolve nada: um rosto errado é pior que nenhum. */
export const caraDe = (t: Tracos, animal = false, usadas: ReadonlySet<string> = new Set()): Cara | undefined =>
  animal ? undefined : GENTE.find((g) => !usadas.has(g.id) && serve(g.perfil, t))

const semAcento = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
export const criatura = (texto: string): Cara | undefined => (/(?<!de |do )\bdrag(?:ao|oa)\b(?!.*(?:vermelh|verd|pret|negr|azul))/.test(semAcento(texto)) ? DRAGAO : undefined)

export interface Rosto { nome: string; imagem?: string; cara?: Cara; animal: boolean; feicao?: Tracos['feicao'] }
export interface Elenco { heroi: Rosto; companheiros: Rosto[]; pessoas: Rosto[] }

/** O rosto de cada um na campanha. Duas pessoas nunca dividem o mesmo. */
export function elencoDe(c: Campanha): Elenco {
  const usadas = new Set<string>()
  const rosto = (nome: string, t: Tracos, imagem: string | undefined, animal: boolean, vale = true): Rosto => {
    const cara = imagem || !vale ? undefined : caraDe(t, animal, usadas)
    if (cara) usadas.add(cara.id)
    return { nome, imagem, cara, animal, feicao: t.feicao }
  }
  return {
    heroi: rosto(c.personagem.nome, c.personagem.tracos, c.personagem.retrato, false),
    companheiros: c.companheiros.map((x) => rosto(x.nome, x.tracos, x.retrato, x.tipo === 'animal')),
    // De quem aparece na história, só vale o que o mestre descreveu.
    pessoas: c.diario.pessoas.map((x) => {
      const texto = `${x.descricao} ${x.nome}`, fera = x.retrato ? undefined : criatura(texto)
      return fera ? { nome: x.nome, cara: fera, animal: true } : rosto(x.nome, tracosDeTexto(texto), x.retrato, false, citaCabelo(x.descricao))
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
