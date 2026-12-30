import { Monitor, Smartphone } from 'lucide-react'

const VERSOES = 'https://github.com/TomazVC/jogo-rpg/releases/latest/download'

export function BaixarApp() {
  return (
    <div className="acoes">
      <a className="botao" href={`${VERSOES}/Vigesima-Windows.exe`}><Monitor size={17} /> Baixar para Windows</a>
      <a className="botao" href={`${VERSOES}/Vigesima-Android.apk`}><Smartphone size={17} /> Baixar para Android</a>
    </div>
  )
}
