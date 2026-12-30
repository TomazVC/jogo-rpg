import type { Campanha, Tracos } from '../tipos'
import { diarioVazio } from './diario'

const acha = <T extends string>(t: string, regras: [T, RegExp][], padrao: T): T => regras.find(([, re]) => re.test(t))?.[0] ?? padrao

const TONS: [Tracos['corCabelo'], RegExp][] = [['loiro', /\b(?:loir|dourad)/], ['ruivo', /\b(?:ruiv|vermelh)/], ['grisalho', /\b(?:grisalh|cinz)/], ['branco', /\b(?:branc|prat)/], ['azul', /\bazu/], ['preto', /\b(?:pret|negr|escur)/], ['castanho', /\b(?:castanh|marrom|marron)/]]
/** A cor mais próxima da palavra: em "cabelo grisalho e xale vermelho", vale a primeira. */
export function corPerto(t: string, parte: string): Tracos['corCabelo'] | undefined {
  for (const [trecho] of t.matchAll(new RegExp(`(?:${parte})[^.,;]{0,30}`, 'g'))) {
    const achadas = TONS.map(([nome, re]) => ({ nome, em: trecho.search(re) })).filter((x) => x.em >= 0).sort((a, b) => a.em - b.em)
    if (achadas.length) return achadas[0].nome
  }
}

const CABELO = 'cabel|madeix|tranc|barba|pel[oa]'
const semAcento = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
/** A descrição diz a cor do cabelo? Sem isso, qualquer rosto seria um palpite. */
export const citaCabelo = (descricao: string) => { const t = semAcento(descricao); return !!corPerto(t, CABELO) || /\b(?:loir|ruiv|grisalh)/.test(t) }

const ELA = 'mulher|garota|menina|moca|senhora|velha|idosa|elfa|humana|gnoma|pequenina|guerreira|maga|feiticeira|bruxa|ladina|barda|paladina|cacadora|arqueira|barbara|patrulheira|monja|draconata|orca'
const ELE = 'homem|rapaz|garoto|menino|senhor|velho|idoso|elfo|humano|gnomo|pequenino|guerreiro|mago|feiticeiro|bruxo|ladino|bardo|paladino|cacador|arqueiro|barbaro|patrulheiro|monge|draconato'
/** Anão e anã com til valem sempre. Sem til, "ana" só em minúscula: "Ana" é nome de gente. */
const ANAO = /(?<!\p{L})(?:[Aa]n[ãÃõÕ]\p{L}*|AN[ÃÕ]\p{L}*|[Aa]nao|[Aa]noes|ana)(?!\p{L})/u
const ANA = /(?<!\p{L})(?:[Aa]n[ãÃ]s?|ANÃS?|ana)(?!\p{L})/u
/** Feição dita com todas as letras. A primeira palavra vale: em "um guerreiro que ama uma elfa", é a do guerreiro. */
export function feicaoDita(descricao: string): Tracos['feicao'] | undefined {
  const inteira = descricao.normalize('NFC'), t = semAcento(descricao)
  const em = (re: RegExp, x = t) => { const i = x.search(re); return i < 0 ? Infinity : i }
  const ana = em(ANA, inteira), ela = Math.min(ana, em(new RegExp(`\\b(?:${ELA})\\b`))), ele = Math.min(em(new RegExp(`\\b(?:${ELE})\\b`)), ana === em(ANAO, inteira) ? Infinity : em(ANAO, inteira))
  return ela === ele ? undefined : ela < ele ? 'suave' : 'forte'
}

