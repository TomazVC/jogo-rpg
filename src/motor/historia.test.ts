import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Campanha, Turno } from '../tipos'
import { CLASSES } from '../dados/classes'
import { quemFala } from '../ui/Fala'
import { emFrases } from '../app/voz'
import { comparar, exportar, importar } from './arquivo'
import { defesaDe, iniciarCombate, opcoesDeCombate, resolverRodada } from './combate'
import { anotar, diarioVazio, mesmoNome, posicionar } from './diario'
import { lerLivro, porTitulo } from './livro'
import { agir, criarCampanha, responder } from './partida'
import { noTexto, noTurno } from './revisao'
import { aplicarTurno, capituloAtual, registrarAcao, rolar, subirNivel } from './regras'
import { completarCampanha, tracosDeTexto } from './tracos'

const { gerar } = vi.hoisted(() => ({ gerar: vi.fn() }))
vi.mock('../ia/cliente', async (o) => ({ ...(await o<object>()), gerar }))

const MD = `# Chapter 1: Ten-Towns\n\nAbertura.\n\n## Bremen\n\nA lake monster scares the fishers.\n\n### Tavern\n\nTali is a scientist.\n\n## Bryn Shander\n\nThe sheriff Southwell hires help for a sled.\n\n# Chapter 2: Icewind Dale\n\n## Cave\n\nBear.`
const livro = { ...lerLivro('Gelo.md', MD, 'aventura'), id: 'livro' }
const nova = (): Campanha => criarCampanha({ id: 'r', passo: 0, nome: 'Teste', aventuraId: 'livro', personagemNome: 'Nara Vento', descricao: 'Guerreira', grupo: 'solo', companheiros: [], classe: CLASSES[0], motivacao: 'Achar o irmão' } as never, livro, tracosDeTexto(''))
const turno = (x: Partial<Turno> = {}): Turno => ({
  narracao: 'O vento para. A porta range.', opcoes: [], pv: 0, ouro: 0, itens_ganhos: [], itens_perdidos: [], companheiros: [], memorias: [], capitulo_concluido: false, resumo_capitulo: '', busca: [], ...x,
})
const plano = { objetivo: 'o', missoes: [1, 2, 3].map((n) => ({ titulo: `M${n}`, secoes: [], feita: false })), necessarias: 2 }
const comPlano = (c: Campanha): Campanha => ({ ...c, capitulos: [{ ...capituloAtual(c), plano }] })
const missao = (n: number, situacao: 'ativa' | 'concluida' | 'falhou') => ({ titulo: `Missão ${n}`, objetivo: 'x', situacao, plano: n })
const con = { provedor: 'claude', chave: 'x', modelo: 'm', lembrar: false } as const

describe('diário', () => {
  it('reconhece a mesma pessoa com e sem título', () => {
    expect(mesmoNome('Xerife Markham Southwell', 'Markham')).toBe(true)
    expect(mesmoNome('Hlin Trollbane', 'Hlin')).toBe(true)
    expect(mesmoNome('Ana Prado', 'Ana Luz')).toBe(false)
    expect(mesmoNome('Dona Rute', 'Dona Íris')).toBe(false)
  })
  it('guarda o jeito de falar e não ressuscita ninguém', () => {
    const p = { nome: 'Hlin', descricao: 'Anã grisalha', fala: 'curta e seca', relacao: 'desconfiada', situacao: 'vivo' as const, lugar: 'Taverna' }
    let c = aplicarTurno(nova(), turno({ pessoas: [p] }))
    c = aplicarTurno(c, turno({ pessoas: [{ ...p, nome: 'Hlin Trollbane', fala: 'doce', relacao: 'amiga', situacao: 'morto' }] }))
    c = aplicarTurno(c, turno({ pessoas: [p] }))
    expect(c.diario.pessoas).toHaveLength(1)
    expect(c.diario.pessoas[0]).toMatchObject({ nome: 'Hlin Trollbane', fala: 'curta e seca', situacao: 'morto' })
  })
  it('põe lugares novos na direção contada, sem amontoar', () => {
    let c = aplicarTurno(nova(), turno({ lugar: 'Bremen' }))
    c = aplicarTurno(c, turno({ lugar: 'Lago', direcao: 'norte' }))
    c = aplicarTurno(c, turno({ lugar: 'Bremen' }))
    c = aplicarTurno(c, turno({ lugar: 'Torre', direcao: 'norte' }))
    const [b, l, t] = c.diario.lugares
    expect(c.diario.lugares.map((x) => x.nome)).toEqual(['Bremen', 'Lago', 'Torre'])
    expect(l.y).toBeLessThan(b.y)
    expect(t.y).toBeLessThan(b.y)
    expect(t.ligacoes).toEqual(['Bremen'])
    const muitos = [...Array(80)].reduce<{ nome: string; descricao: string; x: number; y: number; ligacoes: string[] }[]>((ls, _, i) => [...ls, { nome: `${i}`, descricao: '', ligacoes: [], ...posicionar(ls, ls[0], 'norte') }], [])
    muitos.forEach((a, i) => muitos.slice(0, i).forEach((z) => expect(Math.hypot(a.x - z.x, (a.y - z.y) * 1.4)).toBeGreaterThan(80)))
  })
  it('não reabre missão encerrada', () => {
    const c = aplicarTurno(aplicarTurno(nova(), turno({ missoes: [missao(1, 'concluida')] })), turno({ missoes: [missao(1, 'ativa')] }))
    expect(c.diario.missoes[0].situacao).toBe('concluida')
    expect(anotar(c, turno()).avisos).toEqual([])
  })
})

