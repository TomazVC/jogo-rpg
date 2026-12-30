import type { Ambiente } from '../tipos'
import { preferencias } from './preferencias'

/** Todos os sons são feitos na hora pelo aparelho, sem arquivos de áudio. */
let ctx: AudioContext | null = null
let ruido: AudioBuffer | null = null

function mesa(): AudioContext | null {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended' && !document.hidden) void ctx.resume()
    if (!ruido) {
      // Ruído marrom com o fim emendado no começo, para repetir sem estalo.
      const n = ctx.sampleRate * 6, sobra = ctx.sampleRate >> 1, cru = new Float32Array(n + sobra)
      let v = 0
      for (let i = 0; i < cru.length; i++) cru[i] = (v = (v + 0.02 * (Math.random() * 2 - 1)) / 1.02) * 3.5
      ruido = ctx.createBuffer(1, n, ctx.sampleRate)
      const d = ruido.getChannelData(0)
      for (let i = 0; i < n; i++) { const k = i < sobra ? i / sobra : 1; d[i] = cru[i] * k + (i < sobra ? cru[n + i] * (1 - k) : 0) }
    }
    return ctx
  } catch { return null }
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (ctx) void (document.hidden ? ctx.suspend() : ctx.resume()) })

function tom(a: AudioContext, para: AudioNode, em: number, de: number, ate: number, dura: number, forca: number, tipo: OscillatorType = 'sine') {
  const o = a.createOscillator(), g = a.createGain()
  o.type = tipo
  o.frequency.setValueAtTime(de, em)
  o.frequency.exponentialRampToValueAtTime(ate, em + dura)
  g.gain.setValueAtTime(0.0001, em)
  g.gain.exponentialRampToValueAtTime(forca, em + Math.min(0.02, dura / 4))
  g.gain.exponentialRampToValueAtTime(0.0001, em + dura)
  o.connect(g).connect(para)
  o.start(em)
  o.stop(em + dura + 0.02)
}
function estalo(a: AudioContext, para: AudioNode, em: number, freq: number, dura: number, forca: number) {
  const f = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain()
  f.buffer = ruido
  b.type = 'bandpass'
  b.frequency.value = freq
  b.Q.value = 1.2
  g.gain.setValueAtTime(forca, em)
  g.gain.exponentialRampToValueAtTime(0.0001, em + dura)
  f.connect(b).connect(g).connect(para)
  f.start(em, Math.random() * 5, dura + 0.05)
}

/** As batidas do dado na mesa, cada vez mais espaçadas até ele parar. */
export function somDoDado() {
  const a = preferencias().dado ? mesa() : null
  if (!a) return
  for (let i = 0, t = 0; t < 1.4; i++) {
    const k = 1 - t / 1.7
    estalo(a, a.destination, a.currentTime + t, 1500 + Math.random() * 1400, 0.05, 1.6 * k)
    tom(a, a.destination, a.currentTime + t, 210 + Math.random() * 60, 120, 0.06, 0.16 * k, 'triangle')
    t += 0.09 + i * 0.022 + Math.random() * 0.03
  }
}
export function somDoResultado(sucesso: boolean, critico: boolean) {
  const a = preferencias().dado ? mesa() : null
  if (!a) return
  const t = a.currentTime
  const notas = sucesso ? (critico ? [392, 523, 659, 784] : [392, 523]) : critico ? [155, 110, 73] : [196, 147]
  notas.forEach((f, i) => { tom(a, a.destination, t + i * 0.11, f, f * (sucesso ? 1 : 0.94), 0.7, 0.13, 'triangle'); tom(a, a.destination, t + i * 0.11, f * 2, f * 2, 0.4, 0.03) })
}

