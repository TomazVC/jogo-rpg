import { useState } from 'react'
import { ImagePlus, Sparkles, Undo2 } from 'lucide-react'
import { type Campo, criarRetrato, escrever } from '../ia/ajuda'
import { type Conexao, chaveDePintura } from '../ia/conexao'
import type { Tracos } from '../tipos'
import { mensagemDe, reduzirImagem } from './pecas'
import { desenhoBase } from './Retrato'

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

/** Cria o retrato a partir da descrição, com um pedido opcional. */
export function RetratoIA({ conexao, quem, nome, tracos, animal = false, tem, aoCriar, aoOcupar, ocupado = false }: { conexao: Conexao | null; quem: string; nome: string; tracos: Tracos; animal?: boolean; tem: boolean; aoCriar: (imagem: string) => void; aoOcupar?: (sim: boolean) => void; ocupado?: boolean }) {
  const [pedido, setPedido] = useState('')
  const [meu, setMeu] = useState(false)
  const [erro, setErro] = useState('')
  if (!conexao) return null
  const pinta = !!chaveDePintura(conexao)
  const criar = async () => {
    setErro(''); setMeu(true); aoOcupar?.(true)
    try { aoCriar(await reduzirImagem(await criarRetrato(conexao, quem, pedido, nome, desenhoBase(tracos, animal)))) }
    catch (e) { setErro(mensagemDe(e)) }
    finally { setMeu(false); aoOcupar?.(false) }
  }
  return (
    <div className="retrato-ia" aria-busy={meu}>
      {tem && <input type="text" maxLength={300} aria-label="O que mudar no retrato" placeholder="O que mudar? Ex.: mais velho, capuz verde" value={pedido} onChange={(e) => setPedido(e.target.value)} />}
      <button type="button" className="botao" disabled={meu || ocupado || !quem.trim()} onClick={criar}><ImagePlus size={17} /> {meu ? (pinta ? 'Pintando…' : 'Desenhando, leva até 2 minutos…') : tem ? 'Criar outro retrato' : 'Criar retrato com IA'}</button>
      {!pinta && <p className="ajuda centro">Sua IA desenha o retrato. Para um retrato pintado, junte uma chave de imagens em <a href="#/configuracoes">Configurações</a>.</p>}
      {erro && <p className="erro" role="alert">{erro}</p>}
    </div>
  )
}