describe('ritmo do capítulo', () => {
  it('só termina depois das missões necessárias', () => {
    let c = aplicarTurno(comPlano(nova()), turno({ capitulo_concluido: true }))
    expect(capituloAtual(c).concluido).toBe(false)
    expect(c.situacao).toBe('jogando')
    c = aplicarTurno(c, turno({ missoes: [missao(1, 'concluida')] }))
    expect(c.situacao).toBe('subir-nivel')
    c = subirNivel(c, 'for', false)
    expect(c).toMatchObject({ situacao: 'jogando' })
    expect(c.opcoes).toHaveLength(3)
    c = aplicarTurno(c, turno({ missoes: [missao(2, 'falhou')], capitulo_concluido: true }))
    expect(capituloAtual(c).concluido).toBe(true)
    expect(subirNivel(c, 'for', false).situacao).toBe('entre-capitulos')
  })
})

describe('revisão', () => {
  const morto = () => aplicarTurno(nova(), turno({ pessoas: [{ nome: 'Capitão Oslo', descricao: '', fala: '', relacao: '', situacao: 'morto', lugar: '' }] }))
  it('percebe morto que fala, mas aceita lembrança', () => {
    expect(noTexto(morto(), 'Oslo sorri para você. "Vamos", diz ele.')).toHaveLength(1)
    expect(noTexto(morto(), 'O corpo de Oslo ainda aponta para o mar. Você lembra de como Oslo ria.')).toEqual([])
    expect(noTexto(morto(), 'O capitão Ramos sorri.')).toEqual([])
  })
  it('percebe item que não está na mochila e ouro que falta', () => {
    const c = nova()
    expect(noTurno(c, turno({ itens_usados: ['Machado de gelo'] }))).toHaveLength(1)
    expect(noTurno(c, turno({ itens_usados: [c.personagem.itens[0].nome], ouro: -5 }))).toEqual([])
    expect(noTurno(c, turno({ ouro: -50 }))).toHaveLength(1)
  })
})

describe('combate', () => {
  const luta = (c = nova()) => iniciarCombate(c, [{ nome: 'Lobo', forca: 'comum', quantidade: 2 }], () => 20).campanha
  it('calcula golpes e vence sem a IA', () => {
    let c = luta()
    expect(c.combate!.inimigos.map((x) => x.nome)).toEqual(['Lobo 1', 'Lobo 2'])
    expect(opcoesDeCombate(c).map((o) => o.acao)).toEqual(['atacar', 'atacar', 'defender', 'fugir'])
    for (let i = 0; c.combate && i < 20; i++) c = resolverRodada(c, opcoesDeCombate(c)[0], (n) => (n === 20 ? 19 : n)).campanha
    expect(c.combate).toBeNull()
  })
  it('a narração não tira vida nem levanta quem caiu', () => {
    const c = resolverRodada(luta(), opcoesDeCombate(luta())[2], () => 1).campanha
    expect(aplicarTurno(c, turno({ pv: -8 })).personagem.pv).toBe(c.personagem.pv)
    const caido = { ...c, combate: null, personagem: { ...c.personagem, pv: 0 } }
    expect(aplicarTurno(caido, turno({ pv: 9 })).personagem.pv).toBe(0)
  })
  it('começa pela narração e oferece as ações da luta', () => {
    const c = aplicarTurno(nova(), turno({ inimigos: [{ nome: 'Goblin', forca: 'fraco', quantidade: 1 }] }))
    if (c.personagem.pv) expect(c.opcoes.some((o) => o.texto === 'Atacar Goblin')).toBe(true)
    expect(agir(c, c.opcoes[0] ?? opcoesDeCombate(luta())[0]).campanha.capitulos[0].mensagens.at(-1)?.eventos?.length).toBeGreaterThan(0)
  })
  it('é justo: o jogador costuma vencer lutas do seu tamanho', () => {
    for (const [forca, quantidade, minimo] of [['fraco', 2, 0.72], ['comum', 1, 0.72], ['comum', 2, 0.35], ['chefe', 1, 0.17]] as const) for (const classe of CLASSES) {
      let vitorias = 0
      for (let i = 0; i < 250; i++) {
        const base = nova()
        const p = { ...base.personagem, classe, atributos: classe.atributos }
        const pvMax = classe.dado + Math.floor((classe.atributos.con - 10) / 2)
        let c = iniciarCombate({ ...base, personagem: { ...p, pv: pvMax, pvMax } }, [{ nome: 'Fera', forca, quantidade }]).campanha
        while (c.combate) c = resolverRodada(c, opcoesDeCombate(c)[0]).campanha
        if (c.personagem.pv) vitorias++
      }
      expect.soft(vitorias / 250, `${classe.nome} (defesa ${defesaDe({ ...nova().personagem, classe, atributos: classe.atributos })}) contra ${quantidade} ${forca}`).toBeGreaterThan(minimo)
    }
  })
})

