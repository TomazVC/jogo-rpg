import { useCallback, useEffect, useState } from 'react'
import type { Campanha } from './tipos'
import { type Conexao, lerConexao, salvarConexao } from './ia/conexao'
import { campanhas as loja, livros as lojaLivros } from './motor/armazem'
import type { Livro } from './motor/livro'
import { completarCampanha } from './motor/tracos'
import { type Mesa, abrirMesa } from './motor/mesa'
import { Inicio } from './telas/Inicio'
import { Criacao } from './telas/Criacao'
import { Jogo } from './telas/Jogo'
import { Ajustes } from './telas/Ajustes'

export type Rota = { tela: 'inicio' | 'nova' | 'ajustes' } | { tela: 'campanha'; id: string }
const lerRota = (): Rota => {
  const [, a, b] = location.hash.split('/')
  if (a === 'nova') return { tela: 'nova' }
  if (a === 'configuracoes') return { tela: 'ajustes' }
  if (a === 'campanha' && b) return { tela: 'campanha', id: decodeURIComponent(b) }
  return { tela: 'inicio' }
}
export const ir = (caminho: string) => { location.hash = `/${caminho}` }

/** A campanha é lida do armazenamento a cada visita. */
function AbrirJogo({ id, ...resto }: { id: string; livros: Livro[]; conexao: Conexao | null; recarregar: () => Promise<void> }) {
  const [mesa, setMesa] = useState<Mesa | null>(null)
  useEffect(() => {
    let vale = true
    abrirMesa(id).catch(() => null).then((m) => { if (vale) m ? setMesa(m) : ir('') })
    return () => { vale = false }
  }, [id])
  return mesa && <Jogo mesa={mesa} {...resto} />
}

export function App() {
  const [rota, setRota] = useState(lerRota)
  const [lista, setLista] = useState<Campanha[] | null>(null)
  const [livros, setLivros] = useState<Livro[]>([])
  const [conexao, setConexao] = useState<Conexao | null>(lerConexao)
  const [erro, setErro] = useState('')

  const recarregar = useCallback(async () => {
    try {
      const [c, l] = await Promise.all([loja.listar(), lojaLivros.listar()])
      setLivros(l)
      setLista(c.map(completarCampanha).sort((a, b) => b.jogadaEm - a.jogadaEm))
    } catch {
      setErro('Este navegador bloqueou o armazenamento local. Saia da janela anônima ou libere os dados do site para jogar.')
      setLista([])
    }
  }, [])

  useEffect(() => { void recarregar() }, [recarregar])
  // Pede ao navegador para não apagar as campanhas quando faltar espaço.
  useEffect(() => { if (lista?.length) void navigator.storage?.persist?.().catch(() => {}) }, [lista?.length])
  useEffect(() => {
    const f = () => { setRota(lerRota()); scrollTo(0, 0); void recarregar() }
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [recarregar])

  const mudarConexao = (c: Conexao | null) => { salvarConexao(c); setConexao(c) }
  if (!lista) return null

  return (
    <>
      {erro && <p className="faixa-erro" role="alert">{erro}</p>}
      {rota.tela === 'nova' ? <Criacao livros={livros} conexao={conexao} recarregar={recarregar} />
        : rota.tela === 'ajustes' ? <Ajustes conexao={conexao} mudarConexao={mudarConexao} livros={livros} campanhas={lista} recarregar={recarregar} />
        : rota.tela === 'campanha' ? <AbrirJogo key={rota.id} id={rota.id} livros={livros} conexao={conexao} recarregar={recarregar} />
        : <Inicio campanhas={lista} conexao={conexao} recarregar={recarregar} />}
    </>
  )
}
