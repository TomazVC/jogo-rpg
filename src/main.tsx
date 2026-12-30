import { Component, type ReactNode, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/grenze-gotisch/500.css'
import '@fontsource/grenze-gotisch/600.css'
import '@fontsource-variable/alegreya/wght.css'
import '@fontsource-variable/alegreya/wght-italic.css'
import '@fontsource/alegreya-sans/400.css'
import '@fontsource/alegreya-sans/500.css'
import '@fontsource/alegreya-sans/700.css'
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
