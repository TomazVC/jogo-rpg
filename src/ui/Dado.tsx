import { useEffect, useRef } from 'react'

type V = [number, number, number]
type M = [V, V, V]
const ponto = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cruz = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norma = (a: V): V => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l] }
const menos = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const vezes = (m: M, v: V): V => [ponto(m[0], v), ponto(m[1], v), ponto(m[2], v)]
const compor = (a: M, b: M): M => {
  const col = (i: 0 | 1 | 2): V => [b[0][i], b[1][i], b[2][i]]
  return a.map((l) => [ponto(l, col(0)), ponto(l, col(1)), ponto(l, col(2))]) as M
}
function girar(e: V, t: number): M {
  const [x, y, z] = e, c = Math.cos(t), s = Math.sin(t), k = 1 - c
  return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]]
}

const F = (1 + Math.sqrt(5)) / 2
const VERTICES: V[] = [-1, 1].flatMap((a) => [-F, F].flatMap((b): V[] => [[0, a, b], [a, b, 0], [b, 0, a]])).map(norma)
interface Face { v: V[]; centro: V; normal: V; cima: V; direita: V; n: number }
export const FACES: Face[] = []
for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) {
  const v = [VERTICES[i], VERTICES[j], VERTICES[k]]
  if ([[0, 1], [1, 2], [0, 2]].some(([a, b]) => Math.hypot(...menos(v[a], v[b])) > 1.1)) continue
  const centro = v[0].map((_, x) => (v[0][x] + v[1][x] + v[2][x]) / 3) as V
  const normal = norma(centro)
  const cima = norma(menos(v[0], centro))
  FACES.push({ v, centro, normal, cima, direita: cruz(cima, normal), n: 0 })
}
// Como em um dado real, faces opostas somam 21.
const ORDEM = [20, 8, 14, 2, 17, 5, 11, 18, 15, 12]
for (const f of FACES) {
  if (f.n) continue
  f.n = ORDEM.shift()!
  FACES.find((g) => ponto(g.normal, f.normal) < -0.99)!.n = 21 - f.n
}

const frente = (n: number): M => { const f = FACES.find((x) => x.n === n)!; return [f.direita, f.cima, f.normal] }
const LUZ = norma([-0.35, -0.75, 0.62])
const TONS = { neutro: [[51, 24, 42], [212, 106, 78]], sucesso: [[30, 48, 46], [128, 170, 124]], falha: [[36, 14, 28], [168, 52, 40]] } as const
export type Tom = keyof typeof TONS

function pintar(ctx: CanvasRenderingContext2D, lado: number, m: M, tom: Tom, escala: number) {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, lado, lado)
  const r = lado * 0.47 * escala, c = lado / 2
  const [escuro, claro] = TONS[tom]
  for (const f of FACES) {
    const normal = vezes(m, f.normal)
    if (normal[2] <= 0.02) continue
    const luz = Math.max(0, ponto(normal, LUZ)) ** 1.5 * 0.85 + 0.08
    const cor = escuro.map((x, i) => Math.round(x + (claro[i] - x) * luz))
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.beginPath()
    f.v.forEach((v, i) => { const p = vezes(m, v); ctx[i ? 'lineTo' : 'moveTo'](c + p[0] * r, c - p[1] * r) })
    ctx.closePath()
    ctx.fillStyle = `rgb(${cor})`
    ctx.fill()
    ctx.strokeStyle = `rgba(224,180,94,${0.55 + luz * 0.4})`
    ctx.lineWidth = lado / 130
    ctx.lineJoin = 'round'
    ctx.stroke()
    const o = vezes(m, f.centro), u = vezes(m, f.cima), d = vezes(m, f.direita)
    ctx.setTransform(d[0], -d[1], -u[0], u[1], c + o[0] * r, c - o[1] * r)
    ctx.fillStyle = `rgba(255,242,220,${0.25 + 0.75 * normal[2] ** 3})`
    ctx.font = `600 ${r * 0.32}px "Source Sans 3 Variable", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(f.n === 6 || f.n === 9 ? `${f.n}.` : String(f.n), 0, r * 0.03)
  }
}

const semMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** d20 em 3D. Sem `valor`, gira devagar; com `valor`, rola e para com essa face para a frente. */
export function Dado({ valor, tom = 'neutro', tamanho, aoParar }: { valor?: number; tom?: Tom; tamanho: number; aoParar?: () => void }) {
  const tela = useRef<HTMLCanvasElement>(null)
  const fim = useRef(aoParar)
  fim.current = aoParar
  const tomAtual = useRef(tom)
  tomAtual.current = tom
  const matriz = useRef<M>(frente(20))

  useEffect(() => {
    const cv = tela.current!, ctx = cv.getContext('2d')!
    const lado = (cv.width = cv.height = Math.round(tamanho * Math.min(devicePixelRatio || 1, 2)))
    const quieto = semMovimento()
    const alvo = frente(valor ?? 20)
    const eixo = norma([Math.random() - 0.5, 0.6 + Math.random() * 0.4, Math.random() - 0.5])
    const inicio = performance.now(), dura = quieto ? 1 : 1500
    let quadro = 0, parou = false
    const parar = () => {
      if (parou) return
      parou = true
      pintar(ctx, lado, (matriz.current = alvo), tomAtual.current, 1)
      fim.current?.()
    }
    const passo = (agora: number) => {
      const t = agora - inicio
      if (valor === undefined) {
        const m = compor(girar(norma([0.25, 1, 0.1]), Math.sin(t / 2600) * 0.55), alvo)
        pintar(ctx, lado, m, tomAtual.current, 0.97)
        if (quieto) return
      } else {
        const k = Math.min(1, t / dura)
        if (k >= 1) return parar()
        const e = 1 - (1 - k) ** 3
        pintar(ctx, lado, compor(girar(eixo, (1 - e) * 17), alvo), 'neutro', 0.8 + 0.2 * Math.abs(Math.cos(k * Math.PI * 2.5)) ** 0.6)
      }
      quadro = requestAnimationFrame(passo)
    }
    quadro = requestAnimationFrame(passo)
    // Abas em segundo plano pausam os quadros; o resultado chega mesmo assim.
    const garantia = valor === undefined ? 0 : window.setTimeout(parar, dura + 250)
    return () => { parou = true; cancelAnimationFrame(quadro); clearTimeout(garantia) }
  }, [valor, tamanho])

  useEffect(() => {
    if (valor === undefined || tom === 'neutro') return
    const cv = tela.current!
    pintar(cv.getContext('2d')!, cv.width, matriz.current, tom, 1)
  }, [tom, valor])

  return <canvas ref={tela} style={{ width: tamanho, height: tamanho }} aria-hidden="true" />
}
