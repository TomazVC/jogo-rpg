import { useSyncExternalStore } from 'react'
import { ponte } from './ponte'
import { VOZES, preferencias } from './preferencias'

/** Lê a narração com a voz do próprio aparelho. Nada é enviado para fora. */
let falando = ''
let vez = 0
const ouvintes = new Set<() => void>()
const mudar = (id: string) => { falando = id; ouvintes.forEach((f) => f()) }
export const useFalando = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => { ouvintes.delete(f) } }, () => falando)

/** Frases curtas: algumas vozes param no meio de textos longos. */
export function emFrases(texto: string): string[] {
  const saida: string[] = []
  for (const f of texto.replace(/\s+/g, ' ').match(/[^.!?…]+[.!?…]*["”»]?\s*/g) ?? []) {
    if (saida.length && saida[saida.length - 1].length + f.length < 220) saida[saida.length - 1] += f
    else saida.push(f)
  }
  return saida.map((x) => x.trim()).filter(Boolean)
}

async function vozDaqui(): Promise<SpeechSynthesisVoice | null> {
  const s = window.speechSynthesis
  if (!s) return null
  if (!s.getVoices().length) await new Promise<void>((ok) => { s.addEventListener('voiceschanged', () => ok(), { once: true }); setTimeout(ok, 1500) })
  const pt = s.getVoices().filter((v) => /^pt/i.test(v.lang))
  return pt.find((v) => /br/i.test(v.lang) && v.localService) ?? pt.find((v) => /br/i.test(v.lang)) ?? pt[0] ?? null
}

export function calar() {
  vez++
  window.speechSynthesis?.cancel()
  void ponte?.calar?.().catch(() => {})
  if (falando) mudar('')
}

export async function ler(id: string, texto: string): Promise<void> {
  calar()
  const minha = ++vez
  mudar(id)
  try {
    const voz = ponte?.falar ? null : await vozDaqui()
    if (!ponte?.falar && !voz) throw new Error('Este aparelho não tem uma voz em português. Instale uma nas configurações de voz do sistema.')
    for (const frase of emFrases(texto)) {
      if (minha !== vez) return
      const ritmo = VOZES[preferencias().voz]
      if (ponte?.falar) await ponte.falar(frase, ritmo)
      else await new Promise<void>((ok, erro) => {
        const u = new SpeechSynthesisUtterance(frase)
        u.voice = voz
        u.lang = voz!.lang
        u.rate = ritmo
        u.onend = () => ok()
        u.onerror = (e) => (['canceled', 'interrupted'].includes(e.error) ? ok() : erro(new Error('A voz do aparelho falhou. Tente de novo.')))
        speechSynthesis.speak(u)
      })
    }
  } finally { if (minha === vez) mudar('') }
}
