import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { ponte } from '../app/ponte'
import { contarPalavras } from '../motor/regras'
import { soltarDoFundo } from './recorte'

export const LIMITE = 250

export function CampoPalavras({ rotulo, ajuda, valor, aoMudar, linhas = 6, exemplo, children }: { children?: ReactNode; rotulo: string; ajuda?: string; valor: string; aoMudar: (v: string) => void; linhas?: number; exemplo?: string }) {
  const id = useId()
  const n = contarPalavras(valor)
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      {ajuda && <p className="ajuda" id={`${id}a`}>{ajuda}</p>}
      <textarea id={id} rows={linhas} value={valor} placeholder={exemplo} maxLength={4000} aria-describedby={`${ajuda ? `${id}a ` : ''}${id}n`} aria-invalid={n > LIMITE} onChange={(e) => aoMudar(e.target.value)} />
      <p className={n > LIMITE ? 'contador passou' : 'contador'} id={`${id}n`}>{n > LIMITE ? `${n - LIMITE} ${n - LIMITE === 1 ? 'palavra' : 'palavras'} acima do limite de ${LIMITE}` : `${n} de ${LIMITE} palavras`}</p>
      {children}
    </div>
  )
}

export function CampoLinha({ rotulo, valor, aoMudar, exemplo, max = 60, children }: { children?: ReactNode; rotulo: string; valor: string; aoMudar: (v: string) => void; exemplo?: string; max?: number }) {
  const id = useId()
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <input id={id} type="text" value={valor} maxLength={max} placeholder={exemplo} autoComplete="off" onChange={(e) => aoMudar(e.target.value)} />
      {children}
    </div>
  )
}

export function Janela({ titulo, aoFechar, children, estreita }: { titulo: string; aoFechar: () => void; children: ReactNode; estreita?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close() }, [])
  return (
    <dialog ref={ref} className={estreita ? 'janela estreita' : 'janela'} aria-label={titulo} onCancel={(e) => { e.preventDefault(); aoFechar() }} onClick={(e) => { if (e.target === ref.current) aoFechar() }}>
      <div className="janela-corpo">
        <header><h2>{titulo}</h2><button className="icone" onClick={aoFechar} aria-label="Fechar"><X size={20} /></button></header>
        {children}
      </div>
    </dialog>
  )
}

export function Confirmar({ titulo, texto, sim, aoSim, aoNao }: { titulo: string; texto: string; sim: string; aoSim: () => void; aoNao: () => void }) {
  return (
    <Janela titulo={titulo} aoFechar={aoNao} estreita>
      <p className="centro">{texto}</p>
      <div className="acoes"><button className="botao" onClick={aoNao}>Voltar</button><button className="botao perigo" onClick={aoSim}>{sim}</button></div>
    </Janela>
  )
}

export async function lerArquivo(tipos: string): Promise<File | null> {
  return new Promise((ok) => {
    const i = document.createElement('input')
    i.type = 'file'
    // O seletor do Android não conhece .md e deixaria o arquivo apagado na lista.
    if (ponte?.tipo !== 'android' || tipos.startsWith('image')) i.accept = tipos
    i.onchange = () => ok(i.files?.[0] ?? null)
    i.oncancel = () => ok(null)
    i.click()
  })
}

/** Reduz a imagem para caber na campanha e solta o busto quando o fundo é liso ou transparente. */
export async function reduzirImagem(origem: Blob | string): Promise<string> {
  const url = typeof origem === 'string' ? origem : URL.createObjectURL(origem)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const k = Math.min(1, 800 / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k)
    const cv = document.createElement('canvas')
    cv.width = w; cv.height = h
    const ctx = cv.getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(img, 0, 0, w, h)
    const dados = ctx.getImageData(0, 0, w, h)
    const caixa = soltarDoFundo(dados.data, w, h)
    // Fundo pintado: fica o quadrado de cima, onde está o rosto.
    const lado = Math.min(w, h), r = caixa ?? { x: (w - lado) / 2, y: (h - lado) / 3, w: lado, h: lado }
    if (caixa) ctx.putImageData(dados, 0, 0)
    const fim = document.createElement('canvas'), f = Math.min(1, 720 / Math.max(r.w, r.h))
    fim.width = Math.round(r.w * f); fim.height = Math.round(r.h * f)
    fim.getContext('2d')!.drawImage(cv, r.x, r.y, r.w, r.h, 0, 0, fim.width, fim.height)
    return fim.toDataURL('image/webp', 0.86)
  } finally { if (typeof origem !== 'string') URL.revokeObjectURL(url) }
}

export const mensagemDe = (e: unknown) => (e instanceof Error && e.message ? e.message : 'Algo deu errado. Tente de novo.')
