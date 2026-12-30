import type { Campanha, Turno } from '../tipos'
import { chamado, mesmoNome, normal } from './diario'

const AGE = 'diz|disse|fala|falou|responde|respondeu|pergunta|perguntou|sorri|sorriu|grita|gritou|sussurra|sussurrou|murmura|resmunga|ri|riu|caminha|corre|ergue|levanta|entra|sai|acena|aponta|olha|encara|ataca|avanca|chama|explica|promete|concorda|balanca|abre|segura|puxa|serve|oferece'
const LEMBRANCA = /corpo|cadaver|fantasma|espirito|lembranca|memoria|lembra|mort[oa]|retrato|tumulo|sepultura|antes de morrer|sonho|visao|voz de/

/** Gente que já morreu, ou que está caída, não conversa nem anda. */
export function noTexto(c: Campanha, texto: string): string[] {
  const fora = [
    ...c.diario.pessoas.filter((p) => p.situacao === 'morto').map((p) => ({ nome: p.nome, por: 'já morreu' })),
    ...(c.combate ? c.companheiros.filter((x) => x.pv === 0).map((x) => ({ nome: x.nome, por: 'está sem forças e fora da luta' })) : []),
  ]
  if (!fora.length) return []
  const frases = texto.split(/(?<=[.!?…"”])\s+|\n+/).map(normal)
  return fora.filter(({ nome }) => {
    const n = normal(nome), re = new RegExp(`\\b(?:${n}|${chamado(nome)})\\b(?: \\w+){0,3} (?:${AGE})\\b`)
    return n && frases.some((f) => re.test(f) && !LEMBRANCA.test(f))
  }).map(({ nome, por }) => `${nome} ${por} e não pode agir nem falar`)
}

const generico = /^(?:nada|nenhum|maos|punhos|corpo|voz|olhos|magia|roupa)/
const tem = (lista: string[], nome: string) => lista.some((x) => { const [a, b] = [normal(x), normal(nome)]; return a === b || a.includes(b) || b.includes(a) })

/** O que o mestre diz que foi usado ou perdido precisa estar na mochila. */
export function noTurno(c: Campanha, t: Partial<Turno>): string[] {
  const mochila = [...c.personagem.itens.map((x) => x.nome), ...(t.itens_ganhos ?? []).map((x) => x.nome)]
  const habilidades = c.personagem.classe.habilidades.map((h) => h.nome)
  return [
    ...(c.combate && t.lugar && c.diario.lugar && normal(t.lugar) !== normal(c.diario.lugar) ? [`A luta continua em ${c.diario.lugar}, ninguém saiu de lá`] : []),
    ...(t.itens_usados ?? []).filter((x) => x && !generico.test(normal(x)) && !tem([...mochila, ...habilidades], x)).map((x) => `O personagem não tem "${x}"`),
    ...(t.itens_perdidos ?? []).filter((x) => x && !tem(mochila, x)).map((x) => `O personagem não pode perder "${x}", que não está na mochila`),
    ...(typeof t.ouro === 'number' && c.personagem.ouro + t.ouro < 0 ? [`O personagem só tem ${c.personagem.ouro} de ouro e não pode gastar ${-t.ouro}`] : []),
    ...(t.pessoas ?? []).filter((p) => p.situacao === 'vivo' && c.diario.pessoas.some((x) => x.situacao === 'morto' && mesmoNome(x.nome, p.nome))).map((p) => `${p.nome} já morreu e não volta como vivo`),
  ]
}
