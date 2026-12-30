import { StrictMode } from 'react'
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

await abrirPonte()
await iniciarConexao()
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
