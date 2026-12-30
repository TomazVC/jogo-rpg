import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { ponte } from '../app/ponte'
import { contarPalavras } from '../motor/regras'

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

/** Reduz a imagem para o retrato caber bem na campanha e no arquivo exportado. */
export async function reduzirImagem(origem: Blob | string): Promise<string> {
  const url = typeof origem === 'string' ? origem : URL.createObjectURL(origem)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const lado = Math.min(img.naturalWidth, img.naturalHeight), alvo = Math.min(640, lado)
    const cv = document.createElement('canvas')
    cv.width = cv.height = alvo
    cv.getContext('2d')!.drawImage(img, (img.naturalWidth - lado) / 2, (img.naturalHeight - lado) / 3, lado, lado, 0, 0, alvo, alvo)
    return cv.toDataURL('image/webp', 0.85)
  } finally { if (typeof origem !== 'string') URL.revokeObjectURL(url) }
}

export const mensagemDe = (e: unknown) => (e instanceof Error && e.message ? e.message : 'Algo deu errado. Tente de novo.')
