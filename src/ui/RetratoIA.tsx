import { useEffect, useRef, useState } from 'react'
import { ClipboardPaste, Copy, ImageUp, Paintbrush } from 'lucide-react'
import estilo from '../arte/estilo.webp'
import { pintarRetrato } from '../ia/cliente'
import { type Conexao, chaveDePintura } from '../ia/conexao'
import { pedidoDeRetrato } from '../ia/retrato'
import type { Rosto } from './elenco'
import { Janela, lerArquivo, mensagemDe, reduzirImagem } from './pecas'
import { Busto } from './Retrato'

const dataUrl = (b: Blob) => new Promise<string>((ok, erro) => { const l = new FileReader(); l.onload = () => ok(String(l.result)); l.onerror = () => erro(l.error); l.readAsDataURL(b) })
/** A área de transferência só aceita PNG. */
const estiloEmPng = async () => { const i = await createImageBitmap(await (await fetch(estilo)).blob()), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d')!.drawImage(i, 0, 0); return new Promise<Blob>((ok, erro) => c.toBlob((b) => (b ? ok(b) : erro(new Error('png'))), 'image/png')) }
const abrirChatGPT = () => { const a = document.createElement('a'); a.href = 'https://chatgpt.com/'; a.target = '_blank'; a.rel = 'noreferrer'; a.click() }

/**
 * O retrato de qualquer personagem, sempre no estilo do jogo. Com chave de imagens, o jogo pinta sozinho.
 * Sem ela, o pedido pronto vai para o ChatGPT da pessoa, e a imagem volta por arquivo ou colada.
 */
export function RetratoIA({ conexao, quem, rosto, aoCriar, ocupado = false }: { conexao: Conexao | null; quem: string; rosto: Rosto; aoCriar: (imagem: string | undefined) => void; ocupado?: boolean }) {
  const [aberto, setAberto] = useState(false)
  const nome = rosto.nome.trim() || 'quem viaja com você'
  return <>
    <button type="button" className="botao pequeno" disabled={ocupado || !quem.trim()} onClick={() => setAberto(true)}><Paintbrush size={17} /> {rosto.imagem ? 'Trocar retrato' : 'Criar retrato'}</button>
    {aberto && <Pintar conexao={conexao} quem={quem} rosto={{ ...rosto, nome }} aoCriar={aoCriar} aoFechar={() => setAberto(false)} />}
  </>
}

function Pintar({ conexao, quem, rosto, aoCriar, aoFechar }: { conexao: Conexao | null; quem: string; rosto: Rosto; aoCriar: (imagem: string | undefined) => void; aoFechar: () => void }) {
  const [mudanca, setMudanca] = useState('')
  const [pintando, setPintando] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const [comArte, setComArte] = useState(false)
  const [erro, setErro] = useState('')
  const pinta = !!conexao && !!chaveDePintura(conexao)
  const pedido = pedidoDeRetrato(quem, mudanca, rosto.animal)

  const usar = async (origem: Blob | string) => { setErro(''); try { aoCriar(await reduzirImagem(origem)) } catch { setErro('Não consegui abrir esta imagem. Use PNG, JPG ou WebP.') } }
  const pintar = async () => {
    setErro(''); setPintando(true)
    try { aoCriar(await reduzirImagem(await pintarRetrato(conexao!, quem, mudanca, rosto.animal, await dataUrl(await (await fetch(estilo)).blob()), mudanca.trim() ? rosto.imagem : undefined))) }
    catch (e) { setErro(mensagemDe(e)) }
    finally { setPintando(false) }
  }
  const levar = async () => {
    setErro('')
    try { await navigator.clipboard.writeText(pedido); setCopiado(true); abrirChatGPT() }
    catch { setErro('Não consegui copiar sozinho. Abra "Ver o pedido", copie o texto e cole no ChatGPT.') }
  }
  const copiarArte = async () => {
    setErro('')
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': estiloEmPng() })]); setComArte(true); setCopiado(false) }
    catch { setErro('Este aparelho não deixou copiar a imagem. O pedido sozinho também leva o estilo.') }
  }
  const escolher = async () => { const f = await lerArquivo('image/png,image/jpeg,image/webp'); if (f) await usar(f) }
  const colar = async () => {
    try {
      for (const x of await navigator.clipboard.read()) { const tipo = x.types.find((t) => t.startsWith('image/')); if (tipo) return await usar(await x.getType(tipo)) }
      setErro('Não há imagem copiada. No ChatGPT, toque na imagem e escolha copiar.')
    } catch { setErro('Não consegui ler a imagem copiada. Salve a imagem e use Escolher imagem.') }
  }
  // Colar com o teclado também vale, em qualquer ponto da janela.
  const ultimo = useRef(usar)
  ultimo.current = usar
  useEffect(() => {
    const f = (e: ClipboardEvent) => { const i = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith('image/')); if (i) { e.preventDefault(); void ultimo.current(i) } }
    addEventListener('paste', f)
    return () => removeEventListener('paste', f)
  }, [])

  return (
    <Janela titulo={`Retrato de ${rosto.nome}`} estreita aoFechar={aoFechar}>
      <div className={pintando ? 'palco pintando' : 'palco'}><Busto rosto={rosto} /></div>
      <div className="campo"><label htmlFor="mudanca">Quer destacar algo?</label><input id="mudanca" type="text" maxLength={300} placeholder="Ex.: mais velho, capuz verde" value={mudanca} onChange={(e) => { setMudanca(e.target.value); setCopiado(false) }} /></div>
      {pinta ? <div className="acoes"><button type="button" className="botao principal" disabled={pintando} onClick={pintar}><Paintbrush size={17} /> {pintando ? 'Pintando, leva até 1 minuto…' : rosto.imagem ? 'Pintar outro' : 'Pintar retrato'}</button></div> : <>
        <div className="acoes"><button type="button" className="botao principal" onClick={levar}><Copy size={17} /> {copiado ? 'Copiar de novo e abrir' : 'Copiar pedido e abrir o ChatGPT'}</button></div>
        <p className="ajuda centro" role="status">{copiado ? 'Pedido copiado. Cole no ChatGPT, espere a imagem e traga para cá.' : comArte ? 'Arte copiada. Cole no ChatGPT, volte e copie o pedido.' : 'O pedido leva o guia de arte do jogo e a descrição. Para ficar ainda mais fiel, cole antes a arte de referência.'}</p>
        <button type="button" className="link" onClick={copiarArte}><Copy size={16} /> Copiar arte de referência</button>
      </>}
      <div className="acoes"><button type="button" className="botao" disabled={pintando} onClick={escolher}><ImageUp size={17} /> Escolher imagem</button><button type="button" className="botao" disabled={pintando} onClick={colar}><ClipboardPaste size={17} /> Colar imagem</button></div>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {!pinta && <details><summary>Ver o pedido</summary><textarea readOnly rows={7} aria-label="Pedido para o ChatGPT" value={pedido} onFocus={(e) => e.target.select()} /></details>}
      {!pinta && conexao && <p className="ajuda centro">Para pintar sem sair do jogo, junte uma chave de imagens em <a href="#/configuracoes">Configurações</a>.</p>}
      <div className="acoes">{rosto.imagem && <button type="button" className="link" disabled={pintando} onClick={() => aoCriar(undefined)}>Remover retrato</button>}<button type="button" className="botao" disabled={pintando} onClick={aoFechar}>Pronto</button></div>
    </Janela>
  )
}
