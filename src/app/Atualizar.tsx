import { useCallback, useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { mensagemDe } from '../ui/pecas'
import { ponte } from './ponte'
import { maisNova } from './versao'

function useVersao() {
  const [v, setV] = useState<{ atual: string; publicada: string } | null>(null)
  const [estado, setEstado] = useState<'' | 'procurando' | 'baixando' | 'instalando'>('')
  const [parte, setParte] = useState(0)
  const [aviso, setAviso] = useState('')

  const procurar = useCallback(async (quieto = false) => {
    setEstado('procurando')
    setAviso('')
    try { setV(await ponte!.versoes()) } catch (e) { if (!quieto) setAviso(mensagemDe(e)) }
    setEstado('')
  }, [])
  useEffect(() => { if (ponte) void procurar(true) }, [procurar])

  const atualizar = async () => {
    setEstado('baixando')
    setParte(0)
    setAviso('')
    try {
      await ponte!.atualizar(setParte)
      // No Windows o jogo fecha e volta sozinho. No Android a pessoa confirma, e pode desistir.
      if (ponte!.tipo === 'windows') { setEstado('instalando'); setAviso('Instalando. O jogo vai fechar e abrir de novo.') }
      else { setEstado(''); setAviso('Toque em Atualizar no aviso do Android para concluir.') }
    } catch (e) { setEstado(''); setAviso(mensagemDe(e)) }
  }
  const botao = <button className="botao principal" disabled={!!estado} onClick={atualizar}><RefreshCw size={17} /> {estado === 'baixando' ? `Baixando ${parte}%` : estado === 'instalando' ? 'Instalando…' : 'Atualizar agora'}</button>
  return { v, nova: !!v && maisNova(v.publicada, v.atual), estado, aviso, procurar, botao }
}

/** Na tela inicial, só aparece quando há versão nova. */
export function AvisoVersao() {
  const { v, nova, aviso, botao } = useVersao()
  if (!nova) return null
  return <section className="bloco versao-nova"><p className="centro"><strong>Versão {v!.publicada} disponível.</strong> Suas campanhas continuam aqui.</p><div className="acoes">{botao}</div>{aviso && <p className="aviso" role="status">{aviso}</p>}</section>
}

export function Atualizar() {
  const { v, nova, estado, aviso, procurar, botao } = useVersao()
  return (
    <section className="bloco">
      <h2>Atualização</h2>
      <p className="ajuda centro">{!v ? 'O jogo procura versões novas sempre que abre.' : nova ? `Você tem a versão ${v.atual}. A ${v.publicada} já está disponível, e suas campanhas continuam aqui.` : `Você já tem a versão mais nova, a ${v.atual}.`}</p>
      <div className="acoes">{nova ? botao : <button className="botao" disabled={!!estado} onClick={() => procurar()}><RefreshCw size={17} /> {estado ? 'Procurando…' : 'Procurar atualização'}</button>}</div>
      <p className="aviso" role="status">{aviso}</p>
    </section>
  )
}
