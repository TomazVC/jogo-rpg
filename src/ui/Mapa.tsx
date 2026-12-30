import { useEffect, useRef, useState } from 'react'
import type { Diario } from '../tipos'
import { normal } from '../motor/diario'

const linhas = (nome: string) => {
  const saida = ['']
  for (const p of nome.split(' ')) {
    const i = saida.length - 1
    if (!saida[i]) saida[i] = p
    else if (`${saida[i]} ${p}`.length <= 13) saida[i] += ` ${p}`
    else saida.push(p)
  }
  return saida.length > 3 ? [...saida.slice(0, 2), `${saida[2]}…`] : saida
}

/** Os lugares por onde o personagem passou, desenhados na ordem e na direção em que a história os mostrou. */
export function Mapa({ d }: { d: Diario }) {
  const aqui = d.lugares.find((l) => normal(l.nome) === normal(d.lugar))
  const [nome, setNome] = useState(aqui?.nome)
  const quadro = useRef<HTMLDivElement>(null)
  const xs = d.lugares.map((l) => l.x), ys = d.lugares.map((l) => l.y)
  const larguraReal = Math.max(...xs, 0) - Math.min(...xs, 0) + 130, alturaReal = Math.max(...ys, 0) - Math.min(...ys, 0) + 140
  const largura = Math.max(290, larguraReal), altura = Math.max(260, alturaReal)
  const x0 = Math.min(...xs, 0) - 65 - (largura - larguraReal) / 2, y0 = Math.min(...ys, 0) - 55 - (altura - alturaReal) / 2
  useEffect(() => {
    const q = quadro.current
    if (q && aqui) q.scrollTo(aqui.x - x0 - q.clientWidth / 2, aqui.y - y0 - q.clientHeight / 2)
  }, [aqui, x0, y0])

  if (!d.lugares.length) return <p className="ajuda centro">O mapa se desenha sozinho. Cada lugar que você conhecer aparece aqui.</p>
  const visto = d.lugares.find((l) => l.nome === nome)
  const gente = visto ? d.pessoas.filter((p) => p.situacao === 'vivo' && normal(p.lugar) === normal(visto.nome)) : []
  return (
    <>
      <div className="mapa" ref={quadro} tabIndex={0} aria-label="Mapa dos lugares visitados">
        <svg width={largura} height={altura} viewBox={`${x0} ${y0} ${largura} ${altura}`}>
          {d.lugares.flatMap((l) => l.ligacoes.map((n) => {
            const de = d.lugares.find((x) => x.nome === n)
            if (!de) return null
            const mx = (l.x + de.x) / 2 + (l.y - de.y) * 0.12, my = (l.y + de.y) / 2 - (l.x - de.x) * 0.12
            return <path key={`${l.nome}|${n}`} className="trilha" d={`M${de.x} ${de.y}Q${mx} ${my} ${l.x} ${l.y}`} />
          }))}
          {d.lugares.map((l) => (
            <g key={l.nome} className={`lugar${l === aqui ? ' aqui' : ''}${l === visto ? ' visto' : ''}`} role="button" tabIndex={0} aria-pressed={l === visto} aria-label={`${l.nome}${l === aqui ? ', você está aqui' : ''}`} onClick={() => setNome(l.nome)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setNome(l.nome) } }}>
              <circle className="toque" cx={l.x} cy={l.y} r={26} />
              {l === aqui && <path className="halo" d={`M${l.x} ${l.y - 20}l20 20l-20 20l-20 -20Z`} />}
              <path className="ponto" d={`M${l.x} ${l.y - 12}l12 12l-12 12l-12 -12Z`} />
              <text x={l.x} y={l.y + (l === aqui ? 37 : 30)}>{linhas(l.nome).map((t, i) => <tspan key={i} x={l.x} dy={i ? 15 : 0}>{t}</tspan>)}</text>
            </g>
          ))}
        </svg>
      </div>
      {visto && <section className="lugar-visto" aria-live="polite"><h3>{visto.nome}</h3>{visto === aqui && <p className="aviso">Você está aqui</p>}<p>{visto.descricao || 'Você já passou por aqui.'}</p>{gente.length > 0 && <p className="fraco">Por perto: {gente.map((p) => p.nome).join(', ')}</p>}</section>}
    </>
  )
}