describe('mestre com IA', () => {
  beforeEach(() => { gerar.mockReset() })
  const responde = (p: { esquema: { properties: object }; aoReceber?: (x: string) => void }, t: object) => {
    const j = JSON.stringify(t)
    for (let i = 5; i < j.length; i += 9) p.aoReceber?.(j.slice(0, i))
    return t
  }
  const cheio = (x: Partial<Turno>) => ({ lugar: 'Bremen', itens_usados: [], ...turno(x), ...x })
  it('prepara as missões do capítulo antes da primeira cena', async () => {
    gerar.mockImplementation(async (_c, p) => ('necessarias' in p.esquema.properties ? { objetivo: 'o', missoes: [{ titulo: 'Fera do lago', secoes: ['Bremen'], feita: false }, { titulo: 'Trenó', secoes: ['Bryn Shander'], feita: false }], necessarias: 1 } : responde(p, cheio({ secoes: ['Bremen'] }))))
    let c = await responder(nova(), con, livro, [])
    expect(capituloAtual(c).plano).toMatchObject({ necessarias: 2 })
    expect(gerar).toHaveBeenCalledTimes(2)
    c = await responder(registrarAcao(c, 'Pergunto na taverna', rolar(c.personagem, c.opcoes[0]), ['tavern']), con, livro, [])
    const pedido = gerar.mock.calls[2][1].usuario as string
    expect(pedido).toContain('lake monster')
    expect(pedido).toContain('Tali is a scientist')
    expect(pedido).toContain('Faltam 2')
    expect(pedido).not.toContain('Bear')
  })
  it('segura a frase errada e pede outra sem apagar o que já apareceu', async () => {
    const c = aplicarTurno(comPlano(nova()), turno({ pessoas: [{ nome: 'Oslo', descricao: '', fala: '', relacao: '', situacao: 'morto', lugar: '' }] }))
    const vistos: string[] = []
    gerar.mockImplementationOnce(async (_c, p) => responde(p, cheio({ narracao: 'O vento para. Oslo sorri para você. Ele acena.' })))
      .mockImplementationOnce(async (_c, p) => responde(p, cheio({ narracao: 'O vento para. A neve cobre o túmulo. Um sino toca.' })))
    const r = await responder(registrarAcao(c, 'Olho em volta', rolar(c.personagem, c.opcoes[0])), con, livro, [], (t) => vistos.push(t))
    expect(vistos.join('|')).not.toContain('Oslo')
    expect(vistos[0]).toBe('O vento para.')
    vistos.reduce((a, b) => { expect(b.startsWith(a)).toBe(true); return b })
    expect(gerar.mock.calls[1][1].usuario).toContain('Oslo já morreu')
    expect(capituloAtual(r).mensagens.at(-1)!.texto).toContain('túmulo')
  })
  it('resume o começo quando a conversa fica longa, e segue se o resumo falhar', async () => {
    let c = comPlano(nova())
    for (let i = 0; i < 30; i++) c = aplicarTurno(registrarAcao(c, `Ação ${i}`), turno({ resumo: `Fato ${i}.` }))
    c = registrarAcao(c, 'Sigo')
    gerar.mockImplementation(async (_c, p) => ('historia' in p.esquema.properties ? { historia: 'Tudo começou no gelo.' } : responde(p, cheio({}))))
    const r = await responder(c, con, livro, [])
    expect(capituloAtual(r).historia).toEqual({ texto: 'Tudo começou no gelo.', ate: 49 })
    const p2 = registrarAcao(r, 'Continuo')
    await responder(p2, con, livro, [])
    const pedido = gerar.mock.calls.at(-1)![1].usuario as string
    expect(pedido).toContain('Tudo começou no gelo.')
    expect(pedido).not.toContain('Fato 3.')
    gerar.mockImplementation(async (_c, p) => { if ('historia' in p.esquema.properties) throw new Error('x'); return responde(p, cheio({})) })
    expect(capituloAtual(await responder(c, con, livro, [])).mensagens).toHaveLength(62)
  })
})

