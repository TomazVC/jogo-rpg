import 'fake-indexeddb/auto'
import { beforeEach, expect, it } from 'vitest'
import type { Campanha } from '../tipos'
import { CLASSES } from '../dados/classes'
import { Conflito, campanhas } from './armazem'
import { Mesa, abrirMesa, apagarCampanha } from './mesa'
import { criarCampanha } from './partida'
import { aplicarTurno, capituloAtual, registrarAcao } from './regras'
import { tracosDeTexto } from './tracos'

const turno = (narracao: string) => ({ narracao, opcoes: [], pv: 0, ouro: 0, itens_ganhos: [], itens_perdidos: [], companheiros: [], memorias: [], capitulo_concluido: false, resumo_capitulo: '', busca: [] })
const falas = (c: Campanha) => capituloAtual(c).mensagens.map((m) => m.texto)
let id = ''
beforeEach(async () => {
  const c = criarCampanha({ id: 'atual', passo: 5, nome: 'Norte', aventuraId: 'sino-afundado', personagemNome: 'Nara', descricao: 'Elfa', grupo: 'solo', companheiros: [], classe: CLASSES[0], pedidoClasse: '', motivacao: 'Achar meu irmão', tracos: null, tracosDe: '' }, null, tracosDeTexto('elfa'))
  id = c.id
  await campanhas.salvar(c)
})

it('retoma do que está salvo depois de sair e voltar', async () => {
  const m = (await abrirMesa(id))!
  await m.narrar(async (c) => aplicarTurno(c, turno('Começo')))
  await m.guardar(registrarAcao(m.c, 'Sigo em frente'))
  await m.narrar(async (c) => aplicarTurno(c, turno('Consequência')))
  expect(falas((await abrirMesa(id))!.c)).toEqual(['Começo', 'Sigo em frente', 'Consequência'])
  expect(falas((await campanhas.ler(id))!)).toEqual(['Começo', 'Sigo em frente', 'Consequência'])
})

it('recusa uma cópia antiga em vez de apagar o progresso', async () => {
  const antiga = (await campanhas.ler(id))!
  const m = (await abrirMesa(id))!
  await m.guardar(aplicarTurno(m.c, turno('Um')))
  await m.guardar(aplicarTurno(m.c, turno('Dois')))
  await expect(campanhas.salvar(antiga)).rejects.toBeInstanceOf(Conflito)
  const outraJanela = new Mesa(antiga)
  await outraJanela.guardar(aplicarTurno(antiga, turno('Do zero')))
  expect(outraJanela.erro?.texto).toMatch(/outra janela/)
  expect(falas((await campanhas.ler(id))!)).toEqual(['Um', 'Dois'])
})

it('sair e voltar durante a narração não pede outra, e o retrato novo fica', async () => {
  const m = (await abrirMesa(id))!
  let soltar = () => {}
  const fim = m.narrar((c) => new Promise((ok) => { soltar = () => ok(aplicarTurno(c, turno('Chegou'))) }))
  const volta = (await abrirMesa(id))!
  expect(volta).toBe(m)
  expect(volta.ocupado).toBe('narrando')
  await volta.narrar(async () => { throw new Error('não devia pedir') })
  await volta.guardar({ ...volta.c, personagem: { ...volta.c.personagem, retrato: 'data:x' } })
  soltar()
  await fim
  const salva = (await campanhas.ler(id))!
  expect(falas(salva)).toEqual(['Chegou'])
  expect(salva.personagem.retrato).toBe('data:x')
  expect(volta.erro).toBeNull()
})

it('uma narração que termina depois não traz de volta a campanha apagada', async () => {
  const m = (await abrirMesa(id))!
  let soltar = () => {}
  const fim = m.narrar((c) => new Promise((ok) => { soltar = () => ok(aplicarTurno(c, turno('Tarde'))) }))
  await apagarCampanha(id)
  soltar()
  await fim
  expect(await campanhas.ler(id)).toBeUndefined()
})