interface Cena { tipo: BiquadFilterType; freq: number; q: number; ganho: number; onda: number; vai: number; pausa?: [number, number]; vez?: (a: AudioContext, g: AudioNode) => void }
const sorte = (a: number, b: number) => a + Math.random() * (b - a)
const CENAS: Record<Exclude<Ambiente, 'silencio'>, Cena> = {
  vento: { tipo: 'bandpass', freq: 420, q: 0.9, ganho: 0.9, onda: 0.09, vai: 0.5 },
  floresta: { tipo: 'bandpass', freq: 900, q: 0.5, ganho: 0.35, onda: 0.12, vai: 0.4, pausa: [2.5, 8], vez: (a, g) => { const f = sorte(2300, 3600); for (let i = 0; i < 3; i++) tom(a, g, a.currentTime + i * 0.13, f, f * sorte(0.85, 1.25), 0.09, 0.05) } },
  caverna: { tipo: 'lowpass', freq: 170, q: 0.7, ganho: 0.8, onda: 0.05, vai: 0.3, pausa: [2, 6], vez: (a, g) => { const f = sorte(800, 1300); for (let i = 0; i < 4; i++) tom(a, g, a.currentTime + i * 0.28, f, f * 1.5, 0.08, 0.12 / (i * 1.8 + 1)) } },
  agua: { tipo: 'lowpass', freq: 520, q: 0.3, ganho: 0.75, onda: 0.13, vai: 0.7 },
  fogueira: { tipo: 'lowpass', freq: 260, q: 0.5, ganho: 0.6, onda: 0.4, vai: 0.2, pausa: [0.06, 0.6], vez: (a, g) => estalo(a, g, a.currentTime, sorte(1800, 5000), sorte(0.01, 0.05), sorte(0.3, 1.6)) },
  cidade: { tipo: 'bandpass', freq: 480, q: 0.4, ganho: 0.4, onda: 0.2, vai: 0.35, pausa: [3, 9], vez: (a, g) => { const f = sorte(500, 900); tom(a, g, a.currentTime, f, f * 0.99, 0.5, 0.05, 'triangle') } },
  tensao: { tipo: 'lowpass', freq: 110, q: 1, ganho: 0.9, onda: 0.07, vai: 0.3, pausa: [1.15, 1.25], vez: (a, g) => { tom(a, g, a.currentTime, 72, 44, 0.22, 0.5); tom(a, g, a.currentTime + 0.24, 62, 40, 0.2, 0.32) } },
}

let tocando: { nome: Ambiente; parar: () => void } | null = null
/** Troca o som de fundo com uma passagem suave. Sem nome, para. */
export function somAmbiente(nome: Ambiente | null) {
  if ((tocando?.nome ?? null) === nome) return
  tocando?.parar()
  tocando = null
  if (!nome || nome === 'silencio') return
  const a = mesa()
  if (!a) return
  const c = CENAS[nome], geral = a.createGain(), fundo = a.createBufferSource(), filtro = a.createBiquadFilter(), corpo = a.createGain(), onda = a.createOscillator(), vai = a.createGain()
  geral.gain.setValueAtTime(0, a.currentTime)
  geral.gain.linearRampToValueAtTime(0.3, a.currentTime + 2.5)
  fundo.buffer = ruido
  fundo.loop = true
  Object.assign(filtro, { type: c.tipo })
  filtro.frequency.value = c.freq
  filtro.Q.value = c.q
  corpo.gain.value = c.ganho
  onda.frequency.value = c.onda
  vai.gain.value = c.ganho * c.vai
  onda.connect(vai).connect(corpo.gain)
  fundo.connect(filtro).connect(corpo).connect(geral).connect(a.destination)
  fundo.start()
  onda.start()
  let espera: ReturnType<typeof setTimeout> | undefined
  const repetir = () => { espera = setTimeout(() => { if (a.state === 'running') c.vez!(a, geral); repetir() }, sorte(...c.pausa!) * 1000) }
  if (c.vez) repetir()
  tocando = {
    nome,
    parar: () => {
      clearTimeout(espera)
      geral.gain.cancelScheduledValues(a.currentTime)
      geral.gain.setTargetAtTime(0, a.currentTime, 0.4)
      setTimeout(() => { fundo.stop(); onda.stop(); geral.disconnect() }, 2500)
    },
  }
}
