import type { Tracos } from '../tipos'

const acha = <T extends string>(t: string, regras: [T, RegExp][], padrao: T): T => regras.find(([, re]) => re.test(t))?.[0] ?? padrao

/** Lê a descrição escrita pelo jogador e escolhe os traços do retrato. */
export function tracosDeTexto(descricao: string, classe = ''): Tracos {
  const t = descricao.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const c = classe.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const especie = acha(t, [
    ['elfo', /\belf|orelhas pontudas/], ['anao', /\bana[os]?\b|\banoe?s\b/], ['pequenino', /halfling|pequenin|gnom/],
    ['orc', /\borc|\bogr|presas/], ['infernal', /tiefling|chifre|infernal|demoni/], ['draconico', /draconat|draconic|escamas|dragao/],
  ], 'humano')
  const semente = [...t].reduce((a, x) => (a * 31 + x.charCodeAt(0)) >>> 0, 7)
  const sorteio = <T,>(xs: T[]) => xs[semente % xs.length]
  const cor = (parte: string, tom: string) => new RegExp(`(?:${parte})[^.,;]{0,30}\\b(?:${tom})`).test(t)
  const cab = 'cabel|madeix|tranc|barba|pel[oa]'
  return {
    especie,
    pele: acha(t, [
      ['escura', /pele (?:\w+ )?(?:negra|escura|preta|retinta)|\bnegr[oa]\b/], ['clara', /pele (?:\w+ )?(?:clara|palida|branca)|\bpalid/],
      ['media', /pele (?:\w+ )?(?:morena|parda|bronze|oliva)|\bmoren/], ['verde', /pele (?:\w+ )?(?:verde|esverdeada)|escamas verdes/],
      ['vermelha', /pele (?:\w+ )?(?:vermelha|rubra)|escamas vermelhas/], ['azul', /pele (?:\w+ )?(?:azul|azulada)|escamas azuis/], ['cinza', /pele (?:\w+ )?(?:cinza|acinzentada)/],
    ], especie === 'orc' ? 'verde' : especie === 'infernal' ? 'vermelha' : especie === 'draconico' ? 'azul' : sorteio(['clara', 'media', 'escura'])),
    cabelo: acha(t, [['raspado', /careca|calv|raspad/], ['trancas', /tranc|dread/], ['crespo', /cresp|cachead|black power|afro/], ['longo', /cabelos? (?:\w+ ){0,3}(?:longo|comprid)|longos cabelos/]], sorteio(['curto', 'longo', 'curto'])),
    corCabelo: cor(cab, 'loir|dourad') || /\bloir/.test(t) ? 'loiro' : cor(cab, 'ruiv|vermelh') || /\bruiv/.test(t) ? 'ruivo'
      : cor(cab, 'grisalh|cinz') || /grisalh/.test(t) ? 'grisalho' : cor(cab, 'branc|prat') ? 'branco' : cor(cab, 'azu') ? 'azul'
      : cor(cab, 'pret|negr|escur') ? 'preto' : cor(cab, 'castanh|marrom|marron') ? 'castanho' : sorteio(['preto', 'castanho', 'castanho', 'preto', 'loiro']),
    olhos: cor('olh', 'azu') ? 'azuis' : cor('olh', 'verd') ? 'verdes' : cor('olh', 'dourad|amarel|mel') ? 'dourados'
      : cor('olh', 'vermelh') || especie === 'infernal' ? 'vermelhos' : cor('olh', 'cinz|prat') ? 'cinzentos' : 'castanhos',
    barba: /sem barba|imberbe/.test(t) ? 'nenhuma' : /barba (?:\w+ )?(?:longa|comprida|trancada|cheia)|barbud/.test(t) || (especie === 'anao' && !/\bana\b|mulher/.test(t)) ? 'longa' : /barba|bigode|cavanhaque/.test(t) ? 'curta' : 'nenhuma',
    traje: acha(`${t} ${c}`, [['peles', /barbar|druid|peles\b|selvagem/], ['placas', /guerreir|paladin|clerig|armadura|cavaleir|soldad/], ['manto', /mag[oa]\b|feiticeir|brux|manto|tunica|monge/]], 'couro'),
    capuz: /capuz|encapuzad/.test(t) || (/\bladin/.test(c) && semente % 2 === 0),
    cicatriz: /cicatriz/.test(t),
    animal: acha(t, [['urso', /\burs/], ['felino', /gat|felin|pantera|tigre|lince|leao|leoa|onca|jaguar/], ['raposa', /raposa/], ['ave', /\bave\b|passar|falc|coruj|corvo|aguia|gaviao|papagai/]], 'lobo'),
  }
}
