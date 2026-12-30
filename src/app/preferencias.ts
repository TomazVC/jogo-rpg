import { useSyncExternalStore } from 'react'

/** Gostos de leitura e som. Ficam no aparelho, fora das campanhas. */
export const LETRAS = { pequena: 0.88, normal: 1, grande: 1.2, enorme: 1.45 } as const
export const RITMOS = { devagar: 0.5, normal: 1, rapida: 2.4, 'na hora': Infinity } as const
export const VOZES = { calma: 0.85, normal: 1, rapida: 1.25 } as const
export const TEMAS = ['dia', 'noite'] as const
export interface Preferencias { tema: (typeof TEMAS)[number]; letra: keyof typeof LETRAS; ritmo: keyof typeof RITMOS; voz: keyof typeof VOZES; lerSozinho: boolean; dado: boolean; ambiente: boolean }

const CHAVE = 'vigesima:preferencias'
const PADRAO: Preferencias = { tema: 'dia', letra: 'normal', ritmo: 'normal', voz: 'normal', lerSozinho: false, dado: true, ambiente: false }

function carregar(): Preferencias {
  let v: Partial<Preferencias> = {}
  try { v = JSON.parse(localStorage.getItem(CHAVE) ?? '{}') ?? {} } catch { /* usa o padrão */ }
  return {
    tema: v.tema === 'noite' ? 'noite' : 'dia', letra: v.letra! in LETRAS ? v.letra! : PADRAO.letra, ritmo: v.ritmo! in RITMOS ? v.ritmo! : PADRAO.ritmo, voz: v.voz! in VOZES ? v.voz! : PADRAO.voz,
    lerSozinho: v.lerSozinho === true, dado: v.dado !== false, ambiente: v.ambiente === true,
  }
}

let atual = carregar()
const ouvintes = new Set<() => void>()
const aplicar = () => {
  const raiz = document.documentElement
  raiz.style.setProperty('--letra', String(LETRAS[atual.letra]))
  raiz.dataset.tema = atual.tema
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', atual.tema === 'noite' ? '#303455' : '#f5e6d2')
}
if (typeof document !== 'undefined') aplicar()

export const preferencias = () => atual
export function mudarPreferencias(x: Partial<Preferencias>) {
  atual = { ...atual, ...x }
  try { localStorage.setItem(CHAVE, JSON.stringify(atual)) } catch { /* vale até fechar */ }
  aplicar()
  ouvintes.forEach((f) => f())
}
const ouvir = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f) } }
export const usePreferencias = () => useSyncExternalStore(ouvir, preferencias)
