import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import type { Campanha, Rascunho, Turno } from '../tipos'
import { campoParcial } from '../ia/cliente'
import { montarPedido, montarSistema } from '../ia/mestre'
import { CLASSES, criarClasseSemIA } from '../dados/classes'
import { CAPITULOS_SINO } from '../dados/sino'
import { exportar, importar, importarAventura } from './arquivo'
import { campanhas } from './armazem'
import { buscar, lerLivro } from './livro'
import { SINO, criarCampanha, responder } from './partida'
import { PERICIAS, abrirCapitulo, aplicarTurno, bonusDe, capituloAtual, chance, contarPalavras, registrarAcao, resistirMorte, rolar, subirNivel } from './regras'
import { interpretarSemIA } from './roteiro'
import { tracosDeTexto } from './tracos'

const rascunho = (x: Partial<Rascunho> = {}): Rascunho => ({
  id: 'r', passo: 0, nome: 'Teste', aventuraId: SINO.id, personagemNome: 'Nara', descricao: 'Elfa de cabelo ruivo', grupo: 'animal',
  companheiros: [{ id: 'a', nome: 'Cinza', descricao: 'Um lobo velho' }], classe: CLASSES[4], pedidoClasse: '', motivacao: 'Achar o irmão.', tracos: null, tracosDe: '', ...x,
})
const nova = (x?: Partial<Rascunho>) => criarCampanha(rascunho(x), null, tracosDeTexto('Elfa'))
const turno = (x: Partial<Turno> = {}): Turno => ({
  narracao: 'Algo acontece.', opcoes: [], pv: 0, ouro: 0, itens_ganhos: [], itens_perdidos: [], companheiros: [], memorias: [], capitulo_concluido: false, resumo_capitulo: '', busca: [], ...x,
})

describe('regras', () => {
  it('todas as classes têm 3 pontos positivos, 3 negativos e perícias válidas', () => {
    for (const c of [...CLASSES, criarClasseSemIA('caçador de sombras'), criarClasseSemIA('', 5)]) {
      expect(c.positivos).toHaveLength(3)
      expect(c.negativos).toHaveLength(3)
      expect(c.pericias).toHaveLength(3)
      expect(c.pericias.every((p) => p in PERICIAS)).toBe(true)
      expect(Object.values(c.atributos).sort((a, b) => b - a)).toEqual([15, 14, 13, 12, 10, 8])
    }
  })
  it('soma proficiência só em perícia treinada', () => {
    const p = nova().personagem
    expect(bonusDe(p, 'for', 'Atletismo')).toBe(4)
    expect(bonusDe(p, 'for', null)).toBe(2)
    expect(bonusDe(p, 'car', 'Persuasão')).toBe(-1)
  })
  it('a chance mostrada é a chance real', () => {
    const p = nova().personagem
    for (const cd of [5, 10, 13, 20, 25]) {
      const o = { texto: 'x', atributo: 'for' as const, pericia: 'Atletismo', cd }
      const acertos = Array.from({ length: 20 }, (_, i) => rolar(p, o, i + 1)).filter((r) => r.sucesso).length
      expect(acertos * 5).toBe(chance(4, cd))
    }
  })
  it('turno muda vida, ouro e mochila dentro dos limites e completa 3 opções', () => {
    const c = nova()
    const d = aplicarTurno(c, turno({ pv: -999, ouro: -999, itens_ganhos: [{ nome: 'Corda', descricao: '' }], itens_perdidos: ['escudo'], companheiros: [{ nome: 'cinza', pv: -3 }] }))
    expect(d.personagem.pv).toBeGreaterThan(0)
    expect(d.personagem.ouro).toBe(0)
    expect(d.personagem.itens.map((i) => i.nome)).toEqual(['Espada longa', 'Cota de malha', 'Corda'])
    expect(d.companheiros[0].pv).toBe(6)
    expect(d.opcoes).toHaveLength(3)
    expect(c.personagem.ouro).toBe(10)
  })
  it('morte: três falhas encerram, três sucessos levantam', () => {
    let c: Campanha = { ...nova(), personagem: { ...nova().personagem, pv: 0 } }
    let v = c
    for (let i = 0; i < 3; i++) c = resistirMorte(c, 5).campanha
    expect(c.situacao).toBe('morto')
    for (let i = 0; i < 3; i++) v = resistirMorte(v, 12).campanha
    expect(v.personagem.pv).toBeGreaterThan(0)
    expect(v.situacao).toBe('jogando')
  })
  it('conta palavras', () => expect(contarPalavras('  um  dois\ntrês ')).toBe(3))
})

describe('mestre de bolso', () => {
  it.each([20, 1])('joga a aventura inteira até o fim (dado sempre %i)', async (dado) => {
    let c = nova()
    let guarda = 0
    while (c.situacao !== 'fim' && guarda++ < 100) {
      if (c.situacao === 'subir-nivel') { c = subirNivel(c, 'con', capituloAtual(c).n === CAPITULOS_SINO.length); continue }
      if (c.situacao === 'entre-capitulos') { c = abrirCapitulo(c, CAPITULOS_SINO[c.capitulos.length].titulo); continue }
      if (c.personagem.pv === 0) { c = resistirMorte(c, 20).campanha; c = await responder(c, null, null, []); continue }
      if (!c.opcoes.length) { c = await responder(c, null, null, []); continue }
      c = await responder(registrarAcao(c, c.opcoes[0].texto, rolar(c.personagem, c.opcoes[0], dado)), null, null, [])
    }
    expect(c.situacao).toBe('fim')
    expect(c.capitulos).toHaveLength(5)
    expect(c.capitulos.every((x) => x.concluido && x.resumo && x.mensagens.length > 5)).toBe(true)
    expect(c.personagem.nivel).toBe(6)
  })
  it('entende ações escritas', () => {
    expect(interpretarSemIA('Tento convencer o guarda').atributo).toBe('car')
    expect(interpretarSemIA('Me escondo atrás do barril').pericia).toBe('Furtividade')
    expect(interpretarSemIA('Ataco com a espada').atributo).toBe('for')
  })
})

