import { useEffect, useRef, useState } from 'react'

/** Mostra a narração como se estivesse sendo escrita, acompanhando o que já chegou da IA. */
export function Digitando({ texto, completo, aoTerminar }: { texto: string; completo: boolean; aoTerminar: () => void }) {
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
      feito = tudo.current ? texto.length : Math.min(texto.length, feito + ((agora - antes) / 1000) * (65 + Math.max(0, falta - 500) * 0.2))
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

  const partes = texto.slice(0, n).split(/\n{2,}/)
  return (
    <div className="fala mestre escrevendo" onClick={() => { tudo.current = true }}>
      {partes.map((p, i) => <p key={i} aria-hidden="true">{p}{i === partes.length - 1 && <span ref={pena} className="pena" />}</p>)}
      <button className="link" onClick={() => { tudo.current = true }}>Mostrar tudo</button>
    </div>
  )
}
