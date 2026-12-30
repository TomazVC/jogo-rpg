import { Component, type ReactNode, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/cinzel/500.css'
import '@fontsource/cinzel/600.css'
import '@fontsource/cinzel/700.css'
import '@fontsource-variable/source-sans-3/wght.css'
import './estilo.css'
import { App } from './App'
import { abrirPonte } from './app/ponte'
import { iniciarConexao } from './ia/conexao'

/** Um erro inesperado nunca deixa a tela vazia: a campanha está salva e o jogo pode recomeçar dela. */
class Rede extends Component<{ children: ReactNode }, { caiu: boolean }> {
  state = { caiu: false }
  static getDerivedStateFromError() { return { caiu: true } }
  render() {
    if (!this.state.caiu) return this.props.children
    return <main className="pagina"><h1>Algo deu errado</h1><p className="centro">Sua campanha está salva até a última jogada.</p><div className="acoes"><button className="botao principal" onClick={() => location.reload()}>Voltar ao jogo</button></div></main>
  }
}

await abrirPonte()
await iniciarConexao()
createRoot(document.getElementById('root')!).render(<StrictMode><Rede><App /></Rede></StrictMode>)
