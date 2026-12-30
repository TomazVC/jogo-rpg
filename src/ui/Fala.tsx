import d20 from '../arte/d20.svg'
import type { Atributo, Mensagem, Rolagem } from '../tipos'
import { mesmoNome, normal } from '../motor/diario'
import { NOME_ATRIBUTO } from '../motor/regras'
import type { Rosto } from './elenco'
import { Arco } from './Retrato'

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
  return <div className="com-rosto"><Arco rosto={rosto} /><div><b>{rosto.nome}</b><p>{texto}{children}</p></div></div>
}

export const nomeTeste = (o: { atributo: Atributo; pericia: string | null }) => o.pericia ?? NOME_ATRIBUTO[o.atributo]
export const resultado = (r: Rolagem) => (r.d20 === 20 ? 'Sucesso perfeito' : r.d20 === 1 ? 'Falha crítica' : r.sucesso ? 'Sucesso' : 'Falha')

export function Fala({ m, rostos, heroi, children }: { m: Mensagem; rostos: Rosto[]; heroi: Rosto; children?: React.ReactNode }) {
  if (m.autor === 'jogador') return (
    <div className="fala jogador">
      <div className="minha">
        <div className="balao"><p>{m.texto}</p>
          {m.rolagem && <p className="selo"><img src={d20} alt="" width={21} height={21} /><span>{nomeTeste(m.rolagem)} {m.rolagem.total}, <b className={m.rolagem.sucesso ? 'bom' : 'ruim'}>{resultado(m.rolagem).toLowerCase()}</b></span></p>}
        </div>
        <Arco rosto={heroi} />
      </div>
      {m.eventos && <ul className="golpes">{m.eventos.map((e, i) => <li key={i}><img src={d20} alt="" width={26} height={26} /><span>{e}</span></li>)}</ul>}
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
