import { useEffect, useState } from 'react'
import { LETRAS, RITMOS, TEMAS, VOZES, mudarPreferencias, usePreferencias } from '../app/preferencias'
import { calar, ler, useFalando } from '../app/voz'
import { mensagemDe } from './pecas'

function Escolha<T extends string>({ titulo, opcoes, valor, mudar }: { titulo: string; opcoes: readonly T[]; valor: T; mudar: (x: T) => void }) {
  return <div className="campo"><strong>{titulo}</strong><div className="abas" role="group" aria-label={titulo}>{opcoes.map((o) => <button key={o} type="button" aria-pressed={o === valor} onClick={() => mudar(o)}>{{ rapida: 'Rápida' }[o as string] ?? o[0].toUpperCase() + o.slice(1)}</button>)}</div></div>
}

/** Letra, velocidade, voz e sons. Usado em Configurações e durante o jogo. */
export function Leitura() {
  const p = usePreferencias()
  const testando = useFalando() === 'teste'
  const [erro, setErro] = useState('')
  useEffect(() => () => calar(), [])
  const testar = () => { setErro(''); if (testando) calar(); else ler('teste', 'A porta range, e o frio entra antes de você.').catch((e) => setErro(mensagemDe(e))) }
  return (
    <div className="leitura">
      <Escolha titulo="Cores" opcoes={TEMAS} valor={p.tema} mudar={(tema) => mudarPreferencias({ tema })} />
      <Escolha titulo="Tamanho da letra" opcoes={Object.keys(LETRAS) as (keyof typeof LETRAS)[]} valor={p.letra} mudar={(letra) => mudarPreferencias({ letra })} />
      <p className="amostra">A porta range, e o frio entra antes de você.</p>
      <Escolha titulo="Velocidade do texto" opcoes={Object.keys(RITMOS) as (keyof typeof RITMOS)[]} valor={p.ritmo} mudar={(ritmo) => mudarPreferencias({ ritmo })} />
      <Escolha titulo="Voz da narração" opcoes={Object.keys(VOZES) as (keyof typeof VOZES)[]} valor={p.voz} mudar={(voz) => mudarPreferencias({ voz })} />
      <div className="acoes"><button type="button" className="botao pequeno" onClick={testar}>{testando ? 'Parar' : 'Ouvir a voz'}</button></div>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <label className="marcar lado-a-lado"><input type="checkbox" checked={p.lerSozinho} onChange={(e) => mudarPreferencias({ lerSozinho: e.target.checked })} /> Ler cada cena em voz alta</label>
      <label className="marcar lado-a-lado"><input type="checkbox" checked={p.dado} onChange={(e) => mudarPreferencias({ dado: e.target.checked })} /> Som do dado</label>
      <label className="marcar lado-a-lado"><input type="checkbox" checked={p.ambiente} onChange={(e) => mudarPreferencias({ ambiente: e.target.checked })} /> Som ambiente: vento, fogueira, caverna</label>
    </div>
  )
}
