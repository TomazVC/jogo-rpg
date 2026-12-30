import { useCallback, useEffect, useState } from 'react'
import type { Campanha } from './tipos'
import { type Conexao, lerConexao, salvarConexao } from './ia/conexao'
import { campanhas as loja, livros as lojaLivros } from './motor/armazem'
import type { Livro } from './motor/livro'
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
      setLista(c.sort((a, b) => b.jogadaEm - a.jogadaEm))
    } catch {
      setErro('Este navegador bloqueou o armazenamento local. Saia da janela anônima ou libere os dados do site para jogar.')
      setLista([])
    }
  }, [])

  useEffect(() => { void recarregar() }, [recarregar])
  useEffect(() => {
    const f = () => { setRota(lerRota()); scrollTo(0, 0) }
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])

  const mudarConexao = (c: Conexao | null) => { salvarConexao(c); setConexao(c) }
  if (!lista) return null

  const campanha = rota.tela === 'campanha' ? lista.find((c) => c.id === rota.id) : undefined
  return (
    <>
      {erro && <p className="faixa-erro" role="alert">{erro}</p>}
      {rota.tela === 'nova' ? <Criacao livros={livros} conexao={conexao} recarregar={recarregar} />
        : rota.tela === 'ajustes' ? <Ajustes conexao={conexao} mudarConexao={mudarConexao} livros={livros} campanhas={lista} recarregar={recarregar} />
        : campanha ? <Jogo key={campanha.id} inicial={campanha} livros={livros} conexao={conexao} recarregar={recarregar} />
        : <Inicio campanhas={lista} conexao={conexao} recarregar={recarregar} />}
    </>
  )
}
