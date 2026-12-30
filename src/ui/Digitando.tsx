import { useEffect, useRef, useState } from 'react'
import { RITMOS, preferencias } from '../app/preferencias'
import type { Rosto } from './elenco'
import { Paragrafo, quemFala } from './Fala'

/** Mostra a narração como se estivesse sendo escrita, acompanhando o que já chegou da IA. */
export function Digitando({ texto, completo, rostos, aoTerminar }: { texto: string; completo: boolean; rostos: Rosto[]; aoTerminar: () => void }) {
  const [n, setN] = useState(0)
  const alvo = useRef({ texto, completo, aoTerminar })
  alvo.current = { texto, completo, aoTerminar }
  const tudo = useRef(matchMedia('(prefers-reduced-motion: reduce)').matches)
  const pena = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let quadro = 0, antes = performance.now(), feito = 0
    const passo = (agora: number) => {
      const { texto, completo, aoTerminar } = alvo.current
      const falta = texto.length - feito
      // Perto do ritmo de leitura, e mais rápido quando há muito texto esperando.
      feito = tudo.current || preferencias().ritmo === 'na hora' ? texto.length : Math.min(texto.length, feito + ((agora - antes) / 1000) * RITMOS[preferencias().ritmo] * (65 + Math.max(0, falta - 500) * 0.2))
      antes = agora
      setN(Math.floor(feito))
      if (completo && feito >= texto.length) return aoTerminar()
      // Acompanha a escrita só se a pessoa estiver olhando para o fim do texto.
      const fim = pena.current?.getBoundingClientRect().bottom ?? 0
      if (fim > innerHeight - 40 && fim < innerHeight + 60) scrollBy(0, fim - innerHeight + 90)
      quadro = requestAnimationFrame(passo)
    }
    quadro = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(quadro)
  }, [])

  // Vale na hora, mesmo se a janela estiver coberta e a animação parada.
  const mostrarTudo = () => {
    tudo.current = true
    setN(texto.length)
    if (completo) aoTerminar()
  }
  const partes = texto.slice(0, n).split(/\n{2,}/), inteiras = texto.split(/\n{2,}/)
  return (
    <div className="fala mestre escrevendo" onClick={mostrarTudo}>
      {partes.map((p, i) => <div key={i} aria-hidden="true"><Paragrafo texto={p} rosto={quemFala(inteiras[i], null, rostos)}>{i === partes.length - 1 && <span ref={pena} className="pena" />}</Paragrafo></div>)}
      <button className="link">Mostrar tudo</button>
    </div>
  )
}
