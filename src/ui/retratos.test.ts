import { describe, expect, it } from 'vitest'
import type { Campanha } from '../tipos'
import { pedidoDeRetrato } from '../ia/retrato'
import { tracosDeTexto } from '../motor/tracos'
import { bichoDe, caraDe, criatura, elencoDe, figuraDoItem } from './elenco'
import { soltarDoFundo } from './recorte'
import { solto } from './Retrato'

const cara = (t: string) => caraDe(tracosDeTexto(t))?.id

describe('escolha do rosto', () => {
  it('usa a coleção só quando a descrição combina', () => {
    expect(cara('Uma guerreira de cabelo ruivo e pele clara')).toBe('ruiva')
    expect(cara('Um bardo de cabelo castanho')).toBe('moreno')
    expect(cara('Um velho clérigo de pele negra e barba grisalha')).toBe('grisalho')
    for (const t of ['Uma elfa de cabelo ruivo', 'Uma anã de cabelo ruivo', 'Um anão ruivo sem barba', 'Um bruxo de pele azul e cabelo castanho', 'Um guerreiro careca de barba castanha', 'Um guerreiro de pele negra e cabelo castanho', 'Um homem de barba castanha', 'Uma maga de cabelo loiro']) expect(cara(t), t).toBeUndefined()
  })
  it('reconhece as pranchas de elfos, anões e pequeninos', () => {
    for (const [t, id] of [
      ['Uma elfa de cabelo loiro e manto verde', 'elfa-loira'], ['Um elfo de cabelo preto e pele escura', 'elfo-moreno'], ['Elfa de cabelo branco e pele cinza-azulada', 'elfa-gelo'], ['Um elfo ruivo com arco nas costas', 'elfo-ruivo'],
      ['Meio-elfa de cabelo castanho com um livro', 'meioelfa'], ['Meio-elfo grisalho com cicatriz e barba', 'meioelfo'], ['Anão de barba ruiva e martelo', 'anao-ruivo'], ['Anã de tranças grisalhas', 'ana'], ['Anão calvo de barba preta e pele escura', 'anao-calvo'],
      ['Pequenina de cabelo castanho cacheado', 'pequenina'], ['Um pequenino loiro com capuz', 'pequenino'], ['Gnoma idosa de óculos e cabelo branco', 'gnoma'],
    ]) expect(cara(t), t).toBe(id)
  })
  it('não confunde a pessoa Ana com uma anã, nem quem é citado depois', () => {
    expect(tracosDeTexto('Mulher de cabelo ruivo Ana').especie).toBe('humano')
    expect(tracosDeTexto('Um guerreiro que ama uma anã').feicao).toBe('forte')
    expect(tracosDeTexto('Uma anã que odeia elfos').feicao).toBe('suave')
  })
  it('escolhe o bicho pela espécie e pela cor', () => {
    const b = (t: string) => bichoDe(t)?.id
    for (const [t, id] of [['Um lobo cinza', 'lobo'], ['Urso-pardo manso', 'urso'], ['Uma gata preta', 'gato'], ['Falcão de caça', 'falcao'], ['Égua castanha', 'cavalo'], ['Cão marrom de orelhas caídas', 'cao'], ['Cachorro que cresceu com um lobo', 'cao']]) expect(b(t), t).toBe(id)
    for (const t of ['Um lobo branco', 'Gato laranja de pelo branco', 'Urso polar branco', 'Uma coruja', 'Um cavaleiro']) expect(b(t), t).toBeUndefined()
  })
  it('não repete rosto e não inventa um para quem o mestre não descreveu', () => {
    const p = (nome: string, descricao: string) => ({ nome, descricao, fala: '', relacao: '', situacao: 'vivo', lugar: '' })
    const c = { personagem: { nome: 'Nara', descricao: 'Uma guerreira de cabelo ruivo', tracos: tracosDeTexto('Uma guerreira de cabelo ruivo') }, companheiros: [], diario: { pessoas: [p('Ilda', 'Uma mulher de cabelo ruivo'), p('Bento', 'Um homem de cabelo castanho'), p('Guarda', 'Um guarda cansado'), p('Orm', 'Um dragão branco'), p('Caio', 'Um caçador de dragão'), p('Bruma', 'Lobo cinzento que segue Ilda'), p('Davi', 'Homem que cria lobos')] } } as unknown as Campanha
    const e = elencoDe(c)
    expect(e.heroi.cara?.id).toBe('ruiva')
    expect(e.pessoas.map((x) => x.cara?.id)).toEqual([undefined, 'moreno', undefined, 'dragao', undefined, 'lobo', undefined])
  })
  it('conhece criaturas e itens pelo nome', () => {
    expect(criatura('Dragão vermelho')).toBeUndefined()
    expect(criatura('Draconato')).toBeUndefined()
    expect(figuraDoItem('Espada longa')).toHaveProperty('img')
    expect(figuraDoItem('Escudo de carvalho')).toEqual({ icone: 'escudo' })
    expect(figuraDoItem('Coisa estranha')).toEqual({ icone: 'mochila' })
  })
})

