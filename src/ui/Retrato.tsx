import { type Rosto, SOMBRAS } from './elenco'
import { Icone } from './Icone'

/** O cabeçalho do WebP diz se há transparência: só um busto recortado aparece solto, sem moldura. */
export function solto(imagem: string): boolean {
  const dados = /^data:image\/webp;base64,([A-Za-z0-9+/]{32})/.exec(imagem)
  if (!dados) return false
  const b = atob(dados[1])
  return b.slice(12, 16) === 'VP8X' && (b.charCodeAt(20) & 16) !== 0
}

/** O rosto num arco pequeno. A largura vem do CSS, em --arco. */
export function Arco({ rosto: { imagem, cara, animal, nome, feicao = 'forte' } }: { rosto: Rosto }) {
  const alt = `Retrato de ${nome}`
  if (imagem && !solto(imagem)) return <span className="arco"><img className="cheia" src={imagem} alt={alt} /></span>
  const a = cara ?? { img: imagem, fundo: 'var(--fundo-arco)', x: 0.5, y: 0.27, zoom: 1.45, forma: 1.1 }
  if (!a.img) return <span className="arco vazio" role="img" aria-label={`${nome}, ainda sem retrato`}>{animal ? <Icone nome="pata" /> : <span className="sombra" style={{ maskImage: `url(${SOMBRAS[feicao]})` }} />}</span>
  return <span className="arco" style={{ background: a.fundo }}><img src={a.img} alt={alt} style={{ width: `${a.zoom * 100}%`, left: `${(0.5 - a.x * a.zoom) * 100}%`, top: `${(0.47 - (a.y * a.zoom * a.forma) / 1.22) * 100}%` }} /></span>
}

/** O busto grande, solto sobre o cenário ou o papel. Ocupa o espaço que o CSS der. */
export function Busto({ rosto }: { rosto: Rosto }) {
  const { imagem, cara, animal, nome, feicao = 'forte' } = rosto
  const alt = `Retrato de ${nome}`
  if (imagem && !solto(imagem)) return <span className="busto quadro"><img src={imagem} alt={alt} /></span>
  if (cara?.id === 'dragao') return <span className="busto quadro"><img src={cara.img} alt={alt} /></span>
  const img = imagem ?? cara?.img
  if (img) return <span className="busto"><img src={img} alt={alt} /></span>
  return <span className="busto vazio" role="img" aria-label={`${nome}, ainda sem retrato`}>{animal ? <Icone nome="pata" /> : <span className="sombra" style={{ maskImage: `url(${SOMBRAS[feicao]})` }} />}</span>
}