describe('arquivos e versões antigas', () => {
  it('leva diário, plano, luta e resumos', () => {
    let c = aplicarTurno(comPlano(nova()), turno({ lugar: 'Bremen', resumo: 'Chegou.', falas: [{ quem: 'Tali', inicio: 'Boa noite' }], missoes: [missao(1, 'ativa')], pessoas: [{ nome: 'Tali', descricao: 'Cientista', fala: 'calma', relacao: 'curiosa', situacao: 'vivo', lugar: 'Bremen' }], ambiente: 'agua' }))
    c = { ...c, rev: 7, combate: iniciarCombate(c, [{ nome: 'Lobo', forca: 'fraco', quantidade: 1 }], () => 20).campanha.combate }
    c = { ...c, opcoes: opcoesDeCombate(c) }
    const v = importar(exportar(c))
    expect(v.diario).toEqual(c.diario)
    expect(v.capitulos[0].plano).toEqual(plano)
    expect(v.capitulos[0].mensagens[0]).toMatchObject({ resumo: 'Chegou.', falas: [{ quem: 'Tali', inicio: 'Boa noite' }] })
    expect(v).toMatchObject({ rev: 7, ambiente: 'agua' })
    expect(v.opcoes[0].alvo).toBe(v.combate!.inimigos[0].id)
  })
  it('um arquivo antigo nunca volta a história', () => {
    const a = aplicarTurno(nova(), turno()), b = registrarAcao(a, 'Avanço')
    expect(comparar(a, importar(exportar(b)))).toBe('avancou')
    expect(comparar(b, importar(exportar(a)))).toBe('antigo')
    expect(comparar(registrarAcao(a, 'Recuo'), b)).toBe('outra')
  })
  it('completa campanhas de versões anteriores', () => {
    const { diario: _d, combate: _c, secoes: _s, ambiente: _a, ...velha } = nova()
    expect(completarCampanha(velha as Campanha)).toMatchObject({ diario: diarioVazio(), combate: null, secoes: [], ambiente: 'silencio' })
    expect(importar(exportar(velha as Campanha)).diario).toEqual(diarioVazio())
  })
})

it('acha seções pelo título, com o que há dentro', () => {
  expect(porTitulo(livro.capitulos[0].secoes, ['bremen']).map((s) => s.titulo)).toEqual(['Bremen', 'Tavern'])
})
it('descobre de quem é a fala', () => {
  const rosto = (nome: string) => ({ nome, tracos: tracosDeTexto(''), animal: false })
  const r = [rosto('Hlin Trollbane'), rosto('Tali')]
  expect(quemFala('"Entre logo", resmunga Hlin.', null, r)?.nome).toBe('Hlin Trollbane')
  expect(quemFala('"Tali sabe disso", ela diz.', null, r)).toBeNull()
  expect(quemFala('"Tali sabe disso", ela diz.', { falas: [{ quem: 'Hlin', inicio: 'Tali sabe disso' }] }, r)?.nome).toBe('Hlin Trollbane')
  expect(quemFala('Hlin fecha a porta.', null, r)).toBeNull()
})
it('divide a narração em frases para a voz', () => {
  const t = 'O vento para. '.repeat(40)
  expect(emFrases(t).join(' ')).toBe(t.trim())
  expect(emFrases(t).every((x) => x.length <= 230)).toBe(true)
  expect(emFrases('Sem ponto final')).toEqual(['Sem ponto final'])
})

it('o laço muda só quando o mestre diz, e fica entre 1 e 5', () => {
  const p = { nome: 'Hlin', descricao: 'Anã grisalha', fala: '', relacao: 'desconfiada', situacao: 'vivo' as const, lugar: '' }
  let c = aplicarTurno({ ...nova(), companheiros: [{ id: 'a', tipo: 'aventureiro', nome: 'Lio', descricao: '', pv: 9, pvMax: 9, tracos: tracosDeTexto(''), laco: 3 }] }, turno({ pessoas: [{ ...p, laco: 2 }], companheiros: [{ nome: 'Lio', pv: 0, laco: 4 }] }))
  expect([c.diario.pessoas[0].laco, c.companheiros[0].laco]).toEqual([2, 4])
  c = aplicarTurno(c, turno({ pessoas: [{ ...p, laco: 0 }], companheiros: [{ nome: 'Lio', pv: -1, laco: 9 }] }))
  expect([c.diario.pessoas[0].laco, c.companheiros[0].laco, c.companheiros[0].pv]).toEqual([2, 4, 8])
})