describe('arquivo', () => {
  it('exporta e importa sem perder nada', () => {
    const c = aplicarTurno(nova(), turno({ memorias: ['Ilda ajudou'] }))
    const d = importar(exportar(c))
    const semIds = (x: Campanha) => JSON.stringify(x, (k, v) => (k === 'id' ? undefined : v))
    expect(JSON.parse(semIds(d))).toEqual(JSON.parse(semIds(c)))
  })
  it('leva junto a aventura criada com IA, e nunca o texto de um livro importado', () => {
    const l = { id: 'ia:1', titulo: 'A Tartaruga', tipo: 'aventura' as const, introducao: [], capitulos: [{ titulo: 'Um', secoes: [{ titulo: 'Cenas', caminho: 'Um > Cenas', texto: 'Um casco.' }] }], apendices: [], tamanho: 9 }
    expect(importarAventura(exportar(nova(), l))).toEqual(l)
    expect(exportar(nova(), { ...l, id: 'livro:x' })).not.toContain('casco')
    expect(importarAventura(exportar(nova()))).toBeNull()
  })
  it('recusa arquivos estranhos e descarta conteúdo perigoso', () => {
    expect(() => importar('oi')).toThrow(/JSON/)
    expect(() => importar('{"a":1}')).toThrow(/Vigésima/)
    const j = JSON.parse(exportar(nova()))
    j.campanha.personagem.retrato = 'https://exemplo.com/rastreador.png'
    j.campanha.personagem.pv = 'muito'
    const c = importar(JSON.stringify(j))
    expect(c.personagem.retrato).toBeUndefined()
    expect(c.personagem.pv).toBe(c.personagem.pvMax)
  })
  it('guarda no IndexedDB', async () => {
    const c = nova()
    await campanhas.salvar(c)
    expect(await campanhas.ler(c.id)).toEqual(c)
    await campanhas.apagar(c.id)
    expect(await campanhas.listar()).toEqual([])
  })
})

const MD = `# Bem-vindo\n\nIntrodução geral.\n\n# Chapter 1: The Harbor\n\nAbertura do porto.\n\n## Lighthouse\n\nThe keeper Oslo hides a brass key.\n\n## Market\n\nFish and rope.\n\n# Chapter 2: The Hills\n\n## Cave\n\nA bear sleeps.\n\n# Appendix A: Creatures\n\n## Bear\n\nBig claws.`

describe('livro importado', () => {
  const livro = { ...lerLivro('Minha Aventura_ Parte Um.md', MD, 'aventura'), id: 'livro' }
  it('separa capítulos, introdução e apêndices', () => {
    expect(livro.titulo).toBe('Minha Aventura: Parte Um')
    expect(livro.capitulos.map((c) => c.titulo)).toEqual(['The Harbor', 'The Hills'])
    expect(livro.introducao).toHaveLength(1)
    expect(livro.apendices.map((s) => s.titulo)).toContain('Bear')
  })
  it('acha a seção certa', () => expect(buscar(livro.capitulos[0].secoes, ['keeper key'], 9000)[0].titulo).toBe('Lighthouse'))
  it('monta o pedido só com o capítulo atual', () => {
    const c = { ...criarCampanha(rascunho({ aventuraId: 'livro' }), livro, tracosDeTexto('')), busca: ['lighthouse', 'bear'] }
    expect(montarSistema(c, livro)).toContain('Abertura do porto')
    const p = montarPedido(c, livro, [])
    expect(p).toContain('Oslo')
    expect(p).toContain('Big claws')
    expect(p).not.toContain('A bear sleeps')
  })
})

describe('texto chegando aos poucos', () => {
  it('lê a narração de um JSON incompleto', () => {
    expect(campoParcial('{"narracao":"Olá, \\"viajante\\"\\nA por', 'narracao')).toBe('Olá, "viajante"\nA por')
    expect(campoParcial('{"narracao":"fim\\', 'narracao')).toBe('fim')
    expect(campoParcial('{"narracao":"caf\\u00e', 'narracao')).toBe('caf')
    expect(campoParcial('{"nar', 'narracao')).toBe('')
  })
})

it('lê traços da descrição', () => {
  expect(tracosDeTexto('Anão de barba longa ruiva e olhos azuis, com uma cicatriz')).toMatchObject({ especie: 'anao', barba: 'longa', corCabelo: 'ruivo', olhos: 'azuis', cicatriz: true })
  expect(tracosDeTexto('Mulher de cabelo grisalho e xale vermelho').corCabelo).toBe('grisalho')
  expect(tracosDeTexto('Uma coruja branca').animal).toBe('ave')
  expect(tracosDeTexto('Um velho cavaleiro grisalho')).toMatchObject({ idade: 'velho', feicao: 'forte' })
  expect(tracosDeTexto('Uma jovem guerreira loira')).toMatchObject({ idade: 'jovem', feicao: 'suave' })
})