describe('imagem trazida pela pessoa', () => {
  const tela = (cor: (x: number, y: number) => number[]) => { const d = new Uint8ClampedArray(40 * 40 * 4); for (let i = 0; i < 1600; i++) d.set(cor(i % 40, (i / 40) | 0), i * 4); return d }
  const dentro = (x: number, y: number) => x >= 10 && x < 30 && y >= 8
  it('solta o busto de um fundo liso', () => {
    const d = tela((x, y) => (dentro(x, y) ? [90, 40, 40, 255] : [250 - (x % 3), 234, 213, 255]))
    expect(soltarDoFundo(d, 40, 40)).toEqual({ x: 10, y: 8, w: 20, h: 32 })
    expect([d[3], d[(20 * 40 + 20) * 4 + 3]]).toEqual([0, 255])
  })
  it('aceita um fundo já transparente', () => expect(soltarDoFundo(tela((x, y) => (dentro(x, y) ? [9, 9, 9, 255] : [0, 0, 0, 0])), 40, 40)).toEqual({ x: 10, y: 8, w: 20, h: 32 }))
  it('não mexe em uma imagem com cenário', () => {
    const d = tela((x, y) => [x * 6, y * 6, 120, 255]), antes = d.slice()
    expect(soltarDoFundo(d, 40, 40)).toBeNull()
    expect(d).toEqual(antes)
  })
  it('reconhece a transparência pelo cabeçalho', () => {
    const webp = (tipo: string, marca: number) => `data:image/webp;base64,${btoa(`RIFF\0\0\0\0WEBP${tipo}\n\0\0\0${String.fromCharCode(marca)}\0\0\0\0\0\0\0\0\0`)}`
    expect([solto(webp('VP8X', 16)), solto(webp('VP8X', 0)), solto(webp('VP8 ', 16)), solto('data:image/png;base64,AAAA')]).toEqual([true, false, false, false])
  })
})

it('o pedido de retrato leva o estilo, a descrição e a mudança', () => {
  const t = pedidoDeRetrato('Nara: ruiva', 'capuz verde', false)
  for (const x of ['PAINTERLY STORYBOOK FANTASY', 'traditional gouache', 'RPG dialogue portrait, chest-up composition', 'transparent background', 'AVOID: Photorealism', '#BC482D', 'Nara: ruiva', 'capuz verde']) expect(t).toContain(x)
  expect(t).not.toContain('first attached image')
  expect(t).not.toMatch(/INSERT/)
  expect(pedidoDeRetrato('Cinza: lobo', '', true, 'estilo')).toMatch(/first attached image[\s\S]*animal or creature/)
  expect(pedidoDeRetrato('Nara', 'cicatriz', false, 'estilo e retrato')).toContain('second attached image is the current portrait')
})
