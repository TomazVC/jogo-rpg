import { useState } from 'react'
import { Sparkles, Undo2 } from 'lucide-react'
import { type Campo, escrever } from '../ia/ajuda'
import { type Conexao } from '../ia/conexao'
import { mensagemDe } from './pecas'

/** Botão ao lado de um campo: cria se está vazio, melhora se já tem texto, e deixa desfazer. */
export function AjudaIA({ conexao, campo, valor, contexto, aoMudar, ocupado, aoOcupar }: { conexao: Conexao | null; campo: Campo; valor: string; contexto: string; aoMudar: (v: string) => void; ocupado: boolean; aoOcupar: (sim: boolean) => void }) {
  const [antes, setAntes] = useState<string | null>(null)
  const [feito, setFeito] = useState('')
  const [meu, setMeu] = useState(false)
  const [erro, setErro] = useState('')
  if (!conexao) return null
  const curto = campo === 'campanha' || campo === 'nome' || campo === 'nomeCompanheiro'
  const pedir = async () => {
    const original = valor
    setErro(''); setMeu(true); aoOcupar(true)
    try {
      const t = await escrever(conexao, campo, original, contexto, aoMudar)
      aoMudar(t); setFeito(t); setAntes(original)
    } catch (e) { aoMudar(original); setErro(mensagemDe(e)) }
    finally { setMeu(false); aoOcupar(false) }
  }
  return (
    <div className="ajuda-ia" aria-busy={meu}>
      <button type="button" className="link ia" disabled={ocupado} onClick={pedir}><Sparkles size={16} /> {meu ? 'Escrevendo…' : !valor.trim() ? 'Criar com IA' : curto ? 'Sugerir outro' : 'Melhorar com IA'}</button>
      {antes !== null && !meu && valor === feito && <button type="button" className="link" disabled={ocupado} onClick={() => { aoMudar(antes); setAntes(null) }}><Undo2 size={16} /> Desfazer</button>}
      {erro && <p className="erro" role="alert">{erro}</p>}
    </div>
  )
}
