import { useId } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import type { Tracos } from '../tipos'
import { Bicho, Pessoa } from './Figura'

/** Céus de fundo: base, nuvem e luz do horizonte. */
export const CEUS = [['#27384c', '#101b2b', '#c98a55'], ['#7b7d7a', '#4d5051', '#a9a79c'], ['#40595c', '#22363d', '#7f9088'], ['#4b3d50', '#261f32', '#b56f4e']] as const

/** O acabamento comum a todos os retratos: céu pintado atrás, contorno levemente irregular e papel granulado. */
export const acabamento = (u: string, semente: number) => {
  const [base, nuvem, luz] = CEUS[semente % CEUS.length]
  return {
    defs: `<linearGradient id="${u}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${nuvem}"/><stop offset=".45" stop-color="${base}"/><stop offset="1" stop-color="${luz}"/></linearGradient>`
      + `<filter id="${u}n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".006 .028" numOctaves="4" seed="${semente % 97}"/><feColorMatrix values="0 0 0 0 ${parseInt(nuvem.slice(1, 3), 16) / 255} 0 0 0 0 ${parseInt(nuvem.slice(3, 5), 16) / 255} 0 0 0 0 ${parseInt(nuvem.slice(5, 7), 16) / 255} 3.6 0 0 0 -1.5"/></filter>`
      + `<filter id="${u}t" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="3" result="r"/><feDisplacementMap in="SourceGraphic" in2="r" scale="3.2"/></filter>`
      + `<filter id="${u}g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="8"/><feColorMatrix values="0 0 0 0 .1 0 0 0 0 .07 0 0 0 0 .06 0 1.9 0 0 -.78"/></filter>`,
    fundo: `<rect width="400" height="440" fill="url(#${u}c)"/><rect width="400" height="440" filter="url(#${u}n)"/>`,
    grao: `<rect width="400" height="440" filter="url(#${u}g)" opacity=".6"/>`,
  }
}
/** Enquadramento fechado no rosto, com um pouco dos ombros. */
const QUADRO = '28 14 344 378'

/** O desenho do personagem sem fundo, para a IA adaptar. */
export function desenhoBase(t: Tracos, animal: boolean): string {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g')
  const raiz = createRoot(g)
  flushSync(() => raiz.render(animal ? <Bicho t={t} /> : <Pessoa t={t} />))
  const texto = g.innerHTML
  raiz.unmount()
  return `<svg viewBox="0 0 400 440" xmlns="http://www.w3.org/2000/svg">${texto}</svg>`
}

/** Junta o desenho da IA ao mesmo céu, contorno e granulado dos retratos do jogo. */
export function finalizar(figura: string, nome: string): string {
  const a = acabamento('f', sementeDe(nome))
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${QUADRO}" width="819" height="900"><defs>${a.defs}</defs>${a.fundo}<g filter="url(#ft)">${figura}</g>${a.grao}</svg>`
}
export const sementeDe = (t: string) => [...t].reduce((a, x) => (a * 31 + x.charCodeAt(0)) >>> 0, 7)

export function Retrato({ tracos: t, imagem, nome, animal = false }: { tracos: Tracos; imagem?: string; nome: string; animal?: boolean }) {
  const u = `r${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  if (imagem) return <img className="retrato" src={imagem} alt={`Retrato de ${nome}`} />
  const a = acabamento(u, sementeDe(nome))
  return (
    <svg className="retrato" viewBox={QUADRO} preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Retrato de ${nome}`}>
      <defs dangerouslySetInnerHTML={{ __html: a.defs }} />
      <g dangerouslySetInnerHTML={{ __html: a.fundo }} />
      <g filter={`url(#${u}t)`}>{animal ? <Bicho t={t} /> : <Pessoa t={t} />}</g>
      <g dangerouslySetInnerHTML={{ __html: a.grao }} />
    </svg>
  )
}