/** Lê a descrição escrita pelo jogador e escolhe os traços do retrato. */
export function tracosDeTexto(descricao: string, classe = ''): Tracos {
  const t = semAcento(descricao), c = semAcento(classe)
  const anao = ANAO.test(descricao.normalize('NFC'))
  const especie = anao && !/\belf/.test(t) ? 'anao' : acha(t, [
    ['elfo', /\belf|orelhas pontudas/], ['pequenino', /halfling|pequenin|gnom/],
    ['orc', /\borc|\bogr|presas/], ['infernal', /tiefling|chifre|infernal|demoni/], ['draconico', /draconat|draconic|escamas|dragao/],
  ], 'humano')
  const semente = [...t].reduce((a, x) => (a * 31 + x.charCodeAt(0)) >>> 0, 7)
  const sorteio = <T,>(xs: T[]) => xs[semente % xs.length]
  const cor = (parte: string, tom: string) => new RegExp(`(?:${parte})[^.,;]{0,30}\\b(?:${tom})`).test(t)
  return {
    especie,
    pele: acha(t, [
      ['escura', /pele (?:\w+ )?(?:negra|escura|preta|retinta)|\bnegr[oa]\b/], ['clara', /pele (?:\w+ )?(?:clara|palida|branca)|\bpalid/],
      ['media', /pele (?:\w+ )?(?:morena|parda|bronze|oliva)|\bmoren/], ['verde', /pele (?:\w+ )?(?:verde|esverdeada)|escamas verdes/],
      ['vermelha', /pele (?:\w+ )?(?:vermelha|rubra)|escamas vermelhas/], ['azul', /pele (?:\w+ )?(?:azul|azulada)|escamas azuis/], ['cinza', /pele (?:\w+ )?(?:cinza|acinzentada)/],
    ], especie === 'orc' ? 'verde' : especie === 'infernal' ? 'vermelha' : especie === 'draconico' ? 'azul' : 'media'),
    cabelo: acha(t, [['raspado', /careca|calv|raspad/], ['trancas', /tranc|dread/], ['crespo', /cresp|cachead|black power|afro/], ['longo', /cabelos? (?:\w+ ){0,3}(?:longo|comprid)|longos cabelos/]], sorteio(['curto', 'longo', 'curto'])),
    corCabelo: corPerto(t, CABELO) ?? (/\bloir/.test(t) ? 'loiro' : /\bruiv/.test(t) ? 'ruivo' : /grisalh/.test(t) ? 'grisalho' : sorteio(['preto', 'castanho', 'castanho', 'preto', 'loiro'])),
    olhos: cor('olh', 'azu') ? 'azuis' : cor('olh', 'verd') ? 'verdes' : cor('olh', 'dourad|amarel|mel') ? 'dourados'
      : cor('olh', 'vermelh') || especie === 'infernal' ? 'vermelhos' : cor('olh', 'cinz|prat') ? 'cinzentos' : 'castanhos',
    barba: /sem barba|imberbe/.test(t) ? 'nenhuma' : /barba (?:\w+ )?(?:longa|comprida|trancada|cheia)|barbud/.test(t) || (especie === 'anao' && !/\bana\b|mulher/.test(t)) ? 'longa' : /barba|bigode|cavanhaque/.test(t) ? 'curta' : 'nenhuma',
    traje: acha(`${t} ${c}`, [['peles', /barbar|druid|peles\b|selvagem/], ['placas', /guerreir|paladin|clerig|armadura|cavaleir|soldad/], ['manto', /mag[oa]\b|feiticeir|brux|manto|tunica|monge/]], 'couro'),
    idade: /\bvelh[oa]|idos[oa]|\banci|grisalh|enrugad|rugas|vetera[mn]/.test(t) ? 'velho' : /\bjovem|menin[oa]|adolescent|garot/.test(t) ? 'jovem' : 'adulto',
    feicao: feicaoDita(descricao) ?? (/barb(?:a|ud)|bigode|anguloso/.test(t) ? 'forte' : /\buma (?:\w+ )?(?:elfa|anã|ana|humana|mulher|guerreira|garota|menina|jovem|maga|feiticeira|bruxa|ladina|druida|barda|paladina|clériga|cacadora|arqueira|orc|tiefling|halfling)|mulher|\belfa|garota|menina|delicad/.test(t) || especie === 'elfo' ? 'suave' : 'forte'),
    capuz: /capuz|encapuzad/.test(t) || (/\bladin/.test(c) && semente % 2 === 0),
    cicatriz: /cicatriz/.test(t),
    animal: acha(t, [['urso', /\burs/], ['felino', /gat|felin|pantera|tigre|lince|leao|leoa|onca|jaguar/], ['raposa', /raposa/], ['ave', /\bave\b|passar|falc|coruj|corvo|aguia|gaviao|papagai/]], 'lobo'),
  }
}

/** Campanhas de versões anteriores ganham o que faltava: diário, combate e traços lidos da descrição. */
export function completarCampanha(c: Campanha): Campanha {
  const completo = <T extends { tracos: Tracos; descricao: string }>(x: T): T => {
    if (x.tracos.feicao) return x
    const { idade, feicao } = tracosDeTexto(x.descricao)
    return { ...x, tracos: { ...x.tracos, idade, feicao } }
  }
  return { ...c, diario: c.diario ?? diarioVazio(), combate: c.combate ?? null, secoes: c.secoes ?? [], ambiente: c.ambiente ?? 'silencio', personagem: completo(c.personagem), companheiros: c.companheiros.map(completo) }
}
