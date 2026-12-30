import { afterEach, describe, expect, it, vi } from 'vitest'
import { gerar } from './cliente'
import { type Conexao } from './conexao'

const evento = (o: object) => `data: ${JSON.stringify(o)}\n\n`
const fluxo = evento({ type: 'response.output_text.delta', delta: '{"texto":"o' }) + evento({ type: 'response.output_text.delta', delta: 'i"}' }) + evento({ type: 'response.completed', response: {} })
const con: Conexao = { provedor: 'openai', chave: 'sk-x', modelo: 'm', lembrar: false }
const pedido = { sistema: 's', usuario: 'u', nome: 'n', esquema: { type: 'object', properties: { texto: { type: 'string' } }, required: ['texto'] } }
const responder = (corpo: string) => vi.stubGlobal('fetch', async () => new Response(corpo, { headers: { 'content-type': 'text/event-stream' } }))
afterEach(() => vi.unstubAllGlobals())

describe('pedido à OpenAI', () => {
  it('junta a resposta mesmo quando ninguém acompanha a escrita', async () => {
    responder(fluxo)
    expect(await gerar(con, pedido)).toEqual({ texto: 'oi' })
  })
  it('mostra a resposta aos poucos para quem acompanha', async () => {
    responder(fluxo)
    const partes: string[] = []
    await gerar(con, { ...pedido, aoReceber: (t) => partes.push(t) })
    expect(partes).toEqual(['{"texto":"o', '{"texto":"oi"}'])
  })
  it('não aceita resposta cortada', async () => {
    responder(fluxo.slice(0, fluxo.indexOf('data', 5)))
    await expect(gerar(con, pedido)).rejects.toThrow('incompleta')
  })
})
