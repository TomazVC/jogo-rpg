import type { Atributo, Campanha, Mensagem, Rolagem, Tracos } from '../tipos'
import { mesmoNome, normal } from '../motor/diario'
import { NOME_ATRIBUTO, comSinal } from '../motor/regras'
import { tracosDeTexto } from '../motor/tracos'
import { Retrato } from './Retrato'

export interface Rosto { nome: string; tracos: Tracos; imagem?: string; animal: boolean }

/** Todo mundo que pode falar numa cena, com o rosto. */
export const rostosDe = (c: Campanha): Rosto[] => [
  ...c.companheiros.map((x) => ({ nome: x.nome, tracos: x.tracos, imagem: x.retrato, animal: x.tipo === 'animal' })),
  ...c.diario.pessoas.map((x) => ({ nome: x.nome, tracos: tracosDeTexto(`${x.descricao} ${x.nome}`), imagem: x.retrato, animal: false })),
]

/** Descobre de quem é a fala de um parágrafo: pelo que o mestre anotou ou pelo único nome citado fora das aspas. */
export function quemFala(paragrafo: string, m: Pick<Mensagem, 'falas'> | null, rostos: Rosto[]): Rosto | null {
  if (!/["“«]|^\s*[—–-]\s/.test(paragrafo)) return null
  const p = normal(paragrafo)
  const anotada = m?.falas?.find((f) => normal(f.inicio) && p.includes(normal(f.inicio)))
  if (anotada) return rostos.find((r) => mesmoNome(r.nome, anotada.quem)) ?? null
  const fora = ` ${normal(paragrafo.replace(/["“«][^"”»]*["”»]?/g, ' '))} `
  const citados = rostos.filter((r) => normal(r.nome).split(' ').some((n) => n.length > 2 && !['capitao', 'capita', 'mestre', 'mestra', 'dona', 'velho', 'velha', 'dos', 'das'].includes(n) && fora.includes(` ${n} `)))
  return citados.length === 1 ? citados[0] : null
}

export function Paragrafo({ texto, rosto, children }: { texto: string; rosto: Rosto | null; children?: React.ReactNode }) {
  if (!rosto) return <p>{texto}{children}</p>
  return <div className="com-rosto"><figure><Retrato tracos={rosto.tracos} imagem={rosto.imagem} nome={rosto.nome} animal={rosto.animal} /></figure><p>{texto}{children}</p></div>
}

export const nomeTeste = (o: { atributo: Atributo; pericia: string | null }) => (o.pericia ? `${o.pericia} (${NOME_ATRIBUTO[o.atributo]})` : NOME_ATRIBUTO[o.atributo])
export const resultado = (r: Rolagem) => (r.d20 === 20 ? 'Sucesso perfeito' : r.d20 === 1 ? 'Falha crítica' : r.sucesso ? 'Sucesso' : 'Falha')

export function Fala({ m, rostos, children }: { m: Mensagem; rostos: Rosto[]; children?: React.ReactNode }) {
  if (m.autor === 'jogador') return (
    <div className="fala jogador">
      <p>{m.texto}</p>
      {m.rolagem && <p className={m.rolagem.sucesso ? 'selo bom' : 'selo ruim'}>{nomeTeste(m.rolagem)}: {m.rolagem.d20} {m.rolagem.bonus !== 0 && `${comSinal(m.rolagem.bonus)} = ${m.rolagem.total} `}contra {m.rolagem.cd}. {resultado(m.rolagem)}</p>}
      {m.eventos && <ul className="golpes">{m.eventos.map((e, i) => <li key={i}>{e}</li>)}</ul>}
    </div>
  )
  return (
    <div className="fala mestre">
      {m.texto.split(/\n{2,}/).map((p, i) => <Paragrafo key={i} texto={p} rosto={quemFala(p, m, rostos)} />)}
      {m.avisos && <ul className="avisos">{m.avisos.map((a, i) => <li key={i}>{a}</li>)}</ul>}
      {children}
    </div>
  )
}
